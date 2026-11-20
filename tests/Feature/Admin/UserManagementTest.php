<?php

namespace Tests\Feature\Admin;

use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    private function userRoleId(): int
    {
        return Role::defaultRole()->id;
    }

    private function adminRoleId(): int
    {
        return Role::query()->where('full_access', true)->value('id');
    }

    public function test_users_without_permission_get_403()
    {
        $user = User::factory()->create(['role_id' => $this->userRoleId()]);

        $this->actingAs($user)->get(route('admin.users.index'))->assertForbidden();
        $this->actingAs($user)->post(route('admin.users.store'), [])->assertForbidden();
    }

    public function test_view_permission_shows_the_list()
    {
        $user = User::factory()->withPermissions(['users' => ['view']])->create();

        $this->actingAs($user)
            ->get(route('admin.users.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('admin/users/index')->has('users', 1)->has('roles'));

        $this->actingAs($user)->post(route('admin.users.store'), [])->assertForbidden();
    }

    public function test_admin_creates_user_with_password()
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('admin.users.store'), [
            'name' => 'Erika Muster',
            'email' => 'Erika@Example.com',
            'role_id' => $this->userRoleId(),
            'is_active' => true,
            'password' => 'geheim-und-lang',
            'password_confirmation' => 'geheim-und-lang',
        ])->assertRedirect(route('admin.users.index'))->assertSessionHasNoErrors();

        $user = User::query()->where('email', 'erika@example.com')->firstOrFail();
        $this->assertTrue(Hash::check('geheim-und-lang', $user->password));
        $this->assertNotNull($user->email_verified_at);
        $this->assertSame($this->userRoleId(), $user->role_id);
    }

    public function test_creating_user_without_password_sends_invitation()
    {
        Notification::fake();
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('admin.users.store'), [
            'name' => 'Max Muster',
            'email' => 'max@example.com',
            'role_id' => $this->userRoleId(),
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        Notification::assertSentTo(User::query()->where('email', 'max@example.com')->first(), ResetPassword::class);
    }

    public function test_admin_can_update_and_deactivate_a_user()
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create(['role_id' => $this->userRoleId()]);
        $role = Role::factory()->create();

        $this->actingAs($admin)->put(route('admin.users.update', $user), [
            'name' => 'Neuer Name',
            'email' => $user->email,
            'role_id' => $role->id,
            'is_active' => false,
        ])->assertSessionHasNoErrors();

        $user->refresh();
        $this->assertSame('Neuer Name', $user->name);
        $this->assertSame($role->id, $user->role_id);
        $this->assertFalse($user->is_active);
    }

    public function test_updating_without_password_keeps_the_password()
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create();
        $hash = $user->password;

        $this->actingAs($admin)->put(route('admin.users.update', $user), [
            'name' => $user->name,
            'email' => $user->email,
            'role_id' => $this->userRoleId(),
            'is_active' => true,
            'password' => '',
        ])->assertSessionHasNoErrors();

        $this->assertSame($hash, $user->refresh()->password);
    }

    public function test_users_cannot_deactivate_demote_or_delete_themselves()
    {
        $admin = User::factory()->admin()->create();
        User::factory()->admin()->create(); // zweiter Admin, damit nur der Selbstschutz greift

        $payload = ['name' => $admin->name, 'email' => $admin->email, 'role_id' => $this->adminRoleId(), 'is_active' => true];

        $this->actingAs($admin)
            ->put(route('admin.users.update', $admin), [...$payload, 'is_active' => false])
            ->assertSessionHasErrors('is_active');

        $this->actingAs($admin)
            ->put(route('admin.users.update', $admin), [...$payload, 'role_id' => $this->userRoleId()])
            ->assertSessionHasErrors('role_id');

        $this->actingAs($admin)
            ->delete(route('admin.users.destroy', $admin))
            ->assertSessionHasErrors('user');

        $this->assertTrue($admin->fresh()->isAdmin());
    }

    public function test_the_last_active_admin_remains()
    {
        $admin = User::factory()->admin()->create();
        $manager = User::factory()->withPermissions(['users' => ['view', 'update', 'delete']])->create();

        // Ein Nicht-Admin darf Admins gar nicht anfassen ...
        $this->actingAs($manager)->delete(route('admin.users.destroy', $admin))->assertForbidden();

        // ... und ein zweiter Admin kann den letzten anderen nicht degradieren,
        // sobald er selbst nicht mehr Admin ist.
        $other = User::factory()->admin()->create();
        $this->actingAs($admin)->delete(route('admin.users.destroy', $other))->assertSessionHasNoErrors();
        $this->assertNull($other->fresh());

        $this->assertSame(1, User::query()->whereHas('role', fn ($q) => $q->where('full_access', true))->count());
    }

    public function test_last_admin_cannot_be_deactivated_by_anyone()
    {
        // Zwei Admins; einer wird deaktiviert (geht), danach ist der andere der letzte.
        $first = User::factory()->admin()->create();
        $second = User::factory()->admin()->create();

        $this->actingAs($first)->put(route('admin.users.update', $second), [
            'name' => $second->name, 'email' => $second->email, 'role_id' => $this->adminRoleId(), 'is_active' => false,
        ])->assertSessionHasNoErrors();

        // $second ist jetzt inaktiv, $first der einzige aktive Admin.
        $this->actingAs($first)->put(route('admin.users.update', $first), [
            'name' => $first->name, 'email' => $first->email, 'role_id' => $this->userRoleId(), 'is_active' => true,
        ])->assertSessionHasErrors('role_id');
    }

    public function test_non_admins_cannot_grant_the_admin_role()
    {
        $manager = User::factory()->withPermissions(['users' => ['view', 'create', 'update']])->create();
        $user = User::factory()->create(['role_id' => $this->userRoleId()]);

        $this->actingAs($manager)->post(route('admin.users.store'), [
            'name' => 'Heimlich', 'email' => 'heimlich@example.com', 'role_id' => $this->adminRoleId(), 'is_active' => true,
        ])->assertForbidden();

        $this->actingAs($manager)->put(route('admin.users.update', $manager), [
            'name' => $manager->name, 'email' => $manager->email, 'role_id' => $this->adminRoleId(), 'is_active' => true,
        ])->assertForbidden();

        $this->actingAs($manager)->put(route('admin.users.update', $user), [
            'name' => 'Umbenannt', 'email' => $user->email, 'role_id' => $this->userRoleId(), 'is_active' => true,
        ])->assertSessionHasNoErrors();
    }

    public function test_password_link_can_be_sent()
    {
        Notification::fake();
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create();

        $this->actingAs($admin)->post(route('admin.users.password-link', $user))->assertRedirect(route('admin.users.index'));

        Notification::assertSentTo($user, ResetPassword::class);
    }
}

<?php

namespace Tests\Feature\Admin;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoleManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_roles_page_requires_permission()
    {
        $this->actingAs(User::factory()->create())->get(route('admin.roles.index'))->assertForbidden();

        $this->actingAs(User::factory()->withPermissions(['roles' => ['view']])->create())
            ->get(route('admin.roles.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('admin/roles/index')->has('areas')->has('abilities'));
    }

    public function test_admin_creates_role_with_sanitized_permissions()
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('admin.roles.store'), [
            'name' => 'Redaktion',
            'description' => 'Pflegt Inhalte',
            'permissions' => ['users' => ['update'], 'nope' => ['view']],
        ])->assertSessionHasNoErrors();

        $role = Role::query()->where('name', 'Redaktion')->firstOrFail();
        $this->assertSame(['users' => ['view', 'update']], $role->permissions);
        $this->assertFalse($role->full_access);
        $this->assertFalse($role->is_system);
    }

    public function test_full_access_role_keeps_its_rights_and_cannot_be_deleted()
    {
        $admin = User::factory()->admin()->create();
        $role = Role::query()->where('full_access', true)->firstOrFail();

        $this->actingAs($admin)->put(route('admin.roles.update', $role), [
            'name' => 'Admin',
            'permissions' => [],
        ])->assertSessionHasNoErrors();

        $this->assertTrue($role->fresh()->full_access);
        $this->assertSame('Admin', $role->fresh()->name);

        $this->actingAs($admin)->delete(route('admin.roles.destroy', $role))->assertSessionHasErrors('role');
        $this->assertNotNull($role->fresh());
    }

    public function test_role_in_use_cannot_be_deleted()
    {
        $admin = User::factory()->admin()->create();
        $role = Role::factory()->create();
        User::factory()->create(['role_id' => $role->id]);

        $this->actingAs($admin)->delete(route('admin.roles.destroy', $role))
            ->assertSessionHasErrors(['role' => 'Die Rolle ist noch 1 Benutzer zugewiesen.']);

        $role->users()->delete();

        $this->actingAs($admin)->delete(route('admin.roles.destroy', $role))->assertSessionHasNoErrors();
        $this->assertNull($role->fresh());
    }

    public function test_non_admins_can_only_grant_their_own_permissions()
    {
        $manager = User::factory()->withPermissions(['roles' => ['view', 'create', 'update']])->create();

        $this->actingAs($manager)->post(route('admin.roles.store'), [
            'name' => 'Zu viel',
            'permissions' => ['users' => ['delete']],
        ])->assertSessionHasErrors('permissions');

        $this->actingAs($manager)->post(route('admin.roles.store'), [
            'name' => 'Passt',
            'permissions' => ['roles' => ['view']],
        ])->assertSessionHasNoErrors();

        // Auch die eigene Rolle lässt sich nicht aufbohren.
        $this->actingAs($manager)->put(route('admin.roles.update', $manager->role), [
            'name' => $manager->role->name,
            'permissions' => ['roles' => ['view', 'create', 'update', 'delete']],
        ])->assertSessionHasErrors('permissions');

        $admin = Role::query()->where('full_access', true)->firstOrFail();
        $this->actingAs($manager)->put(route('admin.roles.update', $admin), ['name' => 'Gekapert'])->assertForbidden();
    }
}

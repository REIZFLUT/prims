<?php

namespace App\Http\Requests\Admin;

use App\Models\Role;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RoleRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $role = $this->route('role');

        return [
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('roles', 'name')->ignore($role instanceof Role ? $role->id : null),
            ],
            'description' => ['nullable', 'string', 'max:1000'],
            'permissions' => ['array'],
            'permissions.*' => ['array'],
            'permissions.*.*' => ['string'],
        ];
    }

    /**
     * Die Rechte-Map, bereinigt auf bekannte Bereiche und Abilities.
     *
     * @return array<string, list<string>>
     */
    public function permissions(): array
    {
        return Role::sanitizePermissions($this->input('permissions', []));
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductAttributeGroup;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use LogicException;

/**
 * Attributgruppen — die Reiter der Produktmaske.
 *
 * Rümpfe werden von der Karte „Definitions-Verwaltung" implementiert;
 * Signaturen sind eingefroren. Vertrag: docs/plan-produkte.md.
 */
class ProductAttributeGroupController extends Controller
{
    /**
     * Attributgruppe anlegen.
     */
    public function store(Request $request): RedirectResponse
    {
        throw new LogicException('ProductAttributeGroupController@store ist noch nicht implementiert.');
    }

    /**
     * Attributgruppe bearbeiten.
     */
    public function update(Request $request, ProductAttributeGroup $group): RedirectResponse
    {
        throw new LogicException('ProductAttributeGroupController@update ist noch nicht implementiert.');
    }

    /**
     * Attributgruppe löschen — ihre Attribute rutschen nach „Allgemein".
     */
    public function destroy(Request $request, ProductAttributeGroup $group): RedirectResponse
    {
        throw new LogicException('ProductAttributeGroupController@destroy ist noch nicht implementiert.');
    }

    /**
     * Reihenfolge der Attributgruppen speichern.
     */
    public function reorder(Request $request): RedirectResponse
    {
        throw new LogicException('ProductAttributeGroupController@reorder ist noch nicht implementiert.');
    }
}

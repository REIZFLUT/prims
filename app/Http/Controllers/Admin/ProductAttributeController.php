<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductAttribute;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;
use LogicException;

/**
 * Globale Attributdefinitionen inklusive Reihenfolge.
 *
 * Rümpfe werden von der Karte „Definitions-Verwaltung" implementiert;
 * Signaturen sind eingefroren. Vertrag: docs/plan-produkte.md.
 */
class ProductAttributeController extends Controller
{
    /**
     * Gruppen und Attribute für die Definitionsseite.
     */
    public function index(): Response
    {
        throw new LogicException('ProductAttributeController@index ist noch nicht implementiert.');
    }

    /**
     * Attribut anlegen.
     */
    public function store(Request $request): RedirectResponse
    {
        throw new LogicException('ProductAttributeController@store ist noch nicht implementiert.');
    }

    /**
     * Attribut bearbeiten.
     */
    public function update(Request $request, ProductAttribute $attribute): RedirectResponse
    {
        throw new LogicException('ProductAttributeController@update ist noch nicht implementiert.');
    }

    /**
     * Attribut löschen — nur solange keine Werte daran hängen.
     */
    public function destroy(Request $request, ProductAttribute $attribute): RedirectResponse
    {
        throw new LogicException('ProductAttributeController@destroy ist noch nicht implementiert.');
    }

    /**
     * Reihenfolge der Attribute speichern.
     */
    public function reorder(Request $request): RedirectResponse
    {
        throw new LogicException('ProductAttributeController@reorder ist noch nicht implementiert.');
    }
}

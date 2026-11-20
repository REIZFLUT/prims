<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductType;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;
use LogicException;

/**
 * Produkt-Basistypen samt Zuordnung von Gruppen und Attributen.
 *
 * In ArchStudio liegen die globalen Definitionsrouten hinter der
 * Admin-Middleware; hier hängen sie am Bereich `product_definitions`, damit sich
 * eine Rolle ohne Definitionsrechte bauen lässt.
 *
 * Rümpfe werden von der Karte „Definitions-Verwaltung" implementiert;
 * Signaturen sind eingefroren. Vertrag: docs/plan-produkte.md.
 */
class ProductTypeController extends Controller
{
    /**
     * Basistypen mit ihrer Zuordnung (Gruppen und Attribute).
     */
    public function index(): Response
    {
        throw new LogicException('ProductTypeController@index ist noch nicht implementiert.');
    }

    /**
     * Basistyp anlegen.
     */
    public function store(Request $request): RedirectResponse
    {
        throw new LogicException('ProductTypeController@store ist noch nicht implementiert.');
    }

    /**
     * Basistyp bearbeiten.
     */
    public function update(Request $request, ProductType $type): RedirectResponse
    {
        throw new LogicException('ProductTypeController@update ist noch nicht implementiert.');
    }

    /**
     * Basistyp löschen — nur solange kein Produkt ihn verwendet.
     */
    public function destroy(Request $request, ProductType $type): RedirectResponse
    {
        throw new LogicException('ProductTypeController@destroy ist noch nicht implementiert.');
    }

    /**
     * Das definierte Set des Typs ersetzen: Gruppen und die darin einzeln
     * gewählten Attribute.
     */
    public function updateAssignments(Request $request, ProductType $type): RedirectResponse
    {
        throw new LogicException('ProductTypeController@updateAssignments ist noch nicht implementiert.');
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;
use LogicException;

/**
 * Produkte: Liste und Produktmaske.
 *
 * GLOBALE Stammdaten — anders als in ArchStudio (ProductController dort) hängt
 * nichts an einem Projekt. Welche Reiter und Attribute die Maske zeigt, folgt
 * aus dem Basistyp des Produkts (product_type_attribute / _group).
 *
 * Rümpfe werden von der Karte „Fach-Backend" implementiert; die Signaturen und
 * Parameter-Namen sind eingefroren (Route-Model-Binding und die generierten
 * Wayfinder-Actions hängen daran). Vertrag: docs/plan-produkte.md.
 */
class ProductController extends Controller
{
    /**
     * Liste aller Produkte mit Typ-Filter.
     */
    public function index(Request $request): Response
    {
        throw new LogicException('ProductController@index ist noch nicht implementiert.');
    }

    /**
     * Produkt anlegen.
     */
    public function store(Request $request): RedirectResponse
    {
        throw new LogicException('ProductController@store ist noch nicht implementiert.');
    }

    /**
     * Produktmaske: Attributraster und Varianten des Produkts.
     */
    public function show(Request $request, Product $product): Response
    {
        throw new LogicException('ProductController@show ist noch nicht implementiert.');
    }

    /**
     * Produktkopfdaten (Name, SKU, Beschreibung, Basistyp) speichern.
     */
    public function update(Request $request, Product $product): RedirectResponse
    {
        throw new LogicException('ProductController@update ist noch nicht implementiert.');
    }

    /**
     * Produkt löschen (Varianten und Werte gehen mit).
     */
    public function destroy(Request $request, Product $product): RedirectResponse
    {
        throw new LogicException('ProductController@destroy ist noch nicht implementiert.');
    }

    /**
     * Die Attributwerte des Basisprodukts als Ganzes speichern.
     */
    public function updateAttributes(Request $request, Product $product): RedirectResponse
    {
        throw new LogicException('ProductController@updateAttributes ist noch nicht implementiert.');
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use LogicException;

/**
 * Varianten eines Produkts.
 *
 * Die Werte einer Variante decken beides ab: Überschreibungen der geerbten
 * `applies_to = product`-Attribute und die direkten Werte reiner
 * Variantenattribute (`applies_to = variant`). Ein leerer Wert löscht die Zeile
 * und stellt damit den geerbten Produktwert wieder her.
 *
 * Rümpfe werden von der Karte „Fach-Backend" implementiert; Signaturen und
 * Parameter-Namen sind eingefroren (scopeBindings an der Route hängt daran).
 */
class ProductVariantController extends Controller
{
    /**
     * Variante anlegen.
     */
    public function store(Request $request, Product $product): RedirectResponse
    {
        throw new LogicException('ProductVariantController@store ist noch nicht implementiert.');
    }

    /**
     * Variante umbenennen.
     */
    public function update(Request $request, Product $product, ProductVariant $variant): RedirectResponse
    {
        throw new LogicException('ProductVariantController@update ist noch nicht implementiert.');
    }

    /**
     * Variante löschen.
     */
    public function destroy(Request $request, Product $product, ProductVariant $variant): RedirectResponse
    {
        throw new LogicException('ProductVariantController@destroy ist noch nicht implementiert.');
    }

    /**
     * Die eigenen Werte der Variante speichern (Überschreibungen und
     * Variantenattribute).
     */
    public function updateAttributes(Request $request, Product $product, ProductVariant $variant): RedirectResponse
    {
        throw new LogicException('ProductVariantController@updateAttributes ist noch nicht implementiert.');
    }
}

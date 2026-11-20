/**
 * Ein Schlüssel aus einer Bezeichnung: Kleinbuchstaben, Ziffern und `_`, wie
 * es der Server für Basistypen, Gruppen, Attribute und Tabellenspalten
 * verlangt. Umlaute werden ausgeschrieben („Größe“ → `groesse`).
 */
export function slugify(value: string): string {
    return value
        .toLowerCase()
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
}

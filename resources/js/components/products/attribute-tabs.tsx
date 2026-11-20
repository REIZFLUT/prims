import { Link2, PenLine, RotateCcw } from 'lucide-react';
import AttributeField, {
    type AttributeValue,
    type FieldAttribute,
} from './attribute-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Eine dem Basistyp zugeordnete Attributgruppe (= ein Reiter). */
export type AttributeGroup = {
    id: number;
    key: string;
    label: string;
    sort_order: number;
};

/**
 * Ein Attribut des Basistyps, so wie `products.show` es liefert. `options` ist
 * unbehandeltes JSON: bei `select`/`multiselect` eine Liste, bei `table` ein
 * Objekt mit `columns` — gelesen wird es über die Helfer in
 * `attribute-field.tsx`.
 */
export type ProductAttribute = {
    id: number;
    group_id: number | null;
    key: string;
    label: string;
    description: string | null;
    type: string;
    options: unknown;
    unit: string | null;
    applies_to: string;
    sort_order: number;
};

/** Ein Reiter des Attributrasters. */
export type AttributeTab = {
    key: string;
    label: string;
    attributes: ProductAttribute[];
};

const GENERAL_TAB_KEY = 'general';
const GENERAL_TAB_LABEL = 'Allgemein';

const bySortOrder = <T extends { sort_order: number; label: string }>(
    a: T,
    b: T,
): number =>
    a.sort_order - b.sort_order || a.label.localeCompare(b.label, 'de');

/**
 * Baut die Reiter des Rasters: ein Reiter je zugeordneter Gruppe (nach
 * `sort_order`), Attribute ohne Gruppe in „Allgemein". Leere Reiter fallen weg.
 *
 * Attribute, deren Gruppe nicht unter `attributeGroups` steht, kann es nach den
 * Regeln des Servers nicht geben (ein Attribut ist einem Typ nur zuordenbar,
 * wenn seine Gruppe es auch ist); sie würden hier nicht erscheinen.
 */
export function buildAttributeTabs(
    attributeGroups: AttributeGroup[],
    attributes: ProductAttribute[],
): AttributeTab[] {
    const sorted = [...attributes].sort(bySortOrder);

    const tabs = [...attributeGroups]
        .sort(bySortOrder)
        .map((group) => ({
            key: `group-${group.id}`,
            label: group.label,
            attributes: sorted.filter(
                (attribute) => attribute.group_id === group.id,
            ),
        }))
        .filter((tab) => tab.attributes.length > 0);

    const ungrouped = sorted.filter((attribute) => attribute.group_id === null);

    if (ungrouped.length > 0) {
        tabs.push({
            key: GENERAL_TAB_KEY,
            label: GENERAL_TAB_LABEL,
            attributes: ungrouped,
        });
    }

    return tabs;
}

/** Reiterleiste des Rasters. */
export function AttributeTabBar({
    tabs,
    activeTab,
    onChange,
}: {
    tabs: AttributeTab[];
    activeTab: string | null;
    onChange: (key: string) => void;
}) {
    if (tabs.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap gap-1 border-b">
            {tabs.map((tab) => (
                <button
                    key={tab.key}
                    type="button"
                    data-test={`attribute-tab-${tab.key}`}
                    onClick={() => onChange(tab.key)}
                    className={cn(
                        '-mb-px rounded-t-md border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                        activeTab === tab.key
                            ? 'border-primary text-foreground'
                            : 'border-transparent text-muted-foreground hover:text-foreground',
                    )}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
}

type AttributeFieldRowProps = {
    attribute: ProductAttribute;
    value: AttributeValue;
    onChange: (value: AttributeValue) => void;
    canWrite: boolean;
    /**
     * Nur im Variantenraster gesetzt: `true` heißt „kein eigener Wert, der
     * Produktwert gilt" — dann steht das Abzeichen „Geerbt" am Feld.
     */
    inherited?: boolean;
    onActivateOverride?: () => void;
    onReset?: () => void;
    /** Nur Variantenattribut: am Basisprodukt gibt es dafür keinen Wert. */
    variantOnly?: boolean;
    error?: string;
    cellErrors?: Record<string, string>;
};

/**
 * Eine Feldzeile des Rasters: Beschriftung, Vererbungs-Abzeichen bzw.
 * „Überschreiben"/„Zurücksetzen", das eigentliche Eingabefeld und der Hinweis
 * des Attributs.
 */
export function AttributeFieldRow({
    attribute,
    value,
    onChange,
    canWrite,
    inherited,
    onActivateOverride,
    onReset,
    variantOnly = false,
    error,
    cellErrors,
}: AttributeFieldRowProps) {
    const showInheritance = inherited !== undefined;
    const disabled = !canWrite || variantOnly || inherited === true;
    const field: FieldAttribute = attribute;

    return (
        <div
            data-test={`attribute-row-${attribute.key}`}
            className={attribute.type === 'table' ? 'md:col-span-2' : undefined}
        >
            <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-sm font-medium">
                    {attribute.label}
                    {attribute.unit && (
                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                            ({attribute.unit})
                        </span>
                    )}
                </label>

                {variantOnly ? (
                    <Badge variant="outline">Je Variante</Badge>
                ) : (
                    showInheritance &&
                    (inherited ? (
                        <Badge variant="secondary" data-test="inherited-badge">
                            <Link2 />
                            Geerbt
                        </Badge>
                    ) : (
                        canWrite && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={onReset}
                                data-test={`reset-${attribute.key}`}
                            >
                                <RotateCcw />
                                Zurücksetzen
                            </Button>
                        )
                    ))
                )}
            </div>

            <AttributeField
                attribute={field}
                value={value}
                onChange={onChange}
                disabled={disabled}
                invalid={error !== undefined}
                cellErrors={cellErrors}
            />

            {attribute.description && (
                <p className="mt-1 text-xs text-muted-foreground">
                    {attribute.description}
                </p>
            )}

            {variantOnly && (
                <p className="mt-1 text-xs text-muted-foreground">
                    Dieses Attribut wird je Variante gepflegt.
                </p>
            )}

            {error && <p className="mt-1 text-sm text-destructive">{error}</p>}

            {showInheritance && inherited && canWrite && (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-1.5 px-0"
                    onClick={onActivateOverride}
                    data-test={`override-${attribute.key}`}
                >
                    <PenLine />
                    Überschreiben
                </Button>
            )}
        </div>
    );
}

type AttributeGridProps = {
    tabs: AttributeTab[];
    activeTab: string | null;
    values: Record<number, AttributeValue>;
    onChange: (attributeId: number, value: AttributeValue) => void;
    canWrite: boolean;
    /** Gesetzt im Variantenraster: Attribute mit eigenem Wert. */
    overrideActive?: Set<number>;
    onActivateOverride?: (attributeId: number) => void;
    onReset?: (attributeId: number) => void;
    /** Nur Variantenattribute, die am Basisprodukt schreibgeschützt sind. */
    readOnlyIds?: Set<number>;
    errors?: Record<number, string>;
    cellErrors?: Record<number, Record<string, string>>;
    emptyLabel?: string;
};

/**
 * Das Raster des aktiven Reiters: zweispaltig, Tabellenfelder über die volle
 * Breite. Die Vererbung gilt nur für Produktattribute einer Variante — für
 * reine Variantenattribute gibt es nichts zu erben.
 */
export function AttributeGrid({
    tabs,
    activeTab,
    values,
    onChange,
    canWrite,
    overrideActive,
    onActivateOverride,
    onReset,
    readOnlyIds,
    errors = {},
    cellErrors = {},
    emptyLabel = 'Keine Attribute in diesem Reiter.',
}: AttributeGridProps) {
    const tab = tabs.find((item) => item.key === activeTab);

    if (!tab) {
        return (
            <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                {emptyLabel}
            </p>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {tab.attributes.map((attribute) => (
                <AttributeFieldRow
                    key={attribute.id}
                    attribute={attribute}
                    value={values[attribute.id] ?? null}
                    onChange={(value) => onChange(attribute.id, value)}
                    canWrite={canWrite}
                    inherited={
                        overrideActive === undefined ||
                        attribute.applies_to !== 'product'
                            ? undefined
                            : !overrideActive.has(attribute.id)
                    }
                    onActivateOverride={() =>
                        onActivateOverride?.(attribute.id)
                    }
                    onReset={() => onReset?.(attribute.id)}
                    variantOnly={readOnlyIds?.has(attribute.id) ?? false}
                    error={errors[attribute.id]}
                    cellErrors={cellErrors[attribute.id]}
                />
            ))}
        </div>
    );
}

import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import TableAttributeField from './table-attribute-field';

/**
 * Wert eines Attributs, so wie er im JSON des Vertrags ankommt und wieder
 * gesendet wird: Skalar, Liste (Mehrfachauswahl) oder Zeilenliste (Tabelle).
 * `null` heißt „kein Wert" und löscht beim Speichern die Wertezeile.
 */
export type AttributeValue =
    | string
    | number
    | boolean
    | string[]
    | TableRow[]
    | null;

/** Eine Zeile eines `table`-Werts: Spaltenschlüssel → Zellwert. */
export type TableRow = Record<string, AttributeValue>;

/** Eine Spalte eines `table`-Attributs (`options.columns`). */
export type TableColumn = {
    key: string;
    label: string;
    type: string;
    unit?: string | null;
    options?: string[] | null;
};

/**
 * Das Minimum, das ein Feld über sein Attribut wissen muss. Damit lässt sich
 * dieselbe Komponente auch für die Spalten einer Tabelle verwenden.
 */
export type FieldAttribute = {
    type: string;
    options?: unknown;
    unit?: string | null;
};

/**
 * Platzhalter für „kein Wert" in einer Auswahlliste: Radix erlaubt an einem
 * Eintrag keinen leeren Wert, also braucht der leere Eintrag einen Namen.
 */
export const EMPTY_SELECT_VALUE = '__empty__';

/** Die Auswahloptionen eines `select`/`multiselect`-Attributs. */
export function selectOptions(attribute: { options?: unknown }): string[] {
    const options = attribute.options;

    return Array.isArray(options)
        ? options.filter(
              (option): option is string => typeof option === 'string',
          )
        : [];
}

/** Die Spalten eines `table`-Attributs, geprüft statt geraten (JSON). */
export function tableColumns(attribute: { options?: unknown }): TableColumn[] {
    const options = attribute.options;

    if (
        options === null ||
        typeof options !== 'object' ||
        Array.isArray(options)
    ) {
        return [];
    }

    const columns = (options as { columns?: unknown }).columns;

    return Array.isArray(columns) ? columns.filter(isTableColumn) : [];
}

function isTableColumn(value: unknown): value is TableColumn {
    if (value === null || typeof value !== 'object') {
        return false;
    }

    const column = value as Partial<TableColumn>;

    return (
        typeof column.key === 'string' &&
        typeof column.label === 'string' &&
        typeof column.type === 'string'
    );
}

/** Die Zeilen eines `table`-Werts (alles andere wird verworfen). */
export function tableRows(value: AttributeValue): TableRow[] {
    const raw: unknown = value;

    return Array.isArray(raw) ? raw.filter(isTableRow) : [];
}

function isTableRow(value: unknown): value is TableRow {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Skalarwert als Text für `text`/`textarea`/`url`. */
function asText(value: AttributeValue): string {
    if (value === null || typeof value === 'object') {
        return '';
    }

    return String(value);
}

/** Zahlwert als Text für `integer`/`decimal`. */
function asNumberText(value: AttributeValue): string {
    return typeof value === 'number' || typeof value === 'string'
        ? String(value)
        : '';
}

/**
 * `datetime-local` erwartet „YYYY-MM-DDTHH:MM"; gespeicherte Werte können ein
 * Leerzeichen als Trenner oder Sekunden tragen.
 */
function asDateTimeLocal(value: AttributeValue): string {
    if (typeof value !== 'string') {
        return '';
    }

    const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(value);

    return match ? `${match[1]}T${match[2]}` : value;
}

/** Datumsteil eines Werts für ein `date`-Feld. */
function asDate(value: AttributeValue): string {
    return typeof value === 'string' ? value.slice(0, 10) : '';
}

/** Zahl oder `null` — leer löscht den Wert. */
function asNumber(raw: string): number | null {
    if (raw === '') {
        return null;
    }

    const parsed = Number(raw);

    return Number.isNaN(parsed) ? null : parsed;
}

type AttributeFieldProps = {
    attribute: FieldAttribute;
    value: AttributeValue;
    onChange: (value: AttributeValue) => void;
    disabled?: boolean;
    invalid?: boolean;
    /** Fehler einzelner Tabellenzellen, Schlüssel „zeilenindex.spaltenschlüssel". */
    cellErrors?: Record<string, string>;
};

/**
 * Eingabefeld für einen Attributwert, je nach `type` des Attributs. Alle
 * Skalartypen des Vertrags werden hier abgedeckt; `table` reicht an den
 * Tabellen-Editor weiter, der seine Zellen wieder über diese Komponente baut.
 */
export default function AttributeField({
    attribute,
    value,
    onChange,
    disabled = false,
    invalid = false,
    cellErrors = {},
}: AttributeFieldProps) {
    const inputId = useId();

    switch (attribute.type) {
        case 'table':
            return (
                <TableAttributeField
                    attribute={attribute}
                    value={value}
                    onChange={onChange}
                    disabled={disabled}
                    cellErrors={cellErrors}
                />
            );

        case 'textarea':
            return (
                <textarea
                    id={inputId}
                    rows={3}
                    disabled={disabled}
                    value={asText(value)}
                    onChange={(event) => onChange(event.target.value)}
                    aria-invalid={invalid || undefined}
                    className="min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive"
                />
            );

        case 'integer':
        case 'decimal':
            return (
                <Input
                    id={inputId}
                    type="number"
                    step={attribute.type === 'integer' ? '1' : 'any'}
                    disabled={disabled}
                    value={asNumberText(value)}
                    onChange={(event) => onChange(asNumber(event.target.value))}
                    aria-invalid={invalid || undefined}
                />
            );

        case 'boolean':
            return (
                <div className="flex h-9 items-center gap-2">
                    <Checkbox
                        id={inputId}
                        checked={value === true}
                        disabled={disabled}
                        aria-invalid={invalid || undefined}
                        onCheckedChange={(checked) =>
                            onChange(checked === true)
                        }
                    />
                    <Label htmlFor={inputId}>Ja</Label>
                </div>
            );

        case 'date':
            return (
                <Input
                    id={inputId}
                    type="date"
                    disabled={disabled}
                    value={asDate(value)}
                    onChange={(event) =>
                        onChange(
                            event.target.value === ''
                                ? null
                                : event.target.value,
                        )
                    }
                    aria-invalid={invalid || undefined}
                />
            );

        case 'datetime':
            return (
                <Input
                    id={inputId}
                    type="datetime-local"
                    disabled={disabled}
                    value={asDateTimeLocal(value)}
                    onChange={(event) =>
                        onChange(
                            event.target.value === ''
                                ? null
                                : event.target.value,
                        )
                    }
                    aria-invalid={invalid || undefined}
                />
            );

        case 'url':
            return (
                <Input
                    id={inputId}
                    type="url"
                    placeholder="https://…"
                    disabled={disabled}
                    value={asText(value)}
                    onChange={(event) => onChange(event.target.value)}
                    aria-invalid={invalid || undefined}
                />
            );

        case 'select': {
            const options = selectOptions(attribute);
            const current =
                typeof value === 'string' && value !== '' ? value : null;

            return (
                <Select
                    value={current ?? EMPTY_SELECT_VALUE}
                    disabled={disabled}
                    onValueChange={(next) =>
                        onChange(next === EMPTY_SELECT_VALUE ? null : next)
                    }
                >
                    <SelectTrigger
                        id={inputId}
                        className="w-full"
                        aria-invalid={invalid || undefined}
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={EMPTY_SELECT_VALUE}>—</SelectItem>
                        {/* Ein Wert, der nicht mehr in den Optionen steht, darf
                            nicht stillschweigend verschwinden. */}
                        {current !== null && !options.includes(current) && (
                            <SelectItem value={current}>
                                {current} (unbekannt)
                            </SelectItem>
                        )}
                        {options.map((option) => (
                            <SelectItem key={option} value={option}>
                                {option}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            );
        }

        case 'multiselect': {
            const options = selectOptions(attribute);
            const selected = Array.isArray(value)
                ? value.filter(
                      (item): item is string => typeof item === 'string',
                  )
                : [];

            if (options.length === 0) {
                return (
                    <p className="text-xs text-muted-foreground">
                        Keine Optionen definiert.
                    </p>
                );
            }

            return (
                <div className="flex flex-wrap gap-1.5">
                    {options.map((option) => {
                        const active = selected.includes(option);

                        return (
                            <Button
                                key={option}
                                type="button"
                                size="sm"
                                variant={active ? 'default' : 'outline'}
                                disabled={disabled}
                                aria-pressed={active}
                                className="rounded-full"
                                onClick={() =>
                                    onChange(
                                        active
                                            ? selected.filter(
                                                  (item) => item !== option,
                                              )
                                            : [...selected, option],
                                    )
                                }
                            >
                                {option}
                            </Button>
                        );
                    })}
                </div>
            );
        }

        default:
            return (
                <Input
                    id={inputId}
                    type="text"
                    disabled={disabled}
                    value={asText(value)}
                    onChange={(event) => onChange(event.target.value)}
                    aria-invalid={invalid || undefined}
                />
            );
    }
}

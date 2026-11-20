import {
    Caption1,
    Dropdown,
    Input,
    Option,
    Switch,
    Textarea,
    ToggleButton,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import { useId } from 'react';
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
 * Platzhalter für „kein Wert" in einer Auswahlliste: der leere Eintrag
 * braucht einen eigenen Optionswert.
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

const useStyles = makeStyles({
    full: { width: '100%' },
    chips: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: tokens.spacingHorizontalXS,
    },
    muted: { color: tokens.colorNeutralForeground3 },
});

type AttributeFieldProps = {
    attribute: FieldAttribute;
    value: AttributeValue;
    onChange: (value: AttributeValue) => void;
    /** Für die Beschriftung (`<Label htmlFor>`) der Feldzeile. */
    id?: string;
    disabled?: boolean;
    invalid?: boolean;
    /** Kompakt (Tabellenzellen). */
    size?: 'small' | 'medium';
    /** Zugänglicher Name, wenn keine sichtbare Beschriftung da ist. */
    ariaLabel?: string;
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
    id,
    disabled = false,
    invalid = false,
    size = 'medium',
    ariaLabel,
    cellErrors = {},
}: AttributeFieldProps) {
    const styles = useStyles();
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const common = {
        id: inputId,
        disabled,
        size,
        'aria-label': ariaLabel,
        'aria-invalid': invalid || undefined,
        className: styles.full,
    } as const;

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
                <Textarea
                    {...common}
                    rows={3}
                    resize="vertical"
                    value={asText(value)}
                    onChange={(_, data) => onChange(data.value)}
                />
            );

        case 'integer':
        case 'decimal':
            return (
                <Input
                    {...common}
                    type="number"
                    step={attribute.type === 'integer' ? '1' : 'any'}
                    value={asNumberText(value)}
                    onChange={(_, data) => onChange(asNumber(data.value))}
                />
            );

        case 'boolean':
            return (
                <Switch
                    id={inputId}
                    checked={value === true}
                    disabled={disabled}
                    label={value === true ? 'Ja' : 'Nein'}
                    aria-label={ariaLabel}
                    onChange={(_, data) => onChange(data.checked)}
                />
            );

        case 'date':
            return (
                <Input
                    {...common}
                    type="date"
                    value={asDate(value)}
                    onChange={(_, data) =>
                        onChange(data.value === '' ? null : data.value)
                    }
                />
            );

        case 'datetime':
            return (
                <Input
                    {...common}
                    type="datetime-local"
                    value={asDateTimeLocal(value)}
                    onChange={(_, data) =>
                        onChange(data.value === '' ? null : data.value)
                    }
                />
            );

        case 'url':
            return (
                <Input
                    {...common}
                    type="url"
                    placeholder="https://…"
                    value={asText(value)}
                    onChange={(_, data) => onChange(data.value)}
                />
            );

        case 'select': {
            const options = selectOptions(attribute);
            const current =
                typeof value === 'string' && value !== '' ? value : null;

            return (
                <Dropdown
                    {...common}
                    value={current ?? ''}
                    placeholder="—"
                    selectedOptions={[current ?? EMPTY_SELECT_VALUE]}
                    onOptionSelect={(_, data) =>
                        onChange(
                            data.optionValue === EMPTY_SELECT_VALUE ||
                                data.optionValue === undefined
                                ? null
                                : data.optionValue,
                        )
                    }
                >
                    <Option value={EMPTY_SELECT_VALUE} text="—">
                        —
                    </Option>
                    {/* Ein Wert, der nicht mehr in den Optionen steht, darf
                        nicht stillschweigend verschwinden. */}
                    {current !== null && !options.includes(current) && (
                        <Option
                            value={current}
                        >{`${current} (unbekannt)`}</Option>
                    )}
                    {options.map((option) => (
                        <Option key={option} value={option}>
                            {option}
                        </Option>
                    ))}
                </Dropdown>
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
                    <Caption1 className={styles.muted}>
                        Keine Optionen definiert.
                    </Caption1>
                );
            }

            return (
                <div
                    className={styles.chips}
                    role="group"
                    aria-label={ariaLabel}
                    id={inputId}
                >
                    {options.map((option) => {
                        const active = selected.includes(option);

                        return (
                            <ToggleButton
                                key={option}
                                size="small"
                                shape="circular"
                                appearance={active ? 'primary' : 'outline'}
                                checked={active}
                                disabled={disabled}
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
                            </ToggleButton>
                        );
                    })}
                </div>
            );
        }

        default:
            return (
                <Input
                    {...common}
                    type="text"
                    value={asText(value)}
                    onChange={(_, data) => onChange(data.value)}
                />
            );
    }
}

import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AttributeField, {
    tableColumns,
    tableRows,
    type AttributeValue,
    type FieldAttribute,
    type TableRow,
} from './attribute-field';

/** Eine Zeile anhängen. */
export function addTableRow(rows: TableRow[]): TableRow[] {
    return [...rows, {}];
}

/** Eine Zeile entfernen. */
export function removeTableRow(rows: TableRow[], rowIndex: number): TableRow[] {
    return rows.filter((_, index) => index !== rowIndex);
}

/** Eine Zelle setzen, ohne die übrigen Zeilen anzufassen. */
export function updateTableCell(
    rows: TableRow[],
    rowIndex: number,
    columnKey: string,
    cellValue: AttributeValue,
): TableRow[] {
    return rows.map((row, index) =>
        index === rowIndex ? { ...row, [columnKey]: cellValue } : row,
    );
}

type TableAttributeFieldProps = {
    attribute: FieldAttribute;
    value: AttributeValue;
    onChange: (value: AttributeValue) => void;
    disabled?: boolean;
    /** Fehler einzelner Zellen, Schlüssel „zeilenindex.spaltenschlüssel". */
    cellErrors?: Record<string, string>;
};

/**
 * Editor für einen `table`-Wert: eine Zeile je Datensatz, eine Spalte je
 * Eintrag in `options.columns`. Jede Zelle rendert dasselbe Eingabefeld wie ein
 * Attribut ihres Spaltentyps — deshalb gibt es für Text-, Datums-, Zahlen- und
 * Auswahlspalten genau ein Verhalten.
 */
export default function TableAttributeField({
    attribute,
    value,
    onChange,
    disabled = false,
    cellErrors = {},
}: TableAttributeFieldProps) {
    const columns = tableColumns(attribute);
    const rows = tableRows(value);

    if (columns.length === 0) {
        return (
            <p className="text-xs text-muted-foreground">
                Für dieses Attribut sind noch keine Spalten definiert.
            </p>
        );
    }

    return (
        <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                className="px-3 py-2 text-left text-xs font-medium"
                            >
                                {column.label}
                                {column.unit && (
                                    <span className="ml-1 font-normal">
                                        ({column.unit})
                                    </span>
                                )}
                            </th>
                        ))}
                        {!disabled && <th className="w-10" />}
                    </tr>
                </thead>
                <tbody>
                    {rows.length === 0 && (
                        <tr>
                            <td
                                colSpan={columns.length + (disabled ? 0 : 1)}
                                className="px-3 py-4 text-center text-xs text-muted-foreground"
                            >
                                Noch keine Zeilen.
                            </td>
                        </tr>
                    )}

                    {rows.map((row, rowIndex) => (
                        <tr key={rowIndex} className="border-t">
                            {columns.map((column) => {
                                const error =
                                    cellErrors[`${rowIndex}.${column.key}`];

                                return (
                                    <td
                                        key={column.key}
                                        className="px-3 py-2 align-top"
                                    >
                                        <AttributeField
                                            attribute={{
                                                type: column.type,
                                                options: column.options,
                                            }}
                                            value={row[column.key] ?? null}
                                            onChange={(cellValue) =>
                                                onChange(
                                                    updateTableCell(
                                                        rows,
                                                        rowIndex,
                                                        column.key,
                                                        cellValue,
                                                    ),
                                                )
                                            }
                                            disabled={disabled}
                                            invalid={error !== undefined}
                                        />
                                        {error && (
                                            <p className="mt-1 text-xs text-destructive">
                                                {error}
                                            </p>
                                        )}
                                    </td>
                                );
                            })}

                            {!disabled && (
                                <td className="px-2 py-2 text-right align-top">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Zeile ${rowIndex + 1} löschen`}
                                        onClick={() =>
                                            onChange(
                                                removeTableRow(rows, rowIndex),
                                            )
                                        }
                                    >
                                        <Trash2 />
                                    </Button>
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>

            {!disabled && (
                <Button
                    type="button"
                    variant="ghost"
                    className="w-full rounded-none border-t"
                    onClick={() => onChange(addTableRow(rows))}
                >
                    <Plus />
                    Zeile hinzufügen
                </Button>
            )}
        </div>
    );
}

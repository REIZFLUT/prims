import {
    Button,
    Caption1,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow as FluentTableRow,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import { Add20Regular, Delete20Regular } from '@fluentui/react-icons';
import InputError from '@/components/input-error';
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

const useStyles = makeStyles({
    wrap: {
        overflowX: 'auto',
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        borderRadius: tokens.borderRadiusMedium,
    },
    cell: {
        verticalAlign: 'top',
        paddingTop: tokens.spacingVerticalXS,
        paddingBottom: tokens.spacingVerticalXS,
        minWidth: '140px',
    },
    actions: { width: '44px' },
    unit: {
        marginLeft: tokens.spacingHorizontalXS,
        color: tokens.colorNeutralForeground3,
        fontWeight: tokens.fontWeightRegular,
    },
    empty: {
        textAlign: 'center',
        color: tokens.colorNeutralForeground3,
    },
    add: {
        width: '100%',
        borderRadius: 0,
        borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
    muted: { color: tokens.colorNeutralForeground3 },
});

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
    const styles = useStyles();
    const columns = tableColumns(attribute);
    const rows = tableRows(value);

    if (columns.length === 0) {
        return (
            <Caption1 className={styles.muted}>
                Für dieses Attribut sind noch keine Spalten definiert.
            </Caption1>
        );
    }

    return (
        <div className={styles.wrap}>
            <Table size="small">
                <TableHeader>
                    <FluentTableRow>
                        {columns.map((column) => (
                            <TableHeaderCell key={column.key}>
                                {column.label}
                                {column.unit && (
                                    <span className={styles.unit}>
                                        ({column.unit})
                                    </span>
                                )}
                            </TableHeaderCell>
                        ))}
                        {!disabled && (
                            <TableHeaderCell
                                className={styles.actions}
                                aria-label="Aktionen"
                            />
                        )}
                    </FluentTableRow>
                </TableHeader>
                <TableBody>
                    {rows.length === 0 && (
                        <FluentTableRow>
                            <TableCell
                                colSpan={columns.length + (disabled ? 0 : 1)}
                                className={styles.empty}
                            >
                                Noch keine Zeilen.
                            </TableCell>
                        </FluentTableRow>
                    )}

                    {rows.map((row, rowIndex) => (
                        <FluentTableRow key={rowIndex}>
                            {columns.map((column) => {
                                const error =
                                    cellErrors[`${rowIndex}.${column.key}`];

                                return (
                                    <TableCell
                                        key={column.key}
                                        className={styles.cell}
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
                                            size="small"
                                            ariaLabel={`${column.label}, Zeile ${rowIndex + 1}`}
                                            disabled={disabled}
                                            invalid={error !== undefined}
                                        />
                                        <InputError message={error} />
                                    </TableCell>
                                );
                            })}

                            {!disabled && (
                                <TableCell className={styles.cell}>
                                    <Button
                                        type="button"
                                        appearance="subtle"
                                        size="small"
                                        icon={<Delete20Regular />}
                                        aria-label={`Zeile ${rowIndex + 1} löschen`}
                                        onClick={() =>
                                            onChange(
                                                removeTableRow(rows, rowIndex),
                                            )
                                        }
                                    />
                                </TableCell>
                            )}
                        </FluentTableRow>
                    ))}
                </TableBody>
            </Table>

            {!disabled && (
                <Button
                    type="button"
                    appearance="subtle"
                    className={styles.add}
                    icon={<Add20Regular />}
                    onClick={() => onChange(addTableRow(rows))}
                >
                    Zeile hinzufügen
                </Button>
            )}
        </div>
    );
}

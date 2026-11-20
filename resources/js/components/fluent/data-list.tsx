import {
    DataGrid,
    DataGridBody,
    DataGridCell,
    DataGridHeader,
    DataGridHeaderCell,
    DataGridRow,
    createTableColumn,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import type {
    TableColumnDefinition,
    TableColumnSizingOptions,
} from '@fluentui/react-components';
import { useMemo } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

export type DataListColumn<T> = {
    id: string;
    label: string;
    render: (item: T) => ReactNode;
    /** Sortierschlüssel; ohne ist die Spalte nicht sortierbar. */
    sortValue?: (item: T) => string | number;
    /** Mindest- bzw. Startbreite in px. */
    width?: number;
};

const useStyles = makeStyles({
    wrap: { overflowX: 'auto' },
    grid: { minWidth: '640px' },
    row: { cursor: 'pointer', minHeight: '60px' },
    headerCell: {
        paddingTop: tokens.spacingVerticalS,
        paddingBottom: tokens.spacingVerticalS,
        paddingLeft: tokens.spacingHorizontalM,
        paddingRight: tokens.spacingHorizontalM,
        fontWeight: tokens.fontWeightSemibold,
    },
    cell: {
        paddingTop: tokens.spacingVerticalM,
        paddingBottom: tokens.spacingVerticalM,
        paddingLeft: tokens.spacingHorizontalM,
        paddingRight: tokens.spacingHorizontalM,
    },
    empty: {
        padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalL}`,
        textAlign: 'center',
        color: tokens.colorNeutralForeground3,
    },
});

/**
 * Liste im Stil der Microsoft-Web-Apps (Fluent `DataGrid`): Auswahl-Spalte,
 * sortierbare Köpfe, ein markierter Eintrag, auf den die Befehlsleiste wirkt.
 * Doppelklick bzw. Enter öffnet den Eintrag (`onOpen`).
 */
export function DataList<T>({
    items,
    columns,
    getRowId,
    selectedId,
    onSelect,
    onOpen,
    rowTest,
    emptyText = 'Keine Einträge.',
    ariaLabel,
}: {
    items: T[];
    columns: DataListColumn<T>[];
    getRowId: (item: T) => number;
    selectedId: number | null;
    onSelect: (id: number | null) => void;
    onOpen?: (item: T) => void;
    rowTest?: (item: T) => string;
    emptyText?: ReactNode;
    ariaLabel: string;
}) {
    const styles = useStyles();

    const definitions = useMemo<TableColumnDefinition<T>[]>(
        () =>
            columns.map((column) =>
                createTableColumn<T>({
                    columnId: column.id,
                    renderHeaderCell: () => column.label,
                    renderCell: column.render,
                    compare: column.sortValue
                        ? (a, b) => {
                              const left = column.sortValue!(a);
                              const right = column.sortValue!(b);

                              return typeof left === 'number' &&
                                  typeof right === 'number'
                                  ? left - right
                                  : String(left).localeCompare(
                                        String(right),
                                        'de',
                                    );
                          }
                        : () => 0,
                }),
            ),
        [columns],
    );

    const sizing = useMemo<TableColumnSizingOptions>(
        () =>
            Object.fromEntries(
                columns
                    .filter((column) => column.width)
                    .map((column) => [
                        column.id,
                        {
                            minWidth: column.width,
                            defaultWidth: column.width,
                        },
                    ]),
            ),
        [columns],
    );

    return (
        <div className={styles.wrap}>
            <DataGrid
                items={items}
                columns={definitions}
                getRowId={getRowId}
                sortable
                selectionMode="single"
                subtleSelection
                selectedItems={
                    selectedId === null ? new Set() : new Set([selectedId])
                }
                onSelectionChange={(_, data) => {
                    const [first] = [...data.selectedItems];

                    onSelect(first === undefined ? null : Number(first));
                }}
                columnSizingOptions={sizing}
                resizableColumns={Object.keys(sizing).length > 0}
                focusMode="composite"
                aria-label={ariaLabel}
                className={styles.grid}
            >
                <DataGridHeader>
                    <DataGridRow>
                        {({ renderHeaderCell }) => (
                            <DataGridHeaderCell className={styles.headerCell}>
                                {renderHeaderCell()}
                            </DataGridHeaderCell>
                        )}
                    </DataGridRow>
                </DataGridHeader>
                <DataGridBody<T>>
                    {({ item, rowId }) => (
                        <DataGridRow<T>
                            key={rowId}
                            className={styles.row}
                            data-test={rowTest?.(item)}
                            onDoubleClick={() => onOpen?.(item)}
                            onKeyDown={(
                                event: KeyboardEvent<HTMLDivElement>,
                            ) => {
                                if (event.key === 'Enter' && onOpen) {
                                    onOpen(item);
                                }
                            }}
                        >
                            {({ renderCell }) => (
                                <DataGridCell className={styles.cell}>
                                    {renderCell(item)}
                                </DataGridCell>
                            )}
                        </DataGridRow>
                    )}
                </DataGridBody>
            </DataGrid>
            {items.length === 0 && (
                <div className={styles.empty}>{emptyText}</div>
            )}
        </div>
    );
}

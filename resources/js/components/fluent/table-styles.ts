import { makeStyles, tokens } from '@fluentui/react-components';

/** Rahmen und Zellen für Tabellen der Verwaltung (Fluent `Table`). */
export const useTableStyles = makeStyles({
    wrap: {
        overflowX: 'auto',
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        borderRadius: tokens.borderRadiusLarge,
        backgroundColor: tokens.colorNeutralBackground1,
    },
    table: { minWidth: '640px' },
    stacked: {
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        maxWidth: '100%',
        overflow: 'hidden',
        paddingTop: tokens.spacingVerticalS,
        paddingBottom: tokens.spacingVerticalS,
    },
    actionsCell: { width: '56px', textAlign: 'right' },
    empty: {
        textAlign: 'center',
        color: tokens.colorNeutralForeground3,
        paddingTop: tokens.spacingVerticalXXL,
        paddingBottom: tokens.spacingVerticalXXL,
    },
});

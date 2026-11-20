import {
    Toolbar,
    makeStyles,
    mergeClasses,
    tokens,
} from '@fluentui/react-components';
import type { ReactNode } from 'react';

const useStyles = makeStyles({
    bar: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: tokens.spacingHorizontalXS,
        minHeight: '44px',
        padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    },
    divided: {
        borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
    end: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        marginLeft: 'auto',
        paddingLeft: tokens.spacingHorizontalS,
    },
});

/**
 * Befehlsleiste über einer Liste oder Maske, wie in den Microsoft-Web-Apps:
 * links die Befehle (`ToolbarButton`), rechts Filter und Suche (`end`).
 */
export function CommandBar({
    children,
    end,
    divided = true,
    label = 'Befehle',
}: {
    children?: ReactNode;
    end?: ReactNode;
    divided?: boolean;
    label?: string;
}) {
    const styles = useStyles();

    return (
        <Toolbar
            aria-label={label}
            className={mergeClasses(styles.bar, divided && styles.divided)}
        >
            {children}
            {end && <div className={styles.end}>{end}</div>}
        </Toolbar>
    );
}

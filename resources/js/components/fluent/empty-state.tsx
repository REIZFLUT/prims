import { Body1, makeStyles, tokens } from '@fluentui/react-components';
import type { ReactNode } from 'react';

const useStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: tokens.spacingVerticalS,
        padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalL}`,
        border: `${tokens.strokeWidthThin} dashed ${tokens.colorNeutralStroke1}`,
        borderRadius: tokens.borderRadiusLarge,
        color: tokens.colorNeutralForeground3,
        textAlign: 'center',
    },
});

/** Hinweis, wenn eine Liste oder ein Bereich nichts zu zeigen hat. */
export function EmptyState({
    children,
    action,
}: {
    children: ReactNode;
    action?: ReactNode;
}) {
    const styles = useStyles();

    return (
        <div className={styles.root}>
            <Body1>{children}</Body1>
            {action}
        </div>
    );
}

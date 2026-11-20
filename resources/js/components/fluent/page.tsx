import { Body1, Title3, makeStyles, tokens } from '@fluentui/react-components';
import type { ReactNode } from 'react';

const useStyles = makeStyles({
    page: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXL,
        padding: `${tokens.spacingVerticalXL} ${tokens.spacingHorizontalXXL}`,
        minWidth: 0,
        '@media (max-width: 640px)': {
            padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalL}`,
        },
    },
    header: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalL,
    },
    titles: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXS,
        minWidth: 0,
    },
    title: { margin: 0 },
    description: { color: tokens.colorNeutralForeground3 },
    actions: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
});

/** Der Inhaltsbereich einer Seite im App-Rahmen. */
export function Page({ children }: { children: ReactNode }) {
    const styles = useStyles();

    return <div className={styles.page}>{children}</div>;
}

/** Seitentitel mit Beschreibung und Aktionen rechts. */
export function PageHeader({
    title,
    description,
    actions,
    meta,
}: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    meta?: ReactNode;
}) {
    const styles = useStyles();

    return (
        <div className={styles.header}>
            <div className={styles.titles}>
                <Title3 as="h1" className={styles.title}>
                    {title}
                </Title3>
                {meta}
                {description && (
                    <Body1 className={styles.description}>{description}</Body1>
                )}
            </div>
            {actions && <div className={styles.actions}>{actions}</div>}
        </div>
    );
}

import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import type { HTMLAttributes } from 'react';

const useStyles = makeStyles({
    surface: {
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        backgroundColor: tokens.colorNeutralBackground1,
        borderRadius: tokens.borderRadiusLarge,
        boxShadow: tokens.shadow4,
        overflow: 'hidden',
    },
    padded: { padding: tokens.spacingHorizontalXL },
});

/**
 * Die weiße Fläche auf grauem Grund, auf der Listen und Masken liegen
 * (Microsoft 365 Admin Center). Ohne `padded` liegen Befehlsleiste und Liste
 * bündig am Rand.
 */
export function Surface({
    padded = false,
    className,
    ...props
}: HTMLAttributes<HTMLDivElement> & { padded?: boolean }) {
    const styles = useStyles();

    return (
        <div
            className={mergeClasses(
                styles.surface,
                padded && styles.padded,
                className,
            )}
            {...props}
        />
    );
}

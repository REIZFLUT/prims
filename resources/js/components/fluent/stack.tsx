import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import type { HTMLAttributes } from 'react';

type Gap = 'none' | 'xs' | 's' | 'm' | 'l' | 'xl' | 'xxl';
type Align = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
type Justify = 'start' | 'center' | 'end' | 'between';

const useStyles = makeStyles({
    root: { display: 'flex', flexDirection: 'column', minWidth: 0 },
    horizontal: { flexDirection: 'row' },
    wrap: { flexWrap: 'wrap' },
    grow: { flexGrow: 1 },
    gapnone: { gap: 0 },
    gapxs: { gap: tokens.spacingVerticalXS },
    gaps: { gap: tokens.spacingVerticalS },
    gapm: { gap: tokens.spacingVerticalM },
    gapl: { gap: tokens.spacingVerticalL },
    gapxl: { gap: tokens.spacingVerticalXL },
    gapxxl: { gap: tokens.spacingVerticalXXL },
    alignstart: { alignItems: 'flex-start' },
    aligncenter: { alignItems: 'center' },
    alignend: { alignItems: 'flex-end' },
    alignstretch: { alignItems: 'stretch' },
    alignbaseline: { alignItems: 'baseline' },
    justifystart: { justifyContent: 'flex-start' },
    justifycenter: { justifyContent: 'center' },
    justifyend: { justifyContent: 'flex-end' },
    justifybetween: { justifyContent: 'space-between' },
});

export type StackProps = HTMLAttributes<HTMLDivElement> & {
    horizontal?: boolean;
    wrap?: boolean;
    grow?: boolean;
    gap?: Gap;
    align?: Align;
    justify?: Justify;
};

/**
 * Flex-Spalte (bzw. mit `horizontal` Flex-Zeile) mit Abständen aus den
 * Fluent-Tokens — der Ersatz für die `flex gap-*`-Klassen von früher.
 */
export function Stack({
    horizontal = false,
    wrap = false,
    grow = false,
    gap = 'm',
    align,
    justify,
    className,
    ...props
}: StackProps) {
    const styles = useStyles();

    return (
        <div
            className={mergeClasses(
                styles.root,
                horizontal && styles.horizontal,
                wrap && styles.wrap,
                grow && styles.grow,
                styles[`gap${gap}`],
                align && styles[`align${align}`],
                justify && styles[`justify${justify}`],
                className,
            )}
            {...props}
        />
    );
}

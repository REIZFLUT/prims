import { webDarkTheme, webLightTheme } from '@fluentui/react-components';
import type { Theme } from '@fluentui/react-components';
import type { ResolvedAppearance } from '@/hooks/use-appearance';

/**
 * Die Themes von PRIMS: Fluent-Standard (Markenfarbe Blau), hell und dunkel.
 * Eine eigene Markenfarbe ließe sich später über `createLightTheme(brand)`
 * nachziehen, ohne dass sich an den Seiten etwas ändert.
 */
export const lightTheme: Theme = webLightTheme;

export const darkTheme: Theme = webDarkTheme;

export function themeFor(appearance: ResolvedAppearance): Theme {
    return appearance === 'dark' ? darkTheme : lightTheme;
}

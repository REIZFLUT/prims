import { makeStyles, tokens } from '@fluentui/react-components';

/** Gemeinsame Formular-Stile (Inertia-`<Form>` nimmt nur eine Klasse an). */
export const useFormStyles = makeStyles({
    form: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
    },
    actions: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
    },
    full: { width: '100%' },
    status: {
        color: tokens.colorPaletteGreenForeground1,
        textAlign: 'center',
    },
    muted: {
        color: tokens.colorNeutralForeground3,
        textAlign: 'center',
    },
});

import { Caption1, makeStyles, tokens } from '@fluentui/react-components';

const useStyles = makeStyles({
    root: { color: tokens.colorPaletteRedForeground1, display: 'block' },
});

/**
 * Fehlermeldung außerhalb eines `Field` (z. B. in Tabellenzellen). In
 * Formularen gehört die Meldung an `Field validationMessage`.
 */
export default function InputError({ message }: { message?: string }) {
    const styles = useStyles();

    return message ? (
        <Caption1 className={styles.root} role="alert">
            {message}
        </Caption1>
    ) : null;
}

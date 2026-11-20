import {
    Button,
    Dialog,
    DialogActions,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import type { FormEvent, ReactNode } from 'react';

const useStyles = makeStyles({
    small: { maxWidth: '480px' },
    medium: { maxWidth: '600px' },
    large: { maxWidth: '760px' },
    content: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
        paddingTop: tokens.spacingVerticalS,
    },
    description: {
        color: tokens.colorNeutralForeground3,
        margin: 0,
    },
});

/**
 * Ein Dialog mit Formular: Titel, Beschreibung, Felder, „Abbrechen“ und der
 * Absende-Button. Schließen über Escape oder „Abbrechen“ ruft `onClose`.
 */
export function FormDialog({
    open = true,
    title,
    description,
    children,
    submitLabel,
    processing = false,
    submitDisabled = false,
    size = 'small',
    submitTest,
    onSubmit,
    onClose,
}: {
    open?: boolean;
    title: ReactNode;
    description?: ReactNode;
    children: ReactNode;
    submitLabel: string;
    processing?: boolean;
    /** Absenden zusätzlich sperren (z. B. wenn Pflichtangaben fehlen). */
    submitDisabled?: boolean;
    size?: 'small' | 'medium' | 'large';
    submitTest?: string;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onClose: () => void;
}) {
    const styles = useStyles();

    return (
        <Dialog open={open} onOpenChange={(_, data) => !data.open && onClose()}>
            <DialogSurface className={styles[size]}>
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        onSubmit(event);
                    }}
                >
                    <DialogBody>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogContent className={styles.content}>
                            {description && (
                                <p className={styles.description}>
                                    {description}
                                </p>
                            )}
                            {children}
                        </DialogContent>
                        <DialogActions>
                            <Button
                                type="button"
                                appearance="secondary"
                                onClick={onClose}
                            >
                                Abbrechen
                            </Button>
                            <Button
                                type="submit"
                                appearance="primary"
                                disabled={processing || submitDisabled}
                                data-test={submitTest}
                            >
                                {submitLabel}
                            </Button>
                        </DialogActions>
                    </DialogBody>
                </form>
            </DialogSurface>
        </Dialog>
    );
}

import {
    Button,
    DrawerBody,
    DrawerFooter,
    DrawerHeader,
    DrawerHeaderTitle,
    OverlayDrawer,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import { Dismiss24Regular } from '@fluentui/react-icons';
import type { FormEvent, ReactNode } from 'react';

const useStyles = makeStyles({
    form: {
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1,
        minHeight: 0,
    },
    body: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
        paddingTop: tokens.spacingVerticalS,
        paddingBottom: tokens.spacingVerticalL,
    },
    description: {
        color: tokens.colorNeutralForeground3,
        margin: 0,
    },
    footer: {
        borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        paddingTop: tokens.spacingVerticalM,
    },
});

/**
 * Anlegen und Bearbeiten im Seitenpanel, das von rechts hereinfährt – wie im
 * Microsoft 365 Admin Center. Kopf mit Titel und Schließen, darunter die
 * Felder, unten fest „Speichern“ und „Abbrechen“. Escape oder ein Klick
 * daneben ruft `onClose`.
 */
export function FormPanel({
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
    /** small = 480 px, medium = 640 px, large = 940 px (Fluent „large“). */
    size?: 'small' | 'medium' | 'large';
    submitTest?: string;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onClose: () => void;
}) {
    const styles = useStyles();
    const width = size === 'large' ? undefined : size === 'medium' ? 640 : 480;

    return (
        <OverlayDrawer
            open={open}
            position="end"
            size={size === 'large' ? 'large' : 'medium'}
            style={width ? { width: `min(${width}px, 100vw)` } : undefined}
            onOpenChange={(_, data) => !data.open && onClose()}
        >
            <form
                className={styles.form}
                onSubmit={(event) => {
                    event.preventDefault();
                    onSubmit(event);
                }}
            >
                <DrawerHeader>
                    <DrawerHeaderTitle
                        action={
                            <Button
                                appearance="subtle"
                                aria-label="Schließen"
                                icon={<Dismiss24Regular />}
                                onClick={onClose}
                            />
                        }
                    >
                        {title}
                    </DrawerHeaderTitle>
                </DrawerHeader>

                <DrawerBody className={styles.body}>
                    {description && (
                        <p className={styles.description}>{description}</p>
                    )}
                    {children}
                </DrawerBody>

                <DrawerFooter className={styles.footer}>
                    <Button
                        type="submit"
                        appearance="primary"
                        disabled={processing || submitDisabled}
                        data-test={submitTest}
                    >
                        {submitLabel}
                    </Button>
                    <Button
                        type="button"
                        appearance="secondary"
                        onClick={onClose}
                    >
                        Abbrechen
                    </Button>
                </DrawerFooter>
            </form>
        </OverlayDrawer>
    );
}

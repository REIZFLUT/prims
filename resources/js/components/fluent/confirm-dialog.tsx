import {
    Button,
    Dialog,
    DialogActions,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    makeStyles,
} from '@fluentui/react-components';
import type { ReactNode } from 'react';
import { DangerButton } from '@/components/fluent/danger-button';

const useStyles = makeStyles({
    surface: { maxWidth: '480px' },
});

/**
 * Rückfrage vor einer endgültigen Aktion, standardmäßig Löschen.
 */
export function ConfirmDialog({
    open,
    title,
    children,
    confirmLabel = 'Löschen',
    processing = false,
    confirmTest,
    onConfirm,
    onClose,
}: {
    open: boolean;
    title: ReactNode;
    children: ReactNode;
    confirmLabel?: string;
    processing?: boolean;
    confirmTest?: string;
    onConfirm: () => void;
    onClose: () => void;
}) {
    const styles = useStyles();

    return (
        <Dialog
            open={open}
            modalType="alert"
            onOpenChange={(_, data) => !data.open && onClose()}
        >
            <DialogSurface className={styles.surface}>
                <DialogBody>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogContent>{children}</DialogContent>
                    <DialogActions>
                        <Button appearance="secondary" onClick={onClose}>
                            Abbrechen
                        </Button>
                        <DangerButton
                            onClick={onConfirm}
                            disabled={processing}
                            data-test={confirmTest}
                        >
                            {confirmLabel}
                        </DangerButton>
                    </DialogActions>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    );
}

import {
    Toast,
    ToastTitle,
    Toaster,
    useId,
    useToastController,
} from '@fluentui/react-components';
import { useEffect } from 'react';
import { useFlashToast } from '@/hooks/use-flash-toast';
import type { FlashToast } from '@/types/ui';

type Intent = FlashToast['type'];

let dispatch: ((intent: Intent, message: string) => void) | null = null;

function show(intent: Intent, message: string): void {
    dispatch?.(intent, message);
}

/**
 * Rückmeldungen von überall aus auslösen, ohne den Controller durchzureichen:
 * `toast.error('…')`. Angezeigt werden sie vom `AppToaster` im App-Rahmen.
 */
export const toast = {
    success: (message: string) => show('success', message),
    info: (message: string) => show('info', message),
    warning: (message: string) => show('warning', message),
    error: (message: string) => show('error', message),
};

/** Der eine Toaster der App; zeigt auch die Flash-Toasts des Servers. */
export function AppToaster() {
    const toasterId = useId('toaster');
    const { dispatchToast } = useToastController(toasterId);

    useEffect(() => {
        dispatch = (intent, message) =>
            dispatchToast(
                <Toast>
                    <ToastTitle>{message}</ToastTitle>
                </Toast>,
                { intent, position: 'bottom-end' },
            );

        return () => {
            dispatch = null;
        };
    }, [dispatchToast]);

    useFlashToast();

    return <Toaster toasterId={toasterId} />;
}

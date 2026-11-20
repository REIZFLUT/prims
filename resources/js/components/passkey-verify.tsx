import type { UrlMethodPair } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import {
    Button,
    Divider,
    Spinner,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import { Key20Regular } from '@fluentui/react-icons';
import { usePasskeyVerify } from '@laravel/passkeys/react';
import InputError from '@/components/input-error';

type Props = {
    routes?: {
        options: UrlMethodPair;
        submit: UrlMethodPair;
    };
    label?: string;
    loadingLabel?: string;
    separator?: string;
};

const useStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalS,
        textAlign: 'center',
    },
    button: { width: '100%' },
    divider: { color: tokens.colorNeutralForeground3 },
});

export default function PasskeyVerify({
    routes,
    label,
    loadingLabel,
    separator,
}: Props = {}) {
    const styles = useStyles();
    const { verify, isLoading, error, isSupported } = usePasskeyVerify({
        ...(routes && {
            routes: {
                options: routes.options.url,
                submit: routes.submit.url,
            },
        }),
        onSuccess: (response) => {
            router.visit(response.redirect ?? '/dashboard');
        },
    });

    if (!isSupported) {
        return null;
    }

    return (
        <>
            <div className={styles.root}>
                <Button
                    type="button"
                    className={styles.button}
                    onClick={verify}
                    disabled={isLoading}
                    icon={
                        isLoading ? <Spinner size="tiny" /> : <Key20Regular />
                    }
                >
                    {isLoading
                        ? (loadingLabel ?? 'Wird geprüft …')
                        : (label ?? 'Mit Passkey anmelden')}
                </Button>
                <InputError message={error ?? undefined} />
            </div>

            <Divider className={styles.divider}>
                {separator ?? 'Oder mit E-Mail-Adresse'}
            </Divider>
        </>
    );
}

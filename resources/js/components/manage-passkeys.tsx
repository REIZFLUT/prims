import { router } from '@inertiajs/react';
import { Card, makeStyles } from '@fluentui/react-components';
import { destroy } from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyRegistrationController';
import { EmptyState } from '@/components/fluent/empty-state';
import { Stack } from '@/components/fluent/stack';
import Heading from '@/components/heading';
import PasskeyItem from '@/components/passkey-item';
import PasskeyRegistration from '@/components/passkey-register';
import type { Passkey } from '@/types/auth';

export type Props = {
    canManagePasskeys?: boolean;
    passkeys?: Passkey[];
};

const useStyles = makeStyles({
    list: { padding: 0, gap: 0 },
});

export default function ManagePasskeys(props: Props) {
    const styles = useStyles();
    const passkeys = props.passkeys ?? [];

    const handleDelete = (id: number, onError: () => void) => {
        router.delete(destroy.url(id), {
            preserveScroll: true,
            onError,
        });
    };

    if (!(props.canManagePasskeys ?? false)) {
        return null;
    }

    return (
        <Stack gap="l">
            <Heading
                variant="small"
                title="Passkeys"
                description="Passkeys für die Anmeldung ohne Passwort"
            />

            {passkeys.length > 0 ? (
                <Card className={styles.list}>
                    {passkeys.map((passkey) => (
                        <PasskeyItem
                            key={passkey.id}
                            passkey={passkey}
                            onDelete={handleDelete}
                        />
                    ))}
                </Card>
            ) : (
                <EmptyState>
                    Noch keine Passkeys. Mit einem Passkey meldest du dich ohne
                    Passwort an.
                </EmptyState>
            )}

            <PasskeyRegistration onSuccess={() => router.reload()} />
        </Stack>
    );
}

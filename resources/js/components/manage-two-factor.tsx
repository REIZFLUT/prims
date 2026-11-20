import { Form } from '@inertiajs/react';
import { Body1, Button, makeStyles, tokens } from '@fluentui/react-components';
import { ShieldCheckmark20Regular } from '@fluentui/react-icons';
import { useEffect, useRef, useState } from 'react';
import { DangerButton } from '@/components/fluent/danger-button';
import { Stack } from '@/components/fluent/stack';
import Heading from '@/components/heading';
import TwoFactorRecoveryCodes from '@/components/two-factor-recovery-codes';
import TwoFactorSetupModal from '@/components/two-factor-setup-modal';
import { useTwoFactorAuth } from '@/hooks/use-two-factor-auth';
import { disable, enable } from '@/routes/two-factor';

export type Props = {
    canManageTwoFactor?: boolean;
    requiresConfirmation?: boolean;
    twoFactorEnabled?: boolean;
};

const useStyles = makeStyles({
    muted: { color: tokens.colorNeutralForeground3 },
});

export default function ManageTwoFactor(props: Props) {
    const styles = useStyles();
    const requiresConfirmation = props.requiresConfirmation ?? false;
    const twoFactorEnabled = props.twoFactorEnabled ?? false;

    const {
        qrCodeSvg,
        hasSetupData,
        manualSetupKey,
        clearSetupData,
        clearTwoFactorAuthData,
        fetchSetupData,
        recoveryCodesList,
        fetchRecoveryCodes,
        errors,
    } = useTwoFactorAuth();
    const [showSetupModal, setShowSetupModal] = useState<boolean>(false);
    const prevTwoFactorEnabled = useRef(twoFactorEnabled);

    useEffect(() => {
        if (prevTwoFactorEnabled.current && !twoFactorEnabled) {
            clearTwoFactorAuthData();
        }

        prevTwoFactorEnabled.current = twoFactorEnabled;
    }, [twoFactorEnabled, clearTwoFactorAuthData]);

    if (!(props.canManageTwoFactor ?? false)) {
        return null;
    }

    return (
        <Stack gap="l">
            <Heading
                variant="small"
                title="Zwei-Faktor-Anmeldung"
                description="Zusätzlicher Code beim Anmelden"
            />
            {twoFactorEnabled ? (
                <Stack gap="l" align="start">
                    <Body1 className={styles.muted}>
                        Beim Anmelden fragen wir zusätzlich einen Code ab, den
                        deine Authenticator-App (TOTP) auf dem Handy erzeugt.
                    </Body1>

                    <Form {...disable.form()}>
                        {({ processing }) => (
                            <DangerButton type="submit" disabled={processing}>
                                2FA ausschalten
                            </DangerButton>
                        )}
                    </Form>

                    <TwoFactorRecoveryCodes
                        recoveryCodesList={recoveryCodesList}
                        fetchRecoveryCodes={fetchRecoveryCodes}
                        errors={errors}
                    />
                </Stack>
            ) : (
                <Stack gap="l" align="start">
                    <Body1 className={styles.muted}>
                        Mit Zwei-Faktor-Anmeldung fragen wir beim Anmelden
                        zusätzlich einen Code ab, den eine Authenticator-App
                        (TOTP) auf deinem Handy erzeugt.
                    </Body1>

                    {hasSetupData ? (
                        <Button
                            appearance="primary"
                            icon={<ShieldCheckmark20Regular />}
                            onClick={() => setShowSetupModal(true)}
                        >
                            Einrichtung fortsetzen
                        </Button>
                    ) : (
                        <Form
                            {...enable.form()}
                            onSuccess={() => setShowSetupModal(true)}
                        >
                            {({ processing }) => (
                                <Button
                                    type="submit"
                                    appearance="primary"
                                    disabled={processing}
                                >
                                    2FA einschalten
                                </Button>
                            )}
                        </Form>
                    )}
                </Stack>
            )}

            <TwoFactorSetupModal
                isOpen={showSetupModal}
                onClose={() => setShowSetupModal(false)}
                requiresConfirmation={requiresConfirmation}
                twoFactorEnabled={twoFactorEnabled}
                qrCodeSvg={qrCodeSvg}
                manualSetupKey={manualSetupKey}
                clearSetupData={clearSetupData}
                fetchSetupData={fetchSetupData}
                errors={errors}
            />
        </Stack>
    );
}

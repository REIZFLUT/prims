import { Form } from '@inertiajs/react';
import {
    Button,
    Dialog,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    Divider,
    Input,
    Spinner,
    Tooltip,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import {
    Checkmark20Regular,
    Copy20Regular,
    QrCode24Regular,
} from '@fluentui/react-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AlertError from '@/components/alert-error';
import { OtpInput } from '@/components/fluent/otp-input';
import InputError from '@/components/input-error';
import { useClipboard } from '@/hooks/use-clipboard';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { confirm } from '@/routes/two-factor';

const useStyles = makeStyles({
    surface: { maxWidth: '440px' },
    content: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: tokens.spacingVerticalL,
        textAlign: 'center',
    },
    badge: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '48px',
        height: '48px',
        borderRadius: tokens.borderRadiusCircular,
        backgroundColor: tokens.colorBrandBackground2,
        color: tokens.colorBrandForeground1,
    },
    description: { color: tokens.colorNeutralForeground3, margin: 0 },
    qr: {
        width: '220px',
        height: '220px',
        padding: tokens.spacingHorizontalS,
        borderRadius: tokens.borderRadiusLarge,
        // Der QR-Code bleibt auch im Dunkelmodus schwarz auf weiß – so lesen
        // ihn alle Apps zuverlässig.
        backgroundColor: '#ffffff',
        border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        '& svg': { width: '100%', height: '100%' },
    },
    full: { width: '100%' },
    divider: { width: '100%', color: tokens.colorNeutralForeground3 },
    key: { width: '100%', fontFamily: tokens.fontFamilyMonospace },
    row: { display: 'flex', gap: tokens.spacingHorizontalM, width: '100%' },
    grow: { flexGrow: 1 },
});

function TwoFactorSetupStep({
    qrCodeSvg,
    manualSetupKey,
    buttonText,
    onNextStep,
    errors,
}: {
    qrCodeSvg: string | null;
    manualSetupKey: string | null;
    buttonText: string;
    onNextStep: () => void;
    errors: string[];
}) {
    const styles = useStyles();
    const [copiedText, copy] = useClipboard();
    const copied = copiedText === manualSetupKey;

    if (errors?.length) {
        return <AlertError errors={errors} />;
    }

    return (
        <>
            <div className={styles.qr}>
                {qrCodeSvg ? (
                    <div
                        className={styles.full}
                        dangerouslySetInnerHTML={{ __html: qrCodeSvg }}
                    />
                ) : (
                    <Spinner />
                )}
            </div>

            <Button
                appearance="primary"
                className={styles.full}
                onClick={onNextStep}
            >
                {buttonText}
            </Button>

            <Divider className={styles.divider}>
                oder den Schlüssel von Hand eingeben
            </Divider>

            {manualSetupKey ? (
                <Input
                    className={styles.key}
                    readOnly
                    value={manualSetupKey}
                    aria-label="Schlüssel"
                    contentAfter={
                        <Tooltip
                            content={copied ? 'Kopiert' : 'Kopieren'}
                            relationship="label"
                        >
                            <Button
                                appearance="transparent"
                                size="small"
                                icon={
                                    copied ? (
                                        <Checkmark20Regular />
                                    ) : (
                                        <Copy20Regular />
                                    )
                                }
                                onClick={() => copy(manualSetupKey)}
                            />
                        </Tooltip>
                    }
                />
            ) : (
                <Spinner size="small" />
            )}
        </>
    );
}

function TwoFactorVerificationStep({
    onClose,
    onBack,
}: {
    onClose: () => void;
    onBack: () => void;
}) {
    const styles = useStyles();
    const [code, setCode] = useState<string>('');

    return (
        <Form
            {...confirm.form()}
            onSuccess={() => onClose()}
            resetOnError
            resetOnSuccess
            className={styles.content}
        >
            {({
                processing,
                errors,
            }: {
                processing: boolean;
                errors?: { confirmTwoFactorAuthentication?: { code?: string } };
            }) => (
                <>
                    <div>
                        <OtpInput
                            name="code"
                            value={code}
                            onChange={setCode}
                            disabled={processing}
                            invalid={
                                errors?.confirmTwoFactorAuthentication?.code !==
                                undefined
                            }
                            autoFocus
                        />
                        <InputError
                            message={
                                errors?.confirmTwoFactorAuthentication?.code
                            }
                        />
                    </div>

                    <div className={styles.row}>
                        <Button
                            type="button"
                            className={styles.grow}
                            onClick={onBack}
                            disabled={processing}
                        >
                            Zurück
                        </Button>
                        <Button
                            type="submit"
                            appearance="primary"
                            className={styles.grow}
                            disabled={
                                processing || code.length < OTP_MAX_LENGTH
                            }
                        >
                            Bestätigen
                        </Button>
                    </div>
                </>
            )}
        </Form>
    );
}

type Props = {
    isOpen: boolean;
    onClose: () => void;
    requiresConfirmation: boolean;
    twoFactorEnabled: boolean;
    qrCodeSvg: string | null;
    manualSetupKey: string | null;
    clearSetupData: () => void;
    fetchSetupData: () => Promise<void>;
    errors: string[];
};

export default function TwoFactorSetupModal({
    isOpen,
    onClose,
    requiresConfirmation,
    twoFactorEnabled,
    qrCodeSvg,
    manualSetupKey,
    clearSetupData,
    fetchSetupData,
    errors,
}: Props) {
    const styles = useStyles();
    const [showVerificationStep, setShowVerificationStep] =
        useState<boolean>(false);

    const modalConfig = useMemo<{
        title: string;
        description: string;
        buttonText: string;
    }>(() => {
        if (twoFactorEnabled) {
            return {
                title: 'Zwei-Faktor-Anmeldung eingeschaltet',
                description:
                    'Die Zwei-Faktor-Anmeldung ist eingeschaltet. Scanne den QR-Code oder gib den Schlüssel in deiner Authenticator-App ein.',
                buttonText: 'Schließen',
            };
        }

        if (showVerificationStep) {
            return {
                title: 'Code bestätigen',
                description:
                    'Gib den 6-stelligen Code aus deiner Authenticator-App ein',
                buttonText: 'Weiter',
            };
        }

        return {
            title: 'Zwei-Faktor-Anmeldung einschalten',
            description:
                'Scanne zum Abschluss den QR-Code oder gib den Schlüssel in deiner Authenticator-App ein',
            buttonText: 'Weiter',
        };
    }, [twoFactorEnabled, showVerificationStep]);

    const resetModalState = useCallback(() => {
        if (twoFactorEnabled) {
            clearSetupData();
        }

        setShowVerificationStep(false);
    }, [clearSetupData, twoFactorEnabled]);

    const handleClose = useCallback(() => {
        resetModalState();
        onClose();
    }, [onClose, resetModalState]);

    const handleModalNextStep = useCallback(() => {
        if (requiresConfirmation) {
            setShowVerificationStep(true);

            return;
        }

        clearSetupData();
        handleClose();
    }, [requiresConfirmation, clearSetupData, handleClose]);

    useEffect(() => {
        if (isOpen && !qrCodeSvg) {
            void fetchSetupData();
        }
    }, [isOpen, qrCodeSvg, fetchSetupData]);

    return (
        <Dialog
            open={isOpen}
            onOpenChange={(_, data) => !data.open && handleClose()}
        >
            <DialogSurface className={styles.surface}>
                <DialogBody>
                    <DialogContent className={styles.content}>
                        <span className={styles.badge}>
                            <QrCode24Regular />
                        </span>
                        <DialogTitle>{modalConfig.title}</DialogTitle>
                        <p className={styles.description}>
                            {modalConfig.description}
                        </p>

                        {showVerificationStep ? (
                            <TwoFactorVerificationStep
                                onClose={handleClose}
                                onBack={() => setShowVerificationStep(false)}
                            />
                        ) : (
                            <TwoFactorSetupStep
                                qrCodeSvg={qrCodeSvg}
                                manualSetupKey={manualSetupKey}
                                buttonText={modalConfig.buttonText}
                                onNextStep={handleModalNextStep}
                                errors={errors}
                            />
                        )}
                    </DialogContent>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    );
}

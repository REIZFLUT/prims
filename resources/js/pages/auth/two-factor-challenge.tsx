import { Form, Head, setLayoutProps } from '@inertiajs/react';
import { Body1, Button, Field, Input, Link } from '@fluentui/react-components';
import { useMemo, useState } from 'react';
import { useFormStyles } from '@/components/fluent/form-styles';
import { OtpInput } from '@/components/fluent/otp-input';
import InputError from '@/components/input-error';
import { store } from '@/routes/two-factor/login';

export default function TwoFactorChallenge() {
    const styles = useFormStyles();
    const [showRecoveryInput, setShowRecoveryInput] = useState<boolean>(false);
    const [code, setCode] = useState<string>('');

    const authConfigContent = useMemo<{
        title: string;
        description: string;
        toggleText: string;
    }>(() => {
        if (showRecoveryInput) {
            return {
                title: 'Wiederherstellungscode',
                description:
                    'Bestätige den Zugriff mit einem deiner Wiederherstellungscodes.',
                toggleText: 'mit einem Code aus der App anmelden',
            };
        }

        return {
            title: 'Bestätigungscode',
            description: 'Gib den Code aus deiner Authenticator-App ein.',
            toggleText: 'mit einem Wiederherstellungscode anmelden',
        };
    }, [showRecoveryInput]);

    setLayoutProps({
        title: authConfigContent.title,
        description: authConfigContent.description,
    });

    const toggleRecoveryMode = (clearErrors: () => void): void => {
        setShowRecoveryInput(!showRecoveryInput);
        clearErrors();
        setCode('');
    };

    return (
        <>
            <Head title="Zwei-Faktor-Anmeldung" />

            <Form
                {...store.form()}
                className={styles.form}
                resetOnError
                resetOnSuccess={!showRecoveryInput}
            >
                {({ errors, processing, clearErrors }) => (
                    <>
                        {showRecoveryInput ? (
                            <Field validationMessage={errors.recovery_code}>
                                <Input
                                    name="recovery_code"
                                    type="text"
                                    placeholder="Wiederherstellungscode eingeben"
                                    aria-label="Wiederherstellungscode"
                                    autoFocus
                                    required
                                />
                            </Field>
                        ) : (
                            <div>
                                <OtpInput
                                    name="code"
                                    value={code}
                                    onChange={setCode}
                                    disabled={processing}
                                    invalid={errors.code !== undefined}
                                    autoFocus
                                />
                                <InputError message={errors.code} />
                            </div>
                        )}

                        <Button
                            type="submit"
                            appearance="primary"
                            className={styles.full}
                            disabled={processing}
                        >
                            Weiter
                        </Button>

                        <Body1 align="center" className={styles.muted}>
                            oder{' '}
                            <Link
                                as="button"
                                type="button"
                                onClick={() => toggleRecoveryMode(clearErrors)}
                            >
                                {authConfigContent.toggleText}
                            </Link>
                        </Body1>
                    </>
                )}
            </Form>
        </>
    );
}

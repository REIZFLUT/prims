import { Form, Head } from '@inertiajs/react';
import { Button, Field, Spinner } from '@fluentui/react-components';
import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import { useFormStyles } from '@/components/fluent/form-styles';
import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import { store } from '@/routes/password/confirm';

export default function ConfirmPassword() {
    const styles = useFormStyles();

    return (
        <>
            <Head title="Passwort bestätigen" />

            <PasskeyVerify
                routes={{
                    options: confirmOptions(),
                    submit: confirmStore(),
                }}
                label="Mit Passkey bestätigen"
                loadingLabel="Wird bestätigt…"
                separator="Oder mit Passwort bestätigen"
            />

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className={styles.form}
            >
                {({ processing, errors }) => (
                    <>
                        <Field
                            label="Passwort"
                            validationMessage={errors.password}
                        >
                            <PasswordInput
                                id="password"
                                name="password"
                                placeholder="Passwort"
                                autoComplete="current-password"
                                autoFocus
                            />
                        </Field>

                        <Button
                            type="submit"
                            appearance="primary"
                            className={styles.full}
                            disabled={processing}
                            icon={
                                processing ? <Spinner size="tiny" /> : undefined
                            }
                            data-test="confirm-password-button"
                        >
                            Passwort bestätigen
                        </Button>
                    </>
                )}
            </Form>
        </>
    );
}

ConfirmPassword.layout = {
    title: 'Passwort bestätigen',
    description:
        'Dies ist ein geschützter Bereich. Bitte bestätige zuerst dein Passwort.',
};

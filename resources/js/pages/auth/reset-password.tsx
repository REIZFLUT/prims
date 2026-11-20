import { Form, Head } from '@inertiajs/react';
import { Button, Field, Input, Spinner } from '@fluentui/react-components';
import { useFormStyles } from '@/components/fluent/form-styles';
import PasswordInput from '@/components/password-input';
import { update } from '@/routes/password';

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
    const styles = useFormStyles();

    return (
        <>
            <Head title="Passwort setzen" />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
                className={styles.form}
            >
                {({ processing, errors }) => (
                    <>
                        <Field
                            label="E-Mail-Adresse"
                            validationMessage={errors.email}
                        >
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                autoComplete="email"
                                value={email}
                                readOnly
                            />
                        </Field>

                        <Field
                            label="Passwort"
                            validationMessage={errors.password}
                        >
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                autoFocus
                                placeholder="Passwort"
                                passwordrules={passwordRules}
                            />
                        </Field>

                        <Field
                            label="Passwort bestätigen"
                            validationMessage={errors.password_confirmation}
                        >
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder="Passwort bestätigen"
                                passwordrules={passwordRules}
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
                            data-test="reset-password-button"
                        >
                            Passwort speichern
                        </Button>
                    </>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: 'Passwort setzen',
    description: 'Lege dein neues Passwort fest',
};

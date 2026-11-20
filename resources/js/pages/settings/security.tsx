import { Form, Head } from '@inertiajs/react';
import { Button, Field } from '@fluentui/react-components';
import { useRef } from 'react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import { useFormStyles } from '@/components/fluent/form-styles';
import Heading from '@/components/heading';
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys';
import ManagePasskeys from '@/components/manage-passkeys';
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor';
import ManageTwoFactor from '@/components/manage-two-factor';
import PasswordInput from '@/components/password-input';
import { edit } from '@/routes/security';

// oxfmt-ignore
type Props = {
    passwordRules: string;
} & ManagePasskeysProps &
    ManageTwoFactorProps;

export default function Security(props: Props) {
    const styles = useFormStyles();
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    return (
        <>
            <Head title="Sicherheit" />

            <div className={styles.form}>
                <Heading
                    variant="small"
                    title="Passwort ändern"
                    description="Ein langes, zufälliges Passwort schützt dein Konto am besten"
                />

                <Form
                    {...SecurityController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    resetOnError={[
                        'password',
                        'password_confirmation',
                        'current_password',
                    ]}
                    resetOnSuccess
                    onError={(errors) => {
                        if (errors.password) {
                            passwordInput.current?.focus();
                        }

                        if (errors.current_password) {
                            currentPasswordInput.current?.focus();
                        }
                    }}
                    className={styles.form}
                >
                    {({ errors, processing }) => (
                        <>
                            <Field
                                label="Aktuelles Passwort"
                                validationMessage={errors.current_password}
                            >
                                <PasswordInput
                                    id="current_password"
                                    ref={currentPasswordInput}
                                    name="current_password"
                                    autoComplete="current-password"
                                    placeholder="Aktuelles Passwort"
                                />
                            </Field>

                            <Field
                                label="Neues Passwort"
                                validationMessage={errors.password}
                            >
                                <PasswordInput
                                    id="password"
                                    ref={passwordInput}
                                    name="password"
                                    autoComplete="new-password"
                                    placeholder="Neues Passwort"
                                    passwordrules={props.passwordRules}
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
                                    passwordrules={props.passwordRules}
                                />
                            </Field>

                            <div className={styles.actions}>
                                <Button
                                    type="submit"
                                    appearance="primary"
                                    disabled={processing}
                                    data-test="update-password-button"
                                >
                                    Speichern
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <ManageTwoFactor
                canManageTwoFactor={props.canManageTwoFactor}
                requiresConfirmation={props.requiresConfirmation}
                twoFactorEnabled={props.twoFactorEnabled}
            />

            <ManagePasskeys
                canManagePasskeys={props.canManagePasskeys}
                passkeys={props.passkeys}
            />
        </>
    );
}

Security.layout = {
    breadcrumbs: [
        {
            title: 'Sicherheit',
            href: edit(),
        },
    ],
};

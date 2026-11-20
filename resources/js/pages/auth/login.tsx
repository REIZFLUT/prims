import { Form, Head } from '@inertiajs/react';
import {
    Body1,
    Button,
    Checkbox,
    Field,
    Input,
    Spinner,
} from '@fluentui/react-components';
import { useFormStyles } from '@/components/fluent/form-styles';
import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    const styles = useFormStyles();

    return (
        <>
            <Head title="Anmelden" />

            <PasskeyVerify />

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className={styles.form}
            >
                {({ processing, errors }) => (
                    <>
                        <Field
                            label="E-Mail-Adresse"
                            required
                            validationMessage={errors.email}
                        >
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                autoFocus
                                autoComplete="email"
                                placeholder="name@beispiel.de"
                            />
                        </Field>

                        <Field
                            label="Passwort"
                            required
                            validationMessage={errors.password}
                            hint={
                                canResetPassword ? (
                                    <TextLink href={request()}>
                                        Passwort vergessen?
                                    </TextLink>
                                ) : undefined
                            }
                        >
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="current-password"
                                placeholder="Passwort"
                            />
                        </Field>

                        <Checkbox
                            id="remember"
                            name="remember"
                            label="Angemeldet bleiben"
                        />

                        <Button
                            type="submit"
                            appearance="primary"
                            className={styles.full}
                            disabled={processing}
                            icon={
                                processing ? <Spinner size="tiny" /> : undefined
                            }
                            data-test="login-button"
                        >
                            Anmelden
                        </Button>
                    </>
                )}
            </Form>

            {status && (
                <Body1 align="center" className={styles.status}>
                    {status}
                </Body1>
            )}
        </>
    );
}

Login.layout = {
    title: 'Bei PRIMS anmelden',
    description: 'Mit E-Mail-Adresse und Passwort anmelden',
};

import { Form, Head } from '@inertiajs/react';
import {
    Body1,
    Button,
    Field,
    Input,
    Spinner,
} from '@fluentui/react-components';
import { useFormStyles } from '@/components/fluent/form-styles';
import TextLink from '@/components/text-link';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    const styles = useFormStyles();

    return (
        <>
            <Head title="Passwort vergessen" />

            {status && (
                <Body1 align="center" className={styles.status}>
                    {status}
                </Body1>
            )}

            <Form {...email.form()} className={styles.form}>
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
                                autoComplete="off"
                                autoFocus
                                placeholder="name@beispiel.de"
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
                            data-test="email-password-reset-link-button"
                        >
                            Link zum Zurücksetzen senden
                        </Button>
                    </>
                )}
            </Form>

            <Body1 align="center" className={styles.muted}>
                Oder zurück zur <TextLink href={login()}>Anmeldung</TextLink>
            </Body1>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Passwort vergessen',
    description:
        'Gib deine E-Mail-Adresse ein, um einen Link zum Zurücksetzen zu bekommen',
};

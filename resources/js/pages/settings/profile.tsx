import { Form, Head, usePage } from '@inertiajs/react';
import { Button, Field, Input } from '@fluentui/react-components';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import { useFormStyles } from '@/components/fluent/form-styles';
import Heading from '@/components/heading';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile() {
    const { auth } = usePage<PageProps>().props;
    const styles = useFormStyles();

    return (
        <>
            <Head title="Profil" />

            <div className={styles.form}>
                <Heading
                    variant="small"
                    title="Profil"
                    description="Name und E-Mail-Adresse ändern"
                />

                <Form
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    className={styles.form}
                >
                    {({ processing, errors }) => (
                        <>
                            <Field
                                label="Name"
                                required
                                validationMessage={errors.name}
                            >
                                <Input
                                    id="name"
                                    defaultValue={auth.user.name}
                                    name="name"
                                    autoComplete="name"
                                    placeholder="Vor- und Nachname"
                                />
                            </Field>

                            <Field
                                label="E-Mail-Adresse"
                                required
                                validationMessage={errors.email}
                            >
                                <Input
                                    id="email"
                                    type="email"
                                    defaultValue={auth.user.email}
                                    name="email"
                                    autoComplete="username"
                                    placeholder="E-Mail-Adresse"
                                />
                            </Field>

                            <div className={styles.actions}>
                                <Button
                                    type="submit"
                                    appearance="primary"
                                    disabled={processing}
                                    data-test="update-profile-button"
                                >
                                    Speichern
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profil',
            href: edit(),
        },
    ],
};

import {
    Body1,
    Button,
    Card,
    Field,
    Input,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import { Add20Regular } from '@fluentui/react-icons';
import { usePasskeyRegister } from '@laravel/passkeys/react';
import { useState } from 'react';
import type { FormEvent } from 'react';

const useStyles = makeStyles({
    form: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalL,
    },
    actions: { display: 'flex', gap: tokens.spacingHorizontalS },
    muted: { color: tokens.colorNeutralForeground3 },
});

type Props = {
    onSuccess: () => void;
};

export default function PasskeyRegistration({ onSuccess }: Props) {
    const styles = useStyles();
    const [name, setName] = useState(() => {
        const ua = navigator.userAgent;

        const browser = [
            { pattern: /Edg|Edge/, name: 'Edge' },
            { pattern: /OPR|Opera|OPiOS/, name: 'Opera' },
            { pattern: /Firefox|FxiOS/, name: 'Firefox' },
            { pattern: /Chrome|CriOS/, name: 'Chrome' },
            { pattern: /Safari/, name: 'Safari' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        const os = [
            { pattern: /iPhone/, name: 'iPhone' },
            { pattern: /iPad|Macintosh(?=.*Mobile)/, name: 'iPad' },
            { pattern: /Android/, name: 'Android' },
            { pattern: /Mac/, name: 'Mac' },
            { pattern: /Windows/, name: 'Windows' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        return [browser, os].filter(Boolean).join(' auf ') || '';
    });

    const [showForm, setShowForm] = useState(false);
    const { register, isLoading, error, isSupported } = usePasskeyRegister({
        onSuccess: () => {
            setName('');
            setShowForm(false);
            onSuccess();
        },
    });

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            return;
        }

        await register(name);
    };

    const handleCancel = () => {
        setShowForm(false);
        setName('');
    };

    if (!isSupported) {
        return (
            <Body1 className={styles.muted}>
                Dieser Browser unterstützt keine Passkeys.
            </Body1>
        );
    }

    if (!showForm) {
        return (
            <div>
                <Button
                    icon={<Add20Regular />}
                    onClick={() => setShowForm(true)}
                >
                    Passkey hinzufügen
                </Button>
            </div>
        );
    }

    return (
        <Card>
            <form onSubmit={handleSubmit} className={styles.form}>
                <Field
                    label="Name des Passkeys"
                    hint="Der Name hilft dir, den Passkey später wiederzuerkennen."
                    validationMessage={error ?? undefined}
                >
                    <Input
                        id="passkey-name"
                        type="text"
                        value={name}
                        onChange={(_, data) => setName(data.value)}
                        placeholder="z. B. MacBook Pro, iPhone"
                        autoFocus
                    />
                </Field>

                <div className={styles.actions}>
                    <Button
                        type="submit"
                        appearance="primary"
                        disabled={isLoading || !name.trim()}
                    >
                        {isLoading
                            ? 'Wird registriert …'
                            : 'Passkey registrieren'}
                    </Button>
                    <Button
                        type="button"
                        appearance="subtle"
                        onClick={handleCancel}
                    >
                        Abbrechen
                    </Button>
                </div>
            </form>
        </Card>
    );
}

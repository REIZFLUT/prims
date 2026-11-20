import { Form } from '@inertiajs/react';
import {
    Body1,
    Button,
    Caption1,
    Card,
    CardHeader,
    Skeleton,
    SkeletonItem,
    Subtitle2,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import {
    ArrowSync20Regular,
    Eye20Regular,
    EyeOff20Regular,
    LockClosed20Regular,
} from '@fluentui/react-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import AlertError from '@/components/alert-error';
import { regenerateRecoveryCodes } from '@/routes/two-factor';

type Props = {
    recoveryCodesList: string[];
    fetchRecoveryCodes: () => Promise<void>;
    errors: string[];
};

const useStyles = makeStyles({
    card: { width: '100%', boxSizing: 'border-box' },
    muted: { color: tokens.colorNeutralForeground3 },
    actions: {
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalM,
    },
    codes: {
        display: 'grid',
        gap: tokens.spacingVerticalXS,
        padding: tokens.spacingHorizontalL,
        borderRadius: tokens.borderRadiusMedium,
        backgroundColor: tokens.colorNeutralBackground3,
        fontFamily: tokens.fontFamilyMonospace,
        fontSize: tokens.fontSizeBase300,
    },
    section: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalM,
    },
});

export default function TwoFactorRecoveryCodes({
    recoveryCodesList,
    fetchRecoveryCodes,
    errors,
}: Props) {
    const styles = useStyles();
    const [codesAreVisible, setCodesAreVisible] = useState<boolean>(false);
    const codesSectionRef = useRef<HTMLDivElement | null>(null);
    const canRegenerateCodes = recoveryCodesList.length > 0 && codesAreVisible;

    const toggleCodesVisibility = useCallback(async () => {
        if (!codesAreVisible && !recoveryCodesList.length) {
            await fetchRecoveryCodes();
        }

        setCodesAreVisible(!codesAreVisible);

        if (!codesAreVisible) {
            setTimeout(() => {
                codesSectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                });
            });
        }
    }, [codesAreVisible, recoveryCodesList.length, fetchRecoveryCodes]);

    useEffect(() => {
        if (!recoveryCodesList.length) {
            void fetchRecoveryCodes();
        }
    }, [recoveryCodesList.length, fetchRecoveryCodes]);

    return (
        <Card className={styles.card}>
            <CardHeader
                image={<LockClosed20Regular />}
                header={<Subtitle2>Wiederherstellungscodes</Subtitle2>}
                description={
                    <Body1 className={styles.muted}>
                        Mit diesen Codes kommst du wieder in dein Konto, falls
                        das Gerät mit der Authenticator-App verloren geht.
                        Bewahre sie in einem Passwortmanager auf.
                    </Body1>
                }
            />

            <div className={styles.actions}>
                <Button
                    onClick={toggleCodesVisibility}
                    icon={
                        codesAreVisible ? <EyeOff20Regular /> : <Eye20Regular />
                    }
                    aria-expanded={codesAreVisible}
                    aria-controls="recovery-codes-section"
                >
                    {codesAreVisible ? 'Codes verbergen' : 'Codes anzeigen'}
                </Button>

                {canRegenerateCodes && (
                    <Form
                        {...regenerateRecoveryCodes.form()}
                        options={{ preserveScroll: true }}
                        onSuccess={fetchRecoveryCodes}
                    >
                        {({ processing }) => (
                            <Button
                                type="submit"
                                appearance="subtle"
                                icon={<ArrowSync20Regular />}
                                disabled={processing}
                                aria-describedby="regenerate-warning"
                            >
                                Neue Codes erzeugen
                            </Button>
                        )}
                    </Form>
                )}
            </div>

            {codesAreVisible && (
                <div id="recovery-codes-section" className={styles.section}>
                    {errors?.length ? (
                        <AlertError errors={errors} />
                    ) : (
                        <>
                            <div
                                ref={codesSectionRef}
                                className={styles.codes}
                                role="list"
                                aria-label="Wiederherstellungscodes"
                            >
                                {recoveryCodesList.length ? (
                                    recoveryCodesList.map((code, index) => (
                                        <div key={index} role="listitem">
                                            {code}
                                        </div>
                                    ))
                                ) : (
                                    <Skeleton aria-label="Codes werden geladen">
                                        {Array.from(
                                            { length: 8 },
                                            (_, index) => (
                                                <SkeletonItem
                                                    key={index}
                                                    size={16}
                                                />
                                            ),
                                        )}
                                    </Skeleton>
                                )}
                            </div>

                            <Caption1
                                id="regenerate-warning"
                                className={styles.muted}
                            >
                                Jeder Code funktioniert genau einmal und
                                verfällt danach. Brauchst du neue, klicke oben
                                auf „Neue Codes erzeugen“.
                            </Caption1>
                        </>
                    )}
                </div>
            )}
        </Card>
    );
}

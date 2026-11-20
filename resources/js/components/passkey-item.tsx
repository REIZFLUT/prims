import {
    Badge,
    Body1,
    Body1Strong,
    Button,
    Caption1,
    Tooltip,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import { Delete20Regular, Key20Regular } from '@fluentui/react-icons';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/fluent/confirm-dialog';
import type { Passkey } from '@/types/auth';

type Props = {
    passkey: Passkey;
    onDelete: (id: number, onError: () => void) => void;
};

const useStyles = makeStyles({
    row: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalL,
        padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
        ':not(:last-child)': {
            borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
        },
    },
    main: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalM,
    },
    icon: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '36px',
        height: '36px',
        borderRadius: tokens.borderRadiusMedium,
        backgroundColor: tokens.colorNeutralBackground3,
        color: tokens.colorNeutralForeground3,
    },
    title: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
    },
    muted: { color: tokens.colorNeutralForeground3 },
});

export default function PasskeyItem({ passkey, onDelete }: Props) {
    const styles = useStyles();
    const [confirming, setConfirming] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = () => {
        setIsDeleting(true);
        onDelete(passkey.id, () => setIsDeleting(false));
    };

    return (
        <div className={styles.row}>
            <div className={styles.main}>
                <span className={styles.icon}>
                    <Key20Regular />
                </span>
                <div>
                    <div className={styles.title}>
                        <Body1Strong>{passkey.name}</Body1Strong>
                        {passkey.authenticator && (
                            <Badge appearance="outline" color="informative">
                                {passkey.authenticator}
                            </Badge>
                        )}
                    </div>
                    <Caption1 className={styles.muted}>
                        Hinzugefügt {passkey.created_at_diff}
                        {passkey.last_used_at_diff &&
                            ` · Zuletzt benutzt ${passkey.last_used_at_diff}`}
                    </Caption1>
                </div>
            </div>

            <Tooltip content="Passkey entfernen" relationship="label">
                <Button
                    appearance="subtle"
                    icon={<Delete20Regular />}
                    onClick={() => setConfirming(true)}
                />
            </Tooltip>

            <ConfirmDialog
                open={confirming}
                title="Passkey entfernen"
                confirmLabel={
                    isDeleting ? 'Wird entfernt …' : 'Passkey entfernen'
                }
                processing={isDeleting}
                onConfirm={handleDelete}
                onClose={() => setConfirming(false)}
            >
                <Body1>
                    Passkey „{passkey.name}“ wirklich entfernen? Danach kannst
                    du dich damit nicht mehr anmelden.
                </Body1>
            </ConfirmDialog>
        </div>
    );
}

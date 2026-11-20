import {
    Button,
    makeStyles,
    mergeClasses,
    tokens,
} from '@fluentui/react-components';
import type { ButtonProps } from '@fluentui/react-components';

const useStyles = makeStyles({
    danger: {
        backgroundColor: tokens.colorStatusDangerBackground3,
        color: tokens.colorNeutralForegroundOnBrand,
        ':hover': {
            backgroundColor: tokens.colorStatusDangerForeground1,
            color: tokens.colorNeutralForegroundOnBrand,
        },
        ':hover:active': {
            backgroundColor: tokens.colorStatusDangerForeground2,
            color: tokens.colorNeutralForegroundOnBrand,
        },
    },
});

/** Primärer Button für endgültige Aktionen (Löschen). Fluent kennt keine eigene Variante dafür. */
export function DangerButton({ className, ...props }: ButtonProps) {
    const styles = useStyles();

    return (
        <Button
            appearance="primary"
            className={mergeClasses(styles.danger, className)}
            {...props}
        />
    );
}

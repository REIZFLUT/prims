import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { OTPInput, OTPInputContext, REGEXP_ONLY_DIGITS } from 'input-otp';
import { useContext } from 'react';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';

const useStyles = makeStyles({
    container: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    disabled: { opacity: 0.5 },
    slot: {
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '40px',
        height: '44px',
        fontSize: tokens.fontSizeBase500,
        fontFamily: tokens.fontFamilyMonospace,
        color: tokens.colorNeutralForeground1,
        backgroundColor: tokens.colorNeutralBackground1,
        borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
        borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
        borderRight: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
        ':first-child': {
            borderLeft: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
            borderTopLeftRadius: tokens.borderRadiusMedium,
            borderBottomLeftRadius: tokens.borderRadiusMedium,
        },
        ':last-child': {
            borderTopRightRadius: tokens.borderRadiusMedium,
            borderBottomRightRadius: tokens.borderRadiusMedium,
        },
    },
    active: {
        zIndex: 1,
        outline: `${tokens.strokeWidthThick} solid ${tokens.colorBrandStroke1}`,
    },
    invalid: { borderBottomColor: tokens.colorPaletteRedBorder2 },
    caret: {
        position: 'absolute',
        width: '1px',
        height: '20px',
        backgroundColor: tokens.colorNeutralForeground1,
        animationName: {
            '0%, 70%, 100%': { opacity: 1 },
            '20%, 50%': { opacity: 0 },
        },
        animationDuration: '1s',
        animationIterationCount: 'infinite',
    },
});

function Slot({ index, invalid }: { index: number; invalid: boolean }) {
    const styles = useStyles();
    const { char, hasFakeCaret, isActive } =
        useContext(OTPInputContext).slots[index];

    return (
        <div
            className={mergeClasses(
                styles.slot,
                isActive && styles.active,
                invalid && styles.invalid,
            )}
        >
            {char}
            {hasFakeCaret && <span className={styles.caret} />}
        </div>
    );
}

/** Eingabe für den sechsstelligen Code der Authenticator-App. */
export function OtpInput({
    value,
    onChange,
    name,
    disabled = false,
    autoFocus = false,
    invalid = false,
}: {
    value: string;
    onChange: (value: string) => void;
    name?: string;
    disabled?: boolean;
    autoFocus?: boolean;
    invalid?: boolean;
}) {
    const styles = useStyles();

    return (
        <OTPInput
            name={name}
            maxLength={OTP_MAX_LENGTH}
            value={value}
            onChange={onChange}
            disabled={disabled}
            pattern={REGEXP_ONLY_DIGITS}
            autoFocus={autoFocus}
            aria-label="Bestätigungscode"
            containerClassName={mergeClasses(
                styles.container,
                disabled && styles.disabled,
            )}
        >
            {Array.from({ length: OTP_MAX_LENGTH }, (_, index) => (
                <Slot key={index} index={index} invalid={invalid} />
            ))}
        </OTPInput>
    );
}

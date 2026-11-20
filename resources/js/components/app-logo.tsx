import { usePage } from '@inertiajs/react';
import { Subtitle2, makeStyles, tokens } from '@fluentui/react-components';
import AppLogoIcon from '@/components/app-logo-icon';

const useStyles = makeStyles({
    root: {
        display: 'flex',
        alignItems: 'center',
        gap: tokens.spacingHorizontalS,
        color: tokens.colorNeutralForeground1,
    },
    mark: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '32px',
        height: '32px',
        borderRadius: tokens.borderRadiusMedium,
        backgroundColor: tokens.colorBrandBackground,
        color: tokens.colorNeutralForegroundOnBrand,
        flexShrink: 0,
    },
    icon: { width: '20px', height: '20px', fill: 'currentColor' },
});

export default function AppLogo() {
    const { name } = usePage().props;
    const styles = useStyles();

    return (
        <span className={styles.root}>
            <span className={styles.mark}>
                <AppLogoIcon className={styles.icon} />
            </span>
            <Subtitle2>{name}</Subtitle2>
        </span>
    );
}

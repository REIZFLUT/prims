import { Link } from '@inertiajs/react';
import {
    Body1,
    Card,
    Title3,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const useStyles = makeStyles({
    page: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: tokens.spacingHorizontalL,
        backgroundColor: tokens.colorNeutralBackground2,
        boxSizing: 'border-box',
    },
    card: {
        width: '100%',
        maxWidth: '400px',
        padding: tokens.spacingHorizontalXXL,
        gap: tokens.spacingVerticalXL,
    },
    head: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: tokens.spacingVerticalS,
        textAlign: 'center',
    },
    logo: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '44px',
        height: '44px',
        borderRadius: tokens.borderRadiusLarge,
        backgroundColor: tokens.colorBrandBackground,
        color: tokens.colorNeutralForegroundOnBrand,
        marginBottom: tokens.spacingVerticalS,
    },
    icon: { width: '26px', height: '26px', fill: 'currentColor' },
    description: { color: tokens.colorNeutralForeground3 },
});

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const styles = useStyles();

    return (
        <div className={styles.page}>
            <Card className={styles.card}>
                <div className={styles.head}>
                    <Link
                        href={home()}
                        className={styles.logo}
                        aria-label="PRIMS"
                    >
                        <AppLogoIcon className={styles.icon} />
                    </Link>
                    <Title3 as="h1">{title}</Title3>
                    {description && (
                        <Body1 align="center" className={styles.description}>
                            {description}
                        </Body1>
                    )}
                </div>
                {children}
            </Card>
        </div>
    );
}

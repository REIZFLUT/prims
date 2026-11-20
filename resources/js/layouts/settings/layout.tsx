import { router } from '@inertiajs/react';
import { Tab, TabList, makeStyles, tokens } from '@fluentui/react-components';
import type { PropsWithChildren } from 'react';
import { Page, PageHeader } from '@/components/fluent/page';
import { Surface } from '@/components/fluent/surface';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useIsMobile } from '@/hooks/use-mobile';
import { toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';

const tabs = [
    { title: 'Profil', href: toUrl(edit()) },
    { title: 'Sicherheit', href: toUrl(editSecurity()) },
    { title: 'Darstellung', href: toUrl(editAppearance()) },
];

const useStyles = makeStyles({
    body: {
        display: 'flex',
        gap: tokens.spacingHorizontalXXXL,
        '@media (max-width: 767px)': {
            flexDirection: 'column',
            gap: tokens.spacingVerticalL,
        },
    },
    nav: { flexShrink: 0, minWidth: '180px' },
    surface: { flexGrow: 1, maxWidth: '760px' },
    content: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXXL,
        minWidth: 0,
    },
});

export default function SettingsLayout({ children }: PropsWithChildren) {
    const styles = useStyles();
    const isMobile = useIsMobile();
    const { isCurrentOrParentUrl } = useCurrentUrl();

    const selected = tabs.find((tab) => isCurrentOrParentUrl(tab.href))?.href;

    return (
        <Page>
            <PageHeader
                title="Einstellungen"
                description="Profil und Konto verwalten"
            />

            <div className={styles.body}>
                <TabList
                    vertical={!isMobile}
                    selectedValue={selected}
                    onTabSelect={(_, data) => router.visit(String(data.value))}
                    className={styles.nav}
                    aria-label="Einstellungen"
                >
                    {tabs.map((tab) => (
                        <Tab key={tab.href} value={tab.href}>
                            {tab.title}
                        </Tab>
                    ))}
                </TabList>

                <Surface padded className={styles.surface}>
                    <section className={styles.content}>{children}</section>
                </Surface>
            </div>
        </Page>
    );
}

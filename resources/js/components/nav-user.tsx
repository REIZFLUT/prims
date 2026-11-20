import { router, usePage } from '@inertiajs/react';
import {
    Avatar,
    Button,
    Menu,
    MenuDivider,
    MenuGroup,
    MenuGroupHeader,
    MenuItem,
    MenuList,
    MenuPopover,
    MenuTrigger,
    makeStyles,
    tokens,
} from '@fluentui/react-components';
import { Settings20Regular, SignOut20Regular } from '@fluentui/react-icons';
import { UserInfo } from '@/components/user-info';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';

const useStyles = makeStyles({
    header: {
        padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalS}`,
    },
});

/** Benutzermenü rechts in der Kopfzeile: Einstellungen und Abmelden. */
export function NavUser() {
    const { auth } = usePage().props;
    const styles = useStyles();

    if (!auth.user) {
        return null;
    }

    const handleLogout = () => {
        router.flushAll();
        router.post(logout.url());
    };

    return (
        <Menu positioning="below-end">
            <MenuTrigger disableButtonEnhancement>
                <Button
                    appearance="transparent"
                    shape="circular"
                    aria-label={`Benutzermenü von ${auth.user.name}`}
                    data-test="sidebar-menu-button"
                    icon={
                        <Avatar
                            name={auth.user.name}
                            image={
                                auth.user.avatar
                                    ? { src: auth.user.avatar }
                                    : undefined
                            }
                            color="colorful"
                            size={32}
                        />
                    }
                />
            </MenuTrigger>
            <MenuPopover>
                <MenuList>
                    <MenuGroup>
                        <MenuGroupHeader className={styles.header}>
                            <UserInfo user={auth.user} showEmail />
                        </MenuGroupHeader>
                    </MenuGroup>
                    <MenuDivider />
                    <MenuItem
                        icon={<Settings20Regular />}
                        onClick={() => router.visit(edit.url())}
                    >
                        Einstellungen
                    </MenuItem>
                    <MenuDivider />
                    <MenuItem
                        icon={<SignOut20Regular />}
                        onClick={handleLogout}
                        data-test="logout-button"
                    >
                        Abmelden
                    </MenuItem>
                </MenuList>
            </MenuPopover>
        </Menu>
    );
}

import { Persona } from '@fluentui/react-components';
import type { User } from '@/types';

export function UserInfo({
    user,
    showEmail = false,
}: {
    user: User;
    showEmail?: boolean;
}) {
    return (
        <Persona
            name={user.name}
            secondaryText={showEmail ? user.email : undefined}
            avatar={{
                image: user.avatar ? { src: user.avatar } : undefined,
                color: 'colorful',
            }}
            size="medium"
        />
    );
}

import { Button, Input } from '@fluentui/react-components';
import type { InputProps } from '@fluentui/react-components';
import { Eye20Regular, EyeOff20Regular } from '@fluentui/react-icons';
import { useState } from 'react';
import type { Ref } from 'react';

/** Passwortfeld mit Augen-Button zum Anzeigen. */
export default function PasswordInput({
    ref,
    ...props
}: Omit<InputProps, 'type'> & { ref?: Ref<HTMLInputElement> }) {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <Input
            {...props}
            ref={ref}
            type={showPassword ? 'text' : 'password'}
            contentAfter={
                <Button
                    appearance="transparent"
                    size="small"
                    icon={showPassword ? <EyeOff20Regular /> : <Eye20Regular />}
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={
                        showPassword
                            ? 'Passwort verbergen'
                            : 'Passwort anzeigen'
                    }
                    tabIndex={-1}
                />
            }
        />
    );
}

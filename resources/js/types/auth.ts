export type RoleSummary = {
    id: number;
    name: string;
    full_access: boolean;
};

export type User = {
    id: number;
    name: string;
    email: string;
    role_id: number | null;
    is_active: boolean;
    role?: RoleSummary | null;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
    /** Rechte "<bereich>.<ability>" aus der Rolle, siehe config/permissions.php. */
    permissions: string[];
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};

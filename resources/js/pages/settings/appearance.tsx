import { Head } from '@inertiajs/react';
import { Stack } from '@/components/fluent/stack';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';
import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    return (
        <>
            <Head title="Darstellung" />

            <Stack gap="l">
                <Heading
                    variant="small"
                    title="Darstellung"
                    description="Hell, dunkel oder wie das System"
                />
                <AppearanceTabs />
            </Stack>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Darstellung',
            href: editAppearance(),
        },
    ],
};

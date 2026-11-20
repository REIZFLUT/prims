import { Tab, TabList } from '@fluentui/react-components';
import {
    Desktop20Regular,
    WeatherMoon20Regular,
    WeatherSunny20Regular,
} from '@fluentui/react-icons';
import type { FluentIcon } from '@fluentui/react-icons';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';

const options: { value: Appearance; icon: FluentIcon; label: string }[] = [
    { value: 'light', icon: WeatherSunny20Regular, label: 'Hell' },
    { value: 'dark', icon: WeatherMoon20Regular, label: 'Dunkel' },
    { value: 'system', icon: Desktop20Regular, label: 'System' },
];

export default function AppearanceTabs() {
    const { appearance, updateAppearance } = useAppearance();

    return (
        <TabList
            appearance="subtle"
            selectedValue={appearance}
            onTabSelect={(_, data) =>
                updateAppearance(data.value as Appearance)
            }
            aria-label="Darstellung"
        >
            {options.map(({ value, icon: Icon, label }) => (
                <Tab key={value} value={value} icon={<Icon />}>
                    {label}
                </Tab>
            ))}
        </TabList>
    );
}

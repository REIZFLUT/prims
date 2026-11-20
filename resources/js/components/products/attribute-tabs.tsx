import {
    Badge,
    Button,
    Caption1,
    Label,
    Tab,
    TabList,
    makeStyles,
    mergeClasses,
    tokens,
} from '@fluentui/react-components';
import {
    ArrowReset20Regular,
    Edit16Regular,
    Link16Regular,
} from '@fluentui/react-icons';
import { useId } from 'react';
import InputError from '@/components/input-error';
import AttributeField, {
    type AttributeValue,
    type FieldAttribute,
} from './attribute-field';

const useStyles = makeStyles({
    tabs: {
        borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
    grid: {
        display: 'grid',
        gap: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalXL}`,
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        '@media (max-width: 767px)': {
            gridTemplateColumns: 'minmax(0, 1fr)',
        },
    },
    wide: { gridColumn: '1 / -1' },
    row: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXS,
        minWidth: 0,
    },
    head: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: tokens.spacingHorizontalS,
        minHeight: '24px',
    },
    unit: {
        marginLeft: tokens.spacingHorizontalXS,
        color: tokens.colorNeutralForeground3,
        fontWeight: tokens.fontWeightRegular,
    },
    muted: { color: tokens.colorNeutralForeground3 },
    override: { alignSelf: 'flex-start' },
    empty: {
        padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalL}`,
        border: `${tokens.strokeWidthThin} dashed ${tokens.colorNeutralStroke1}`,
        borderRadius: tokens.borderRadiusLarge,
        color: tokens.colorNeutralForeground3,
        textAlign: 'center',
    },
});

/** Eine dem Basistyp zugeordnete Attributgruppe (= ein Reiter). */
export type AttributeGroup = {
    id: number;
    key: string;
    label: string;
    sort_order: number;
};

/**
 * Ein Attribut des Basistyps, so wie `products.show` es liefert. `options` ist
 * unbehandeltes JSON: bei `select`/`multiselect` eine Liste, bei `table` ein
 * Objekt mit `columns` — gelesen wird es über die Helfer in
 * `attribute-field.tsx`.
 */
export type ProductAttribute = {
    id: number;
    group_id: number | null;
    key: string;
    label: string;
    description: string | null;
    type: string;
    options: unknown;
    unit: string | null;
    applies_to: string;
    sort_order: number;
};

/** Ein Reiter des Attributrasters. */
export type AttributeTab = {
    key: string;
    label: string;
    attributes: ProductAttribute[];
};

const GENERAL_TAB_KEY = 'general';
const GENERAL_TAB_LABEL = 'Allgemein';

const bySortOrder = <T extends { sort_order: number; label: string }>(
    a: T,
    b: T,
): number =>
    a.sort_order - b.sort_order || a.label.localeCompare(b.label, 'de');

/**
 * Baut die Reiter des Rasters: ein Reiter je zugeordneter Gruppe (nach
 * `sort_order`), Attribute ohne Gruppe in „Allgemein". Leere Reiter fallen weg.
 *
 * Attribute, deren Gruppe nicht unter `attributeGroups` steht, kann es nach den
 * Regeln des Servers nicht geben (ein Attribut ist einem Typ nur zuordenbar,
 * wenn seine Gruppe es auch ist); sie würden hier nicht erscheinen.
 */
export function buildAttributeTabs(
    attributeGroups: AttributeGroup[],
    attributes: ProductAttribute[],
): AttributeTab[] {
    const sorted = [...attributes].sort(bySortOrder);

    const tabs = [...attributeGroups]
        .sort(bySortOrder)
        .map((group) => ({
            key: `group-${group.id}`,
            label: group.label,
            attributes: sorted.filter(
                (attribute) => attribute.group_id === group.id,
            ),
        }))
        .filter((tab) => tab.attributes.length > 0);

    const ungrouped = sorted.filter((attribute) => attribute.group_id === null);

    if (ungrouped.length > 0) {
        tabs.push({
            key: GENERAL_TAB_KEY,
            label: GENERAL_TAB_LABEL,
            attributes: ungrouped,
        });
    }

    return tabs;
}

/** Reiterleiste des Rasters. */
export function AttributeTabBar({
    tabs,
    activeTab,
    onChange,
}: {
    tabs: AttributeTab[];
    activeTab: string | null;
    onChange: (key: string) => void;
}) {
    const styles = useStyles();

    if (tabs.length === 0) {
        return null;
    }

    return (
        <TabList
            className={styles.tabs}
            selectedValue={activeTab ?? undefined}
            onTabSelect={(_, data) => onChange(String(data.value))}
        >
            {tabs.map((tab) => (
                <Tab
                    key={tab.key}
                    value={tab.key}
                    data-test={`attribute-tab-${tab.key}`}
                >
                    {tab.label}
                </Tab>
            ))}
        </TabList>
    );
}

type AttributeFieldRowProps = {
    attribute: ProductAttribute;
    value: AttributeValue;
    onChange: (value: AttributeValue) => void;
    canWrite: boolean;
    /**
     * Nur im Variantenraster gesetzt: `true` heißt „kein eigener Wert, der
     * Produktwert gilt" — dann steht das Abzeichen „Geerbt" am Feld.
     */
    inherited?: boolean;
    onActivateOverride?: () => void;
    onReset?: () => void;
    error?: string;
    cellErrors?: Record<string, string>;
};

/**
 * Eine Feldzeile des Rasters: Beschriftung, Vererbungs-Abzeichen bzw.
 * „Überschreiben"/„Zurücksetzen", das eigentliche Eingabefeld und der Hinweis
 * des Attributs.
 */
export function AttributeFieldRow({
    attribute,
    value,
    onChange,
    canWrite,
    inherited,
    onActivateOverride,
    onReset,
    error,
    cellErrors,
}: AttributeFieldRowProps) {
    const styles = useStyles();
    const id = useId();
    const showInheritance = inherited !== undefined;
    const disabled = !canWrite || inherited === true;
    const field: FieldAttribute = attribute;

    return (
        <div
            data-test={`attribute-row-${attribute.key}`}
            className={mergeClasses(
                styles.row,
                attribute.type === 'table' && styles.wide,
            )}
        >
            <div className={styles.head}>
                <Label htmlFor={id} weight="semibold">
                    {attribute.label}
                    {attribute.unit && (
                        <span className={styles.unit}>({attribute.unit})</span>
                    )}
                </Label>

                {showInheritance &&
                    (inherited ? (
                        <Badge
                            appearance="tint"
                            color="informative"
                            icon={<Link16Regular />}
                            data-test="inherited-badge"
                        >
                            Geerbt
                        </Badge>
                    ) : (
                        canWrite && (
                            <Button
                                type="button"
                                appearance="subtle"
                                size="small"
                                icon={<ArrowReset20Regular />}
                                onClick={onReset}
                                data-test={`reset-${attribute.key}`}
                            >
                                Zurücksetzen
                            </Button>
                        )
                    ))}
            </div>

            <AttributeField
                id={id}
                attribute={field}
                value={value}
                onChange={onChange}
                disabled={disabled}
                invalid={error !== undefined}
                cellErrors={cellErrors}
            />

            {attribute.description && (
                <Caption1 className={styles.muted}>
                    {attribute.description}
                </Caption1>
            )}

            <InputError message={error} />

            {showInheritance && inherited && canWrite && (
                <Button
                    type="button"
                    appearance="transparent"
                    size="small"
                    className={styles.override}
                    icon={<Edit16Regular />}
                    onClick={onActivateOverride}
                    data-test={`override-${attribute.key}`}
                >
                    Überschreiben
                </Button>
            )}
        </div>
    );
}

type AttributeGridProps = {
    tabs: AttributeTab[];
    activeTab: string | null;
    values: Record<number, AttributeValue>;
    onChange: (attributeId: number, value: AttributeValue) => void;
    canWrite: boolean;
    /** Gesetzt im Variantenraster: Attribute mit eigenem Wert. */
    overrideActive?: Set<number>;
    onActivateOverride?: (attributeId: number) => void;
    onReset?: (attributeId: number) => void;
    errors?: Record<number, string>;
    cellErrors?: Record<number, Record<string, string>>;
    emptyLabel?: string;
};

/**
 * Das Raster des aktiven Reiters: zweispaltig, Tabellenfelder über die volle
 * Breite. Die Vererbung gilt nur für Produktattribute einer Variante — für
 * reine Variantenattribute gibt es nichts zu erben.
 */
export function AttributeGrid({
    tabs,
    activeTab,
    values,
    onChange,
    canWrite,
    overrideActive,
    onActivateOverride,
    onReset,
    errors = {},
    cellErrors = {},
    emptyLabel = 'Keine Attribute in diesem Reiter.',
}: AttributeGridProps) {
    const styles = useStyles();
    const tab = tabs.find((item) => item.key === activeTab);

    if (!tab) {
        return <div className={styles.empty}>{emptyLabel}</div>;
    }

    return (
        <div className={styles.grid}>
            {tab.attributes.map((attribute) => (
                <AttributeFieldRow
                    key={attribute.id}
                    attribute={attribute}
                    value={values[attribute.id] ?? null}
                    onChange={(value) => onChange(attribute.id, value)}
                    canWrite={canWrite}
                    inherited={
                        overrideActive === undefined ||
                        attribute.applies_to !== 'product'
                            ? undefined
                            : !overrideActive.has(attribute.id)
                    }
                    onActivateOverride={() =>
                        onActivateOverride?.(attribute.id)
                    }
                    onReset={() => onReset?.(attribute.id)}
                    error={errors[attribute.id]}
                    cellErrors={cellErrors[attribute.id]}
                />
            ))}
        </div>
    );
}

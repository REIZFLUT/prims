import {
    Body1,
    Subtitle2,
    Title3,
    makeStyles,
    mergeClasses,
    tokens,
} from '@fluentui/react-components';

const useStyles = makeStyles({
    root: {
        display: 'flex',
        flexDirection: 'column',
        gap: tokens.spacingVerticalXXS,
        margin: 0,
    },
    large: { marginBottom: tokens.spacingVerticalXL },
    description: { color: tokens.colorNeutralForeground3 },
});

export default function Heading({
    title,
    description,
    variant = 'default',
}: {
    title: string;
    description?: string;
    variant?: 'default' | 'small';
}) {
    const styles = useStyles();

    return (
        <header
            className={mergeClasses(
                styles.root,
                variant !== 'small' && styles.large,
            )}
        >
            {variant === 'small' ? (
                <Subtitle2 as="h2">{title}</Subtitle2>
            ) : (
                <Title3 as="h2">{title}</Title3>
            )}
            {description && (
                <Body1 className={styles.description}>{description}</Body1>
            )}
        </header>
    );
}

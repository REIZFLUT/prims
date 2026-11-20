import {
    MessageBar,
    MessageBarBody,
    MessageBarTitle,
    makeStyles,
} from '@fluentui/react-components';

const useStyles = makeStyles({
    list: { margin: 0, paddingLeft: '1.25em' },
});

export default function AlertError({
    errors,
    title,
}: {
    errors: string[];
    title?: string;
}) {
    const styles = useStyles();

    return (
        <MessageBar intent="error" layout="multiline">
            <MessageBarBody>
                <MessageBarTitle>
                    {title || 'Etwas ist schiefgelaufen.'}
                </MessageBarTitle>
                <ul className={styles.list}>
                    {Array.from(new Set(errors)).map((error, index) => (
                        <li key={index}>{error}</li>
                    ))}
                </ul>
            </MessageBarBody>
        </MessageBar>
    );
}

import { Link } from '@inertiajs/react';
import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import type { ComponentProps } from 'react';

const useStyles = makeStyles({
    link: {
        color: tokens.colorBrandForegroundLink,
        textDecorationLine: 'none',
        ':hover': {
            color: tokens.colorBrandForegroundLinkHover,
            textDecorationLine: 'underline',
        },
    },
});

type Props = ComponentProps<typeof Link>;

/** Ein Link im Fluent-Stil, der über Inertia navigiert. */
export default function TextLink({ className, ...props }: Props) {
    const styles = useStyles();

    return <Link className={mergeClasses(styles.link, className)} {...props} />;
}

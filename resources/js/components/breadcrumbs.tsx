import {
    Breadcrumb,
    BreadcrumbButton,
    BreadcrumbDivider,
    BreadcrumbItem,
} from '@fluentui/react-components';
import { Fragment } from 'react';
import { inertiaClick } from '@/lib/navigation';
import { toUrl } from '@/lib/utils';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function Breadcrumbs({
    breadcrumbs,
}: {
    breadcrumbs: BreadcrumbItemType[];
}) {
    if (breadcrumbs.length === 0) {
        return null;
    }

    return (
        <Breadcrumb aria-label="Brotkrumen">
            {breadcrumbs.map((item, index) => {
                const isLast = index === breadcrumbs.length - 1;

                return (
                    <Fragment key={index}>
                        <BreadcrumbItem>
                            <BreadcrumbButton
                                href={isLast ? undefined : toUrl(item.href)}
                                onClick={
                                    isLast ? undefined : inertiaClick(item.href)
                                }
                                current={isLast}
                            >
                                {item.title}
                            </BreadcrumbButton>
                        </BreadcrumbItem>
                        {!isLast && <BreadcrumbDivider />}
                    </Fragment>
                );
            })}
        </Breadcrumb>
    );
}

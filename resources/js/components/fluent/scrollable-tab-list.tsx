import {
    Button,
    TabList,
    makeStyles,
    mergeClasses,
    tokens,
} from '@fluentui/react-components';
import type { SelectTabData, SelectTabEvent } from '@fluentui/react-components';
import {
    ChevronLeft20Regular,
    ChevronRight20Regular,
} from '@fluentui/react-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

const useStyles = makeStyles({
    root: {
        display: 'flex',
        alignItems: 'stretch',
        minWidth: 0,
        borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
    scroller: {
        flexGrow: 1,
        minWidth: 0,
        overflowX: 'auto',
        overflowY: 'hidden',
        scrollBehavior: 'smooth',
        // Kein sichtbarer Balken – geblättert wird über die Pfeile, das
        // Mausrad oder per Wischen.
        scrollbarWidth: 'none',
        '::-webkit-scrollbar': { display: 'none' },
    },
    // Weich ausblenden, wo es weitergeht.
    fadeEnd: {
        maskImage:
            'linear-gradient(to right, #000 calc(100% - 40px), transparent)',
    },
    fadeStart: {
        maskImage:
            'linear-gradient(to left, #000 calc(100% - 40px), transparent)',
    },
    fadeBoth: {
        maskImage:
            'linear-gradient(to right, transparent, #000 40px, #000 calc(100% - 40px), transparent)',
    },
    list: {
        flexWrap: 'nowrap',
        width: 'max-content',
        minWidth: '100%',
    },
    arrow: {
        flexShrink: 0,
        alignSelf: 'center',
        minWidth: '32px',
    },
    hidden: { visibility: 'hidden' },
});

/**
 * Reiterleiste, die bei zu vielen Reitern nicht umbricht, sondern horizontal
 * scrollt – mit Pfeilen links und rechts, sobald es etwas zu blättern gibt
 * (wie in den Microsoft-Web-Apps). Der gewählte Reiter wird ins Bild geholt.
 */
export function ScrollableTabList({
    selectedValue,
    onTabSelect,
    children,
    ariaLabel,
}: {
    selectedValue?: string;
    onTabSelect: (value: string) => void;
    children: ReactNode;
    ariaLabel?: string;
}) {
    const styles = useStyles();
    const scroller = useRef<HTMLDivElement>(null);
    const [canScrollStart, setCanScrollStart] = useState(false);
    const [canScrollEnd, setCanScrollEnd] = useState(false);

    const measure = useCallback(() => {
        const element = scroller.current;

        if (!element) {
            return;
        }

        setCanScrollStart(element.scrollLeft > 1);
        setCanScrollEnd(
            element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
        );
    }, []);

    useEffect(() => {
        const element = scroller.current;

        if (!element) {
            return;
        }

        measure();

        const observer = new ResizeObserver(measure);
        observer.observe(element);

        if (element.firstElementChild) {
            observer.observe(element.firstElementChild);
        }

        // Ein senkrechtes Mausrad blättert die Leiste waagerecht, solange es
        // etwas zu blättern gibt – ohne dass die Seite mitscrollt.
        const onWheel = (event: WheelEvent) => {
            const max = element.scrollWidth - element.clientWidth;

            if (max <= 1 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
                return;
            }

            const next = Math.min(
                max,
                Math.max(0, element.scrollLeft + event.deltaY),
            );

            if (next !== element.scrollLeft) {
                event.preventDefault();
                element.scrollLeft = next;
            }
        };

        element.addEventListener('scroll', measure, { passive: true });
        element.addEventListener('wheel', onWheel, { passive: false });

        return () => {
            observer.disconnect();
            element.removeEventListener('scroll', measure);
            element.removeEventListener('wheel', onWheel);
        };
    }, [measure]);

    // Den gewählten Reiter sichtbar halten, auch wenn er von außen wechselt.
    // Fluent markiert den Reiter (`aria-selected`) erst in einem zweiten
    // Render über seinen Context – deshalb einen Frame später messen.
    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            const element = scroller.current;
            const selected = element?.querySelector<HTMLElement>(
                '[role="tab"][aria-selected="true"]',
            );

            if (!element || !selected) {
                return;
            }

            // Position relativ zum scrollenden Container.
            const box = element.getBoundingClientRect();
            const tab = selected.getBoundingClientRect();
            const start = tab.left - box.left + element.scrollLeft;
            const end = start + tab.width;
            const margin = 24;

            if (start < element.scrollLeft) {
                element.scrollLeft = Math.max(0, start - margin);
            } else if (end > element.scrollLeft + element.clientWidth) {
                element.scrollLeft = end - element.clientWidth + margin;
            }
        });

        return () => cancelAnimationFrame(frame);
    }, [selectedValue]);

    const page = (direction: 1 | -1) => {
        const element = scroller.current;

        if (element) {
            element.scrollLeft += direction * element.clientWidth * 0.7;
        }
    };

    const overflowing = canScrollStart || canScrollEnd;

    return (
        <div className={styles.root}>
            {overflowing && (
                <Button
                    appearance="subtle"
                    size="small"
                    icon={<ChevronLeft20Regular />}
                    aria-label="Vorherige Reiter"
                    tabIndex={-1}
                    className={mergeClasses(
                        styles.arrow,
                        !canScrollStart && styles.hidden,
                    )}
                    onClick={() => page(-1)}
                />
            )}
            <div
                ref={scroller}
                className={mergeClasses(
                    styles.scroller,
                    canScrollStart && canScrollEnd
                        ? styles.fadeBoth
                        : canScrollEnd
                          ? styles.fadeEnd
                          : canScrollStart && styles.fadeStart,
                )}
            >
                <TabList
                    className={styles.list}
                    selectedValue={selectedValue}
                    onTabSelect={(_: SelectTabEvent, data: SelectTabData) =>
                        onTabSelect(String(data.value))
                    }
                    aria-label={ariaLabel}
                >
                    {children}
                </TabList>
            </div>
            {overflowing && (
                <Button
                    appearance="subtle"
                    size="small"
                    icon={<ChevronRight20Regular />}
                    aria-label="Weitere Reiter"
                    tabIndex={-1}
                    className={mergeClasses(
                        styles.arrow,
                        !canScrollEnd && styles.hidden,
                    )}
                    onClick={() => page(1)}
                />
            )}
        </div>
    );
}

import { useId } from 'react';
import type { SVGAttributes } from 'react';

/**
 * Das PRIMS-Zeichen: Ein Strahl fällt in ein Prisma und tritt als geordnete
 * Zeilen wieder aus – aus losen Angaben wird strukturierte
 * Produktinformation. Einfarbig in `currentColor`; die Facette ist aus der
 * Fläche ausgeschnitten, damit das Zeichen auf jedem Grund funktioniert.
 */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    const maskId = `prims-facet-${useId().replace(/:/g, '')}`;

    return (
        <svg
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            {...props}
        >
            <defs>
                <mask
                    id={maskId}
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="48"
                    height="48"
                >
                    <rect width="48" height="48" fill="#fff" />
                    <path
                        d="M19.9 16 L23.6 39"
                        stroke="#000"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                    />
                </mask>
            </defs>
            <path
                d="M19 11 L33 37 H5 Z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                mask={`url(#${maskId})`}
            />
            <g stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
                <path d="M1.75 27 L11 24.5" />
                <path d="M27 19 H46" />
                <path d="M30.5 26 H46" />
                <path d="M34 33 H46" />
            </g>
        </svg>
    );
}

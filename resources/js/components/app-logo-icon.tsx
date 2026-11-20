import { useId } from 'react';
import type { SVGAttributes } from 'react';

/**
 * Das PRIMS-Zeichen: ein Paket (das Produkt) mit zwei Zeilen auf der
 * Vorderseite (seine Information). Einfarbig in `currentColor`; Kanten und
 * Zeilen sind aus der Fläche ausgeschnitten, damit das Zeichen auf jedem Grund
 * und auch bei 16 px funktioniert.
 */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    const maskId = `prims-box-${useId().replace(/:/g, '')}`;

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
                    <g
                        fill="none"
                        stroke="#000"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M5 14 L24 24 L43 14 M24 24 V46" />
                        <path d="M29.5 30.5 L37.5 26.3 M29.5 36 L34.5 33.4" />
                    </g>
                </mask>
            </defs>
            <path
                d="M24 4 L43 14 V35 L24 45 L5 35 V14 Z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
                mask={`url(#${maskId})`}
            />
        </svg>
    );
}

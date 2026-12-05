import { useRef, useState, type ReactNode } from "react";
import { Tooltip } from "./Tooltip";
import type { TruncatedTooltipProps } from "./Tooltip.type";

const CLIPPING = ".truncate, .text-ellipsis, [class*='line-clamp-']";

const overflows = (el: Element) =>
    el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight;

/**
 * Vrai si l'élément, ou l'un de ses descendants qui coupe son texte
 * (`truncate`, `text-ellipsis`, `line-clamp-*`), déborde de sa boîte.
 */
function isTruncated(el: HTMLElement | null): boolean {
    if (!el) return false;
    return overflows(el) || [...el.querySelectorAll(CLIPPING)].some(overflows);
}

/**
 * Affiche le texte entier d'un élément tronqué, seulement s'il est réellement
 * coupé : la mesure se fait à l'entrée du pointeur ou au focus, sans observer
 * la mise en page. Remplace l'attribut `title`, invisible au clavier et au
 * toucher. Le texte coupé reste lu en entier par un lecteur d'écran.
 *
 * L'enfant est l'élément tronqué, ou un lien / bouton qui le contient : dans ce
 * cas la bulle s'ouvre aussi au focus clavier.
 */
export default function TruncatedTooltip({
    content,
    force = false,
    children,
    ...props
}: TruncatedTooltipProps) {
    const ref = useRef<HTMLElement>(null);
    // Texte de l'élément, lu au moment où la bulle peut s'ouvrir.
    const [text, setText] = useState<ReactNode>(null);

    const canOpen = () => {
        const open = force || isTruncated(ref.current);
        if (open && content === undefined) {
            setText(ref.current?.textContent ?? null);
        }
        return open;
    };

    return (
        <Tooltip
            ref={ref}
            // Un contenu non vide garde la bulle armée ; la garde décide.
            content={content ?? (text || " ")}
            canOpen={canOpen}
            {...props}
        >
            {children}
        </Tooltip>
    );
}

import { cn } from "@/lib/utils";
import { GlassAvatarProps } from "@/types/types";

/**
 * Avatar cerclé d'un anneau de verre qui prend la couleur de la photo.
 * Taille donnée par l'appelant (largeur = hauteur) : l'anneau, le flou et les
 * ombres internes s'y proportionnent (unités de conteneur, cf. ornaments.css).
 */
export default function GlassAvatar({
    face,
    children,
    className,
    style,
    spin = "always",
}: GlassAvatarProps) {
    return (
        <span
            style={style}
            className={cn(
                "glass-avatar relative isolate block shrink-0 overflow-hidden rounded-full",
                spin === "hover" && "glass-avatar--hover-spin",
                className,
            )}
        >
            {face}
            <span className="glass-avatar__lens" aria-hidden="true">
                {face}
            </span>
            <span className="glass-avatar__sheen" aria-hidden="true" />
            <span className="glass-avatar__edge" aria-hidden="true" />
            {children}
        </span>
    );
}

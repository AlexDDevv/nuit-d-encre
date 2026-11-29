import { cn } from "@/lib/utils";
import { GlassAvatarProps } from "@/types/types";

// - Avatar cerclé d'un anneau de verre qui prend la couleur de la photo -
export default function GlassAvatar({
    face,
    children,
    className,
}: GlassAvatarProps) {
    return (
        <div
            className={cn(
                "glass-avatar relative isolate overflow-hidden rounded-full",
                className,
            )}
        >
            {face}
            <div className="glass-avatar__lens" aria-hidden="true">
                {face}
            </div>
            <span className="glass-avatar__sheen" aria-hidden="true" />
            <span className="glass-avatar__edge" aria-hidden="true" />
            {children}
        </div>
    );
}

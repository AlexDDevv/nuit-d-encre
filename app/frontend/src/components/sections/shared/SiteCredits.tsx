import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { SOCIAL_LINKS } from "@/data/socials";
import Button from "@/components/UI/Button";
import { cn } from "@/lib/utils";

/** Réseaux sociaux de Nuit d'Encre (pied de sidebar, panneau « Plus »). */
export function SocialLinks({ className }: { className?: string }) {
    return (
        <ul
            className={cn("flex items-center gap-2", className)}
            aria-label="Réseaux sociaux"
        >
            {SOCIAL_LINKS.map(({ icon: Icon, url, label }) => (
                <li key={label}>
                    <Tooltip content={label}>
                        <Button
                            variant="social"
                            size="icon"
                            to={url}
                            ariaLabel={`Profil ${label}`}
                        >
                            <Icon aria-hidden="true" />
                        </Button>
                    </Tooltip>
                </li>
            ))}
        </ul>
    );
}

export function Copyright() {
    return (
        <small className="text-muted-foreground text-xs">
            &copy; 2026 - Alexis Delporte
        </small>
    );
}

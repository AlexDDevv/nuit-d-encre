import { cva } from "class-variance-authority";

/**
 * Repli d'un avatar sans photo : initiales en Garamond sur un fond qui s'efface
 * vers le fond de page (posé ici, il ne dépend pas du conteneur).
 * - `gold` : soi-même et les lecteurs suivis ;
 * - `deep` : les autres lecteurs (découverte, classement) ;
 * - `tinted` : une teinte par lecteur (`--avatar-hue`, posée par ReaderAvatar),
 *   pour distinguer les comptes d'une liste admin.
 */
export const readerAvatarFaceVariants = cva(
    "bg-background font-quote grid h-full w-full place-items-center font-medium leading-none",
    {
        variants: {
            tone: {
                gold: "bg-linear-to-b from-primary/20 text-primary to-transparent",
                deep: "bg-linear-to-b from-secondary/45 text-secondary-foreground to-transparent",
                tinted: "text-foreground/95 bg-[linear-gradient(150deg,hsl(var(--avatar-hue)_24%_30%),hsl(var(--avatar-hue)_26%_17%))]",
            },
        },
        defaultVariants: { tone: "deep" },
    },
);

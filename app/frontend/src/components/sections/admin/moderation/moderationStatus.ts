import { ModerationQueueItem } from "@/types/types";

/** État d'une ligne de la file, en toutes lettres. */
export function moderationStatusLabel(
    item: Pick<ModerationQueueItem, "status" | "moderatedAt">,
): string {
    switch (item.status) {
        case "OPEN":
            return "À traiter";
        case "HIDDEN":
            return item.moderatedAt ? "Masqué" : "Masquage levé";
        case "DISMISSED":
            return "Classé sans suite";
        case "RESOLVED":
            return "Fiche corrigée";
    }
}

/** Pourquoi un modérateur ne juge pas cette ligne. */
export function notYours(item: ModerationQueueItem): string {
    return item.owner?.role === "admin"
        ? "Ce contenu appartient à l'admin : un modérateur ne le juge pas."
        : "C'est votre propre contenu : un autre membre de l'équipe le jugera.";
}

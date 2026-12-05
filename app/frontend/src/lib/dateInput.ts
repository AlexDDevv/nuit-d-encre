/**
 * Masque de saisie JJ/MM/AAAA : ne garde que les chiffres (huit au plus) et
 * pose les barres. Une barre n'apparaît qu'avec le chiffre qui la suit, sinon
 * la touche d'effacement la recréerait aussitôt.
 */
export function maskFrenchDate(raw: string): string {
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
        .filter(Boolean)
        .join("/");
}

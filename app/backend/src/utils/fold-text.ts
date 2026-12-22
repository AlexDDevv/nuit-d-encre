/** Texte comparable : sans accents, casse ni espaces multiples. */
export function foldText(value: string | undefined): string {
    return (value ?? "")
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
}

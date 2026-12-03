/**
 * Initiales d'un lecteur pour le repli de son avatar : l'initiale des deux
 * premiers mots (espace, point, tiret ou soulignement), sinon les deux
 * premières majuscules d'un mot unique (« JeanDupont »), sinon ses deux
 * premières lettres.
 */
export function monogram(userName: string): string {
    const words = userName.split(/[\s._-]+/).filter(Boolean);
    if (words.length >= 2) {
        return (words[0][0] + words[1][0]).toLocaleUpperCase("fr");
    }
    const capitals = userName.match(/\p{Lu}/gu) ?? [];
    if (capitals.length >= 2) return capitals[0] + capitals[1];
    return (words[0] ?? "").slice(0, 2).toLocaleUpperCase("fr");
}

/** Teinte (0 à 359) dérivée du nom : un lecteur garde toujours la même. */
export function hueFor(userName: string): number {
    let hash = 0;
    for (const char of userName) {
        hash = (hash * 31 + char.codePointAt(0)!) % 360;
    }
    return hash;
}

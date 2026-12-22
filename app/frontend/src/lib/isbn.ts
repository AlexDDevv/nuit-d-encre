/**
 * Vrai si la valeur est un ISBN-13 dont la clé de contrôle est juste : 13
 * chiffres, somme pondérée 1-3-1-3… (clé comprise) multiple de 10. Sert à
 * confirmer une saisie, pas à la refuser : le backend n'exige que 13 chiffres.
 */
export function hasValidIsbn13Checksum(value: string): boolean {
    if (!/^\d{13}$/.test(value)) return false;
    const sum = [...value].reduce(
        (acc, digit, i) => acc + Number(digit) * (i % 2 === 0 ? 1 : 3),
        0,
    );
    return sum % 10 === 0;
}

/**
 * ISBN-13 d'un ISBN-10 ou 13, ou null si la clé de contrôle est fausse : un
 * ISBN douteux désignerait un autre livre.
 */
export function toIsbn13(raw: string): string | null {
    const value = raw.replace(/[-\s]/g, "").toUpperCase();
    if (value.length === 13)
        return hasValidIsbn13Checksum(value) ? value : null;
    if (!/^\d{9}[\dX]$/.test(value)) return null;

    const sum = [...value].reduce(
        (acc, char, i) => acc + (char === "X" ? 10 : Number(char)) * (10 - i),
        0,
    );
    if (sum % 11 !== 0) return null;

    const first12 = `978${value.slice(0, 9)}`;
    // La seule clé qui rend l'ISBN-13 valide.
    const checkDigit = [..."0123456789"].find((digit) =>
        hasValidIsbn13Checksum(first12 + digit),
    );
    return first12 + checkDigit;
}

import { AppError } from "../middlewares/error-handler";

/** ISBN-13 stocké : 13 chiffres, sans tiret ni espace. */
export const ISBN13_PATTERN = /^\d{13}$/;

/**
 * Normalise un ISBN-13 saisi ou reçu en argument (« 978-2-07-036822-8 » →
 * « 9782070368228 ») et le refuse s'il n'est pas composé de 13 chiffres.
 * Indispensable avant de l'insérer dans une URL d'API externe ou de
 * l'enregistrer.
 */
export function normalizeIsbn13(raw: string): string {
    const value = raw.replace(/[-\s]/g, "");
    if (!ISBN13_PATTERN.test(value)) {
        throw new AppError(
            "ISBN-13 invalide : 13 chiffres attendus",
            400,
            "ValidationError",
        );
    }
    return value;
}

/** Préfixes des éditeurs francophones : 978-2 et 979-10. */
export function isFrenchIsbn13(isbn13: string): boolean {
    return isbn13.startsWith("9782") || isbn13.startsWith("97910");
}

/**
 * Parmi les ISBN des éditions d'une œuvre, retient une édition francophone
 * si elle existe, sinon le premier ISBN-13.
 */
export function pickPreferredIsbn13(isbns: string[]): string | undefined {
    const isbn13s = isbns.filter((isbn) => ISBN13_PATTERN.test(isbn));
    return isbn13s.find(isFrenchIsbn13) ?? isbn13s[0];
}

/** Clé de contrôle d'un ISBN-13 à partir de ses 12 premiers chiffres. */
function isbn13CheckDigit(first12: string): string {
    const sum = [...first12].reduce(
        (acc, digit, i) => acc + Number(digit) * (i % 2 === 0 ? 1 : 3),
        0,
    );
    return String((10 - (sum % 10)) % 10);
}

/** ISBN-10 (9 chiffres + clé, éventuellement X) → ISBN-13 en 978. */
export function isbn10To13(isbn10: string): string {
    const first12 = `978${isbn10.slice(0, 9)}`;
    return first12 + isbn13CheckDigit(first12);
}

/** Préfixes des éditeurs anglophones : 978-0 et 978-1. */
export function isEnglishIsbn13(isbn13: string): boolean {
    return isbn13.startsWith("9780") || isbn13.startsWith("9781");
}

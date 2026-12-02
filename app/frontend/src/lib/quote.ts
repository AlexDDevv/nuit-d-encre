/** Borne du texte d'une citation (miroir de `CreateQuoteInput` côté back). */
export const QUOTE_MAX_LENGTH = 1000;

/**
 * Règle RHF du champ page d'une citation : facultatif, entier ≥ 1, et au plus
 * le nombre de pages du livre quand il est connu (`pageCount > 0`).
 */
export function quotePageRule(
    pageCount: number,
): (value: string | number | undefined) => true | string {
    return (value) => {
        if (value === undefined || String(value).trim() === "") return true;
        const page = Number(value);
        if (!Number.isInteger(page) || page < 1) {
            return "Indiquez une page à partir de 1.";
        }
        if (pageCount > 0 && page > pageCount) {
            return `Ce livre compte ${pageCount} pages.`;
        }
        return true;
    };
}

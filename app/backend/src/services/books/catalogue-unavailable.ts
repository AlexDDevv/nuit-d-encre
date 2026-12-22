/**
 * Un catalogue externe n'a pas pu répondre (panne, quota, délai dépassé). À ne
 * jamais confondre avec « livre inconnu », qui est une vraie réponse.
 */
export class CatalogueUnavailableError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "CatalogueUnavailableError";
    }
}

import { Book } from "../database/entities/book/book";
import { Category } from "../database/entities/category/category";
import { User } from "../database/entities/user/user";
import { Context, Roles, UserRole } from "../types/types";

/** Catégorie en mémoire (« Autre » : celle des livres importés à classer). */
export function makeCategory(name = "Roman"): Category {
    return Object.assign(new Category(), { name });
}

/**
 * Livre en mémoire : fiche complète saisie à la main, sans propriétaire.
 * `overrides` règle le cas du test (propriétaire, titre, pages…).
 */
export function makeBook(overrides: Partial<Book> = {}): Book {
    return Object.assign(new Book(), {
        id: "book-1",
        title: "Le Petit Prince",
        summary: "Un aviateur rencontre un petit prince.",
        isbn13: "9782070612758",
        pageCount: 96,
        format: "paperback",
        isImported: false,
        category: makeCategory(),
        ...overrides,
    });
}

/** Variante : livre importé d'une source externe, complet par défaut. */
export function makeImportedBook(overrides: Partial<Book> = {}): Book {
    return makeBook({ isImported: true, ...overrides });
}

/** Utilisateur en mémoire pour les tests unitaires (jamais persisté). */
export function makeUser(id: string, role: UserRole = Roles.User): User {
    const user = new User();
    user.id = id;
    user.role = role;
    user.userName = id;
    user.xp = 0;
    user.level = 1;
    return user;
}

/** Contexte GraphQL minimal : `getUser` renvoie l'utilisateur fourni (ou `null` pour un visiteur). */
export function makeContext(user: User | null): Context {
    return {
        getUser: jest.fn().mockResolvedValue(user),
        ip: "127.0.0.1",
        cookies: { get: jest.fn(), set: jest.fn() },
        loaders: {},
    } as unknown as Context;
}

/** Remplace `save`/`remove` d'une entité TypeORM par des no-op qui renvoient l'instance. */
export function stubPersistence(entityClass: {
    prototype: { save: unknown; remove: unknown };
}) {
    const save = jest
        .spyOn(
            entityClass.prototype as { save: () => Promise<unknown> },
            "save",
        )
        .mockImplementation(async function (this: unknown) {
            return this;
        });
    const remove = jest
        .spyOn(
            entityClass.prototype as { remove: () => Promise<unknown> },
            "remove",
        )
        .mockImplementation(async function (this: unknown) {
            return this;
        });
    return { save, remove };
}

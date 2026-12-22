import { describe, expect, it } from "vitest";
import {
    pageSlice,
    parsePageParam,
    readListReturn,
    withListParam,
} from "./listNavigation";

// Risque : une URL saisie ou ancienne (?page=0, ?page=abc) envoie au back une
// page hors bornes au lieu de retomber sur la première.
describe("parsePageParam", () => {
    it("lit un numéro de page valide", () => {
        expect(parsePageParam("3")).toBe(3);
    });

    it("retombe sur la page 1 pour une valeur absente, nulle, négative ou non entière", () => {
        for (const value of [null, "", "0", "-2", "abc", "2.5", "3abc"]) {
            expect(parsePageParam(value)).toBe(1);
        }
    });
});

// Risque : le lien de retour d'une fiche renvoie ailleurs que dans la liste
// d'où l'on vient (fiche voisine prise pour la liste, état d'historique forgé).
describe("readListReturn", () => {
    it("rend l'adresse de la liste, page et filtres compris", () => {
        expect(
            readListReturn({ from: "/books?page=2&categoryId=x" }, "/books"),
        ).toBe("/books?page=2&categoryId=x");
        expect(readListReturn({ from: "/books" }, "/books")).toBe("/books");
    });

    it("ignore une provenance qui n'est pas la liste", () => {
        expect(
            readListReturn({ from: "/books/abc-titre" }, "/books"),
        ).toBeNull();
        expect(readListReturn({ from: "/bookshelf" }, "/books")).toBeNull();
        expect(
            readListReturn({ from: "/authors?page=2" }, "/books"),
        ).toBeNull();
    });

    it("ignore un état d'historique absent ou mal formé", () => {
        expect(readListReturn(null, "/books")).toBeNull();
        expect(readListReturn({ from: 42 }, "/books")).toBeNull();
        expect(readListReturn("from", "/books")).toBeNull();
    });
});

// Risque : la recherche réécrit l'URL au montage ; si cela remettait la page à
// 1, le retour depuis une fiche perdrait la page. À l'inverse, un nouveau
// filtre gardé en page 3 afficherait une page vide.
describe("withListParam", () => {
    it("revient à la page 1 quand le filtre change", () => {
        const params = withListParam(
            new URLSearchParams("page=3&search=hugo"),
            "search",
            "zola",
        );
        expect(params.get("search")).toBe("zola");
        expect(params.has("page")).toBe(false);
    });

    it("revient à la page 1 quand le filtre est retiré", () => {
        const params = withListParam(
            new URLSearchParams("page=3&categoryId=x"),
            "categoryId",
            null,
        );
        expect(params.has("categoryId")).toBe(false);
        expect(params.has("page")).toBe(false);
    });

    it("garde la page quand le filtre est réécrit à l'identique", () => {
        expect(
            withListParam(
                new URLSearchParams("page=3&search=hugo"),
                "search",
                "hugo",
            ).get("page"),
        ).toBe("3");
        expect(
            withListParam(new URLSearchParams("page=3"), "search", null).get(
                "page",
            ),
        ).toBe("3");
    });
});

// Risque : la dernière page annonce des livres qui n'existent pas, ou un
// livre manque entre deux pages.
describe("pageSlice", () => {
    const items = Array.from({ length: 45 }, (_, i) => i + 1);

    it("enchaîne les pages sans trou et borne la dernière au total", () => {
        expect(pageSlice(items, 2, 20)).toMatchObject({ from: 21, to: 40 });
        const last = pageSlice(items, 3, 20);
        expect(last).toMatchObject({ from: 41, to: 45 });
        expect(last.items).toEqual([41, 42, 43, 44, 45]);
    });

    it("ramène une page disparue à la dernière", () => {
        expect(pageSlice(items.slice(0, 20), 3, 20)).toMatchObject({
            page: 1,
            from: 1,
            to: 20,
        });
    });
});

import { describe, expect, it } from "vitest";
import { redirectTarget } from "./navigation";

// Risque : un lien de connexion piégé (`?redirect=//site-malveillant`) renvoie
// le lecteur, une fois connecté, vers un autre site (redirection ouverte).
describe("redirectTarget", () => {
    it("ramène sur la page interne demandée, requête comprise", () => {
        expect(redirectTarget("/profil/abc?vue=listes")).toBe(
            "/profil/abc?vue=listes",
        );
    });

    it("renvoie au catalogue sans page demandée", () => {
        expect(redirectTarget(null)).toBe("/books");
        expect(redirectTarget("")).toBe("/books");
    });

    it("refuse une adresse d'un autre site", () => {
        expect(redirectTarget("https://exemple.com/piege")).toBe("/books");
        expect(redirectTarget("//exemple.com")).toBe("/books");
        expect(redirectTarget("/\\exemple.com")).toBe("/books");
        expect(redirectTarget("javascript:alert(1)")).toBe("/books");
    });
});

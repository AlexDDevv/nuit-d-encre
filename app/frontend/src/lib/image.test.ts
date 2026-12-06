import { describe, expect, it } from "vitest";
import { planImageResize } from "./image";

const BANNER = { maxWidth: 2400, maxHeight: 1200, maxBytes: 1024 * 1024 };

// Risque : une image envoyée trop lourde (refus du proxy) ou déformée, ou une
// petite image agrandie et ré-encodée pour rien.
describe("planImageResize", () => {
    it("laisse telle quelle une image déjà dans les dimensions et le poids", () => {
        expect(
            planImageResize(
                { width: 1600, height: 400, bytes: 300_000 },
                BANNER,
            ),
        ).toBeNull();
    });

    it("réduit une image trop large en gardant ses proportions", () => {
        expect(
            planImageResize(
                { width: 4800, height: 1200, bytes: 300_000 },
                BANNER,
            ),
        ).toEqual({ width: 2400, height: 600 });
    });

    it("se cale sur la hauteur quand c'est elle qui dépasse le plus", () => {
        expect(
            planImageResize(
                { width: 3000, height: 3000, bytes: 300_000 },
                BANNER,
            ),
        ).toEqual({ width: 1200, height: 1200 });
    });

    it("ré-encode sans agrandir une image aux bonnes dimensions mais trop lourde", () => {
        expect(
            planImageResize(
                { width: 1600, height: 400, bytes: 3 * 1024 * 1024 },
                BANNER,
            ),
        ).toEqual({ width: 1600, height: 400 });
    });

    it("ne descend jamais sous un pixel", () => {
        expect(
            planImageResize(
                { width: 10_000, height: 1, bytes: 300_000 },
                BANNER,
            ),
        ).toEqual({ width: 2400, height: 1 });
    });
});

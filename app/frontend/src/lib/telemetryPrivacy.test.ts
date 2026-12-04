import { describe, expect, it } from "vitest";
import { withoutUrlQueries } from "./telemetryPrivacy";

// Risque : un jeton de réinitialisation ou de vérification d'email (présent
// dans l'URL de la page) part au suivi d'erreurs, hors de notre contrôle.
describe("withoutUrlQueries", () => {
    it("retire paramètres et fragment des URL de page et de provenance", () => {
        expect(
            withoutUrlQueries({
                $current_url:
                    "https://nuitdencre.fr/reinitialiser-mot-de-passe?token=secret#haut",
                $referrer: "https://nuitdencre.fr/verifier-email?token=autre",
            }),
        ).toEqual({
            $current_url: "https://nuitdencre.fr/reinitialiser-mot-de-passe",
            $referrer: "https://nuitdencre.fr/verifier-email",
        });
    });

    it("laisse intactes les valeurs qui ne sont pas des URL", () => {
        const properties = {
            $exception_message: "Échec ?token=pas-une-url",
            $referrer: "$direct",
            count: 3,
        };
        expect(withoutUrlQueries(properties)).toEqual(properties);
    });
});

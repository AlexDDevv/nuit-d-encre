import { runRetention } from "./retention-service";
import { reportError } from "../monitoring/error-reporting";

const FIRST_RUN_DELAY_MS = 5 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

async function safeRun(): Promise<void> {
    try {
        await runRetention();
    } catch (error) {
        console.error("🚨 Rétention RGPD en échec :", error);
        reportError(error);
    }
}

/**
 * Planifie la rétention RGPD dans le processus du back : un premier passage
 * quelques minutes après le démarrage (pas pendant les migrations), puis un
 * par jour. Le back tourne en instance unique : pas de verrou entre instances.
 */
export function startRetentionSchedule(): void {
    setTimeout(() => {
        void safeRun();
        setInterval(() => void safeRun(), DAY_MS).unref();
    }, FIRST_RUN_DELAY_MS).unref();
}

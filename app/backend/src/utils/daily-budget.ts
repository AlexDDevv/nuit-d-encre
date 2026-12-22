const DAY_MS = 24 * 60 * 60 * 1000;

/** Nombre d'appels permis par fenêtre de 24 h, compté en mémoire. */
export class DailyBudget {
    private windowStart = -Infinity;
    private used = 0;

    constructor(
        private readonly limit: number,
        private readonly now: () => number = () => Date.now(),
    ) {}

    hasRoom(): boolean {
        return (
            this.now() - this.windowStart >= DAY_MS || this.used < this.limit
        );
    }

    /** Consomme un appel ; `false` si le budget du jour est épuisé. */
    take(): boolean {
        const now = this.now();
        if (now - this.windowStart >= DAY_MS) {
            this.windowStart = now;
            this.used = 0;
        }
        if (this.used >= this.limit) return false;
        this.used += 1;
        return true;
    }
}

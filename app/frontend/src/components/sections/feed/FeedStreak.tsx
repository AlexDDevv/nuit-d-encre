import { FeedStreakProps } from "@/types/types";

/** Série de lecture dans le fil : nombre de jours et losanges de la semaine. */
export default function FeedStreak({ days }: FeedStreakProps) {
    return (
        <div className="border-reward-border xp-sweep relative mt-2 inline-flex items-center gap-3 overflow-hidden rounded-lg border bg-[linear-gradient(var(--color-reward-surface),var(--color-reward-surface)),var(--color-card)] px-3.5 py-2.5">
            <span className="text-reward font-mono text-2xl font-medium leading-none">
                {days}
            </span>
            <span className="text-xxs tracking-caps text-gold-muted font-mono uppercase leading-snug">
                jours
                <br />
                d'affilée
            </span>
            <span aria-hidden="true" className="flex gap-1.5">
                {Array.from({ length: 7 }, (_, i) => (
                    <span
                        key={i}
                        className="bg-reward size-1.75 rotate-45 shadow-[0_0_8px_-1px_hsl(43_59%_70%/0.7)]"
                    />
                ))}
            </span>
        </div>
    );
}

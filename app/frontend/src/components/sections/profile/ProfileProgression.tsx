import { useScrollFade } from "@/hooks/scroll/useScrollFade";
import { useEffect, useState } from "react";
import { FaAward, FaChevronRight } from "react-icons/fa6";
import { useQuery } from "@apollo/client";
import { GET_TITLE_LADDER } from "@/graphql/user/profile";
import { User } from "@/types/types";
import ProgressGauge from "@/components/UI/ProgressGauge";
import { Card, SectionHeading } from "./ProfileUI";

function LevelMedallion({ level, pct }: { level: number; pct: number }) {
    const R = 58;
    const C = 2 * Math.PI * R;
    const [draw, setDraw] = useState(0);
    useEffect(() => {
        const t = setTimeout(() => setDraw(pct), 120);
        return () => clearTimeout(t);
    }, [pct]);

    return (
        <div className="h-37 w-37 relative grid shrink-0 place-items-center">
            <svg
                width="148"
                height="148"
                viewBox="0 0 148 148"
                className="absolute -rotate-90"
            >
                <circle
                    cx="74"
                    cy="74"
                    r={R}
                    fill="none"
                    stroke="hsl(0 0% 24%)"
                    strokeWidth="7"
                />
                <circle
                    cx="74"
                    cy="74"
                    r={R}
                    fill="none"
                    stroke="url(#goldArc)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - draw)}
                    style={{
                        transition:
                            "stroke-dashoffset 1.4s cubic-bezier(.2,.8,.2,1)",
                    }}
                />
                <defs>
                    <linearGradient id="goldArc" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="hsl(43 64% 84%)" />
                        <stop offset="100%" stopColor="hsl(36 42% 52%)" />
                    </linearGradient>
                </defs>
            </svg>
            <div className="flex flex-col items-center">
                <span className="text-primary/70 font-quote tracking-ornament text-xs uppercase">
                    Niveau
                </span>
                <span className="text-foreground font-title text-5xl font-black leading-none">
                    {level}
                </span>
            </div>
        </div>
    );
}

type LadderStep = { minLevel: number; label: string };

function TitleFrieze({
    level,
    ladder,
}: {
    level: number;
    ladder: LadderStep[];
}) {
    const scrollRef = useScrollFade<HTMLDivElement>("x");

    return (
        <div
            ref={scrollRef}
            className="scroll-fade-x no-scrollbar -mx-1 overflow-x-auto px-1 pb-7 pt-9"
        >
            <div className="min-w-140 flex w-full items-start">
                {ladder.map((t, i) => {
                    const status =
                        t.minLevel < level
                            ? "past"
                            : t.minLevel === level
                              ? "current"
                              : "future";
                    const dot =
                        status === "current"
                            ? "h-5 w-5 bg-primary border-primary node-glow"
                            : status === "past"
                              ? "h-3 w-3 bg-primary border-primary/70"
                              : "h-3 w-3 bg-card border-border";
                    return (
                        <div
                            key={t.minLevel}
                            className="group relative flex flex-1 flex-col items-center"
                        >
                            <div className="relative flex h-5 w-full items-center justify-center">
                                {i > 0 && (
                                    <span
                                        className={`absolute right-1/2 top-1/2 h-px w-full -translate-y-1/2 ${
                                            t.minLevel <= level
                                                ? "bg-primary/55"
                                                : "bg-border"
                                        }`}
                                    />
                                )}
                                <span
                                    className={`relative z-10 grid place-items-center rounded-full border-2 transition-all ${dot}`}
                                >
                                    {status === "current" && (
                                        <span className="bg-primary-foreground h-1.5 w-1.5 rounded-full" />
                                    )}
                                </span>
                            </div>
                            <span
                                className={`mt-2 text-xs font-bold ${
                                    status === "future"
                                        ? "text-muted-foreground/75"
                                        : "text-primary/80"
                                }`}
                            >
                                {t.minLevel}
                            </span>
                            {status === "current" && (
                                <span className="text-foreground/90 max-w-18.5 font-quote mt-0.5 text-center text-xs italic leading-tight">
                                    {t.label}
                                </span>
                            )}
                            <span className="border-border bg-popover text-foreground pointer-events-none absolute -top-9 z-20 whitespace-nowrap rounded-md border px-2 py-1 text-xs opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
                                {t.label}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default function ProfileProgression({ user }: { user: User }) {
    // Paliers et barème servis par le back (titres en base, plafond).
    const { data } = useQuery<{ titleLadder: LadderStep[] }>(
        GET_TITLE_LADDER,
        // Déjà servi avec le profil (GET_USER_PROFILE).
        { fetchPolicy: "cache-first" },
    );
    const ladder = data?.titleLadder ?? [];
    const need = user.xpForNextLevel;
    const isMax = need == null;
    const pct = isMax ? 1 : Math.min(user.xp / need, 1);
    const remaining = isMax ? 0 : Math.max(need - user.xp, 0);
    const title = user.title?.label ?? "";
    const nextTitle =
        ladder.find((t) => t.minLevel === user.level + 1)?.label ?? "";

    return (
        <Card
            glow={false}
            className="fade-up relative overflow-hidden p-5 md:p-7"
        >
            <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,hsl(43_45%_40%/0.22),transparent_70%)]" />
            <SectionHeading icon={FaAward}>Progression</SectionHeading>

            <div className="flex flex-col items-center gap-6 md:flex-row md:items-center md:gap-8">
                <LevelMedallion level={user.level} pct={pct} />

                <div className="w-full flex-1">
                    <div className="mb-3 flex flex-col gap-1 text-center md:flex-row md:items-end md:justify-between md:text-left">
                        <div>
                            <div className="text-muted-foreground font-quote tracking-spaced text-xs uppercase">
                                Titre actuel
                            </div>
                            <div className="text-gradient-gold font-quote whitespace-nowrap text-2xl font-semibold">
                                {title}
                            </div>
                        </div>
                        <div className="text-center md:text-right">
                            <span className="text-foreground font-title text-3xl font-black">
                                {Math.round(pct * 100)}
                            </span>
                            <span className="text-primary/70 font-title text-lg font-bold">
                                {" "}
                                %
                            </span>
                        </div>
                    </div>

                    <ProgressGauge
                        ratio={pct}
                        valueNow={user.xp}
                        valueMax={need ?? user.xp}
                        label={`Expérience du niveau ${user.level}`}
                        valueText={
                            isMax
                                ? `${user.xp} XP`
                                : `${user.xp} XP sur ${need}`
                        }
                    />

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
                        <span className="text-foreground/90 font-body whitespace-nowrap font-bold">
                            {user.xp.toLocaleString("fr-FR")}{" "}
                            <span className="text-muted-foreground">
                                {isMax
                                    ? "XP"
                                    : `/ ${need.toLocaleString("fr-FR")} XP`}
                            </span>
                        </span>
                        {!isMax ? (
                            <span className="text-muted-foreground inline-flex items-center gap-1.5">
                                <span>Prochain palier</span>
                                <FaChevronRight
                                    size={11}
                                    className="text-primary/60"
                                />
                                <span className="text-foreground/85 font-quote text-base italic">
                                    Niveau {user.level + 1} - {nextTitle}
                                </span>
                            </span>
                        ) : (
                            <span className="text-primary font-quote text-base italic">
                                Palier ultime atteint
                            </span>
                        )}
                    </div>
                    {!isMax && (
                        <div className="text-primary/70 mt-1.5 text-center text-sm md:text-left">
                            Plus que{" "}
                            <span className="font-bold">
                                {remaining.toLocaleString("fr-FR")} XP
                            </span>{" "}
                            pour devenir{" "}
                            <span className="font-quote italic">
                                {nextTitle}
                            </span>
                            .
                        </div>
                    )}
                </div>
            </div>

            <div className="border-border/70 mt-7 border-t-2 pt-5">
                <div className="text-muted-foreground font-quote tracking-caps mb-3 flex items-center gap-2 text-xs uppercase">
                    L'échelle des dix titres
                </div>
                <TitleFrieze level={user.level} ladder={ladder} />
            </div>
        </Card>
    );
}

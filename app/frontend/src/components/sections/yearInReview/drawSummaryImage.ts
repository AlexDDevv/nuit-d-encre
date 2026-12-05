import { SummaryFigure } from "@/lib/yearInReview";

export type SummaryImageInput = {
    userName: string;
    year: number;
    figures: SummaryFigure[];
    topGenre: string | null;
    topAuthor: string | null;
};

const WIDTH = 1080;
const HEIGHT = 1920;
const MARGIN = 96;

/** Couleur d'un token du thème (`--color-<name>`), lue sur la page. */
function token(name: string): string {
    return getComputedStyle(document.documentElement)
        .getPropertyValue(`--color-${name}`)
        .trim();
}

/** Police d'un token (`--font-<name>`), pour le raccourci `font` du canvas. */
function family(name: string): string {
    return getComputedStyle(document.documentElement)
        .getPropertyValue(`--font-${name}`)
        .trim();
}

/** Réduit la taille jusqu'à ce que le texte tienne dans `maxWidth`. */
function fitFont(
    ctx: CanvasRenderingContext2D,
    text: string,
    size: number,
    fontFamily: string,
    maxWidth: number,
    style = "",
): void {
    let current = size;
    do {
        ctx.font = `${style} ${current}px ${fontFamily}`;
        current -= 4;
    } while (ctx.measureText(text).width > maxWidth && current > 24);
}

/** Filet doré horizontal qui s'estompe aux deux bouts. */
function filet(ctx: CanvasRenderingContext2D, y: number, gold: string) {
    const gradient = ctx.createLinearGradient(MARGIN, 0, WIDTH - MARGIN, 0);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(0.5, gold);
    gradient.addColorStop(1, "transparent");
    ctx.fillStyle = gradient;
    ctx.fillRect(MARGIN, y, WIDTH - 2 * MARGIN, 2);
}

/**
 * Image portrait (1080 × 1920, format des stories) du récapitulatif du bilan,
 * dessinée directement : pas de couverture ni d'avatar, que la CSP
 * (`connect-src 'self'`) et le CORS des hébergeurs d'images empêcheraient de
 * recopier dans le canvas.
 */
export async function drawSummaryImage(
    input: SummaryImageInput,
): Promise<Blob> {
    const quote = family("quote");
    const body = family("body");
    await Promise.all([
        document.fonts.load(`64px ${quote}`),
        document.fonts.load(`italic 64px ${quote}`),
        document.fonts.load(`32px ${body}`),
    ]);

    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D indisponible");

    const gold = token("primary");
    const goldMuted = token("gold-muted");
    const foreground = token("foreground");
    const muted = token("muted-foreground");

    // Fond nocturne et halo de chandelle en tête.
    ctx.fillStyle = token("background");
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const halo = ctx.createRadialGradient(
        WIDTH / 2,
        -80,
        0,
        WIDTH / 2,
        -80,
        1100,
    );
    halo.addColorStop(0, "hsl(43 45% 50% / 0.28)");
    halo.addColorStop(1, "transparent");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Liseré du cadre.
    ctx.strokeStyle = "hsl(43 59% 81% / 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, WIDTH - 96, HEIGHT - 96);

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const center = WIDTH / 2;
    const textWidth = WIDTH - 2 * MARGIN;

    ctx.fillStyle = goldMuted;
    ctx.font = `italic 44px ${quote}`;
    ctx.fillText("L'année de lecture de", center, 250);
    ctx.fillStyle = foreground;
    fitFont(ctx, input.userName, 88, quote, textWidth);
    ctx.fillText(input.userName, center, 360);

    ctx.fillStyle = gold;
    ctx.font = `300px ${quote}`;
    ctx.fillText(String(input.year), center, 680);
    filet(ctx, 760, gold);

    // Grille de chiffres : deux colonnes, trois lignes au plus.
    const columnX = [WIDTH * 0.3, WIDTH * 0.7];
    input.figures.slice(0, 6).forEach((figure, i) => {
        const x = input.figures.length === 1 ? center : columnX[i % 2];
        const y = 900 + Math.floor(i / 2) * 210;
        ctx.fillStyle = foreground;
        fitFont(
            ctx,
            figure.value.toLocaleString("fr-FR"),
            120,
            quote,
            textWidth / 2 - 40,
        );
        ctx.fillText(figure.value.toLocaleString("fr-FR"), x, y);
        ctx.fillStyle = muted;
        ctx.font = `34px ${body}`;
        ctx.fillText(figure.label, x, y + 58);
    });

    // Genre et auteur phares.
    let y = 1530;
    for (const [label, value] of [
        ["Rayon de prédilection", input.topGenre],
        ["Plume la plus suivie", input.topAuthor],
    ] as const) {
        if (!value) continue;
        ctx.fillStyle = goldMuted;
        ctx.font = `italic 34px ${quote}`;
        ctx.fillText(label, center, y - 50);
        ctx.fillStyle = foreground;
        fitFont(ctx, value, 52, quote, textWidth);
        ctx.fillText(value, center, y + 4);
        y += 120;
    }

    filet(ctx, HEIGHT - 150, gold);
    ctx.fillStyle = goldMuted;
    ctx.font = `italic 38px ${quote}`;
    ctx.fillText("Nuit d'Encre", center, HEIGHT - 90);

    return new Promise((resolve, reject) =>
        canvas.toBlob(
            (blob) =>
                blob
                    ? resolve(blob)
                    : reject(new Error("Export PNG impossible")),
            "image/png",
        ),
    );
}

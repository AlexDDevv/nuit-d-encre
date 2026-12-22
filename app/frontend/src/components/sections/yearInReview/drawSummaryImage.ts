import { formatNumber } from "@/lib/format";
import {
    SummaryFigure,
    summaryColumns,
    summaryFavorites,
} from "@/lib/yearInReview";

export type SummaryImageInput = {
    userName: string;
    year: number;
    figures: SummaryFigure[];
    favorites: ReturnType<typeof summaryFavorites>;
};

const WIDTH = 1080;
const HEIGHT = 1920;
/** Liseré du cadre, puis marge du contenu. */
const EDGE = 48;
const MARGIN = 96;
const CENTER = WIDTH / 2;
const TEXT_WIDTH = WIDTH - 2 * MARGIN;

/** Lecteur des variables du thème (`--color-<name>`, `--font-<name>`). */
function themeReader() {
    const styles = getComputedStyle(document.documentElement);
    const read = (name: string) => styles.getPropertyValue(`--${name}`).trim();
    return {
        token: (name: string) => read(`color-${name}`),
        family: (name: string) => read(`font-${name}`),
    };
}

/** Couleur `hsl(…)` d'un token, rendue translucide. */
const alpha = (color: string, opacity: number) =>
    color.replace(/\)$/, ` / ${opacity})`);

/** Espacement des lettres, là où le canvas le permet (sinon ignoré). */
function track(ctx: CanvasRenderingContext2D, em: number, size: number) {
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${em * size}px`;
}

/**
 * Écrit `text` centré sur `x`, sur une ligne : la taille descend de `size` à `min`,
 * puis le texte est coupé avec une ellipse s'il ne tient toujours pas.
 */
function fitText(
    ctx: CanvasRenderingContext2D,
    text: string,
    y: number,
    {
        size,
        min,
        font,
        maxWidth = TEXT_WIDTH,
        x = CENTER,
    }: {
        size: number;
        min: number;
        font: string;
        maxWidth?: number;
        /** Centre horizontal du texte (une case de la grille). */
        x?: number;
    },
): void {
    let current = size;
    ctx.font = `${current}px ${font}`;
    while (ctx.measureText(text).width > maxWidth && current > min) {
        current -= 4;
        ctx.font = `${current}px ${font}`;
    }
    let shown = text;
    while (ctx.measureText(shown).width > maxWidth && shown.length > 1) {
        shown = `${shown.slice(0, -2)}…`;
    }
    ctx.fillText(shown, x, y);
}

/** Filet doré horizontal qui s'estompe aux deux bouts. */
function filet(ctx: CanvasRenderingContext2D, y: number, gold: string) {
    const gradient = ctx.createLinearGradient(MARGIN, 0, WIDTH - MARGIN, 0);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(0.5, gold);
    gradient.addColorStop(1, "transparent");
    ctx.fillStyle = gradient;
    ctx.fillRect(MARGIN, y, TEXT_WIDTH, 2);
}

/** Médaillon lunaire du logo : cercle doré et croissant. */
function moonMedallion(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    gold: string,
) {
    ctx.strokeStyle = alpha(gold, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 31, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.arc(x + 8, y - 6, 12, 0, Math.PI * 2);
    ctx.fillStyle = gold;
    ctx.fill("evenodd");
    ctx.restore();
}

/**
 * Image portrait (1080 × 1920, format des stories) du récapitulatif du bilan,
 * dessinée directement : pas de couverture ni d'avatar, que la CSP
 * (`connect-src 'self'`) et le CORS des hébergeurs d'images empêcheraient de
 * recopier dans le canvas. Jamais d'XP ni de citation (privée ou divulgâchage).
 */
export async function drawSummaryImage(
    input: SummaryImageInput,
): Promise<Blob> {
    const { token, family } = themeReader();
    const quote = family("quote");
    const mono = family("mono");
    const title = family("title");
    await Promise.all([
        document.fonts.load(`64px ${quote}`),
        document.fonts.load(`italic 64px ${quote}`),
        document.fonts.load(`26px ${mono}`),
        document.fonts.load(`500 40px ${title}`),
    ]);

    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D indisponible");

    const gold = token("primary");
    const goldMuted = token("gold-muted");
    const muted = token("muted-foreground");
    const subtle = token("subtle-foreground");

    // Fond nocturne et halo de chandelle en tête.
    ctx.fillStyle = token("background");
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const halo = ctx.createRadialGradient(CENTER, -80, 0, CENTER, -80, 1100);
    halo.addColorStop(0, alpha(gold, 0.2));
    halo.addColorStop(1, "transparent");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Liseré du cadre.
    ctx.strokeStyle = alpha(gold, 0.35);
    ctx.lineWidth = 2;
    ctx.strokeRect(EDGE, EDGE, WIDTH - 2 * EDGE, HEIGHT - 2 * EDGE);

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    // En-tête : surtitre, lecteur, année.
    ctx.fillStyle = goldMuted;
    ctx.font = `26px ${mono}`;
    track(ctx, 0.32, 26);
    ctx.fillText("◆  BILAN DE LECTURE  ◆", CENTER, 186);
    track(ctx, 0, 0);

    ctx.font = `italic 44px ${quote}`;
    ctx.fillText("L'année de lecture", CENTER, 296);
    ctx.fillStyle = gold;
    fitText(ctx, input.userName, 400, { size: 88, min: 48, font: quote });

    ctx.save();
    ctx.shadowColor = alpha(gold, 0.35);
    ctx.shadowBlur = 60;
    ctx.font = `300px ${quote}`;
    ctx.fillText(String(input.year), CENTER, 676);
    ctx.restore();
    filet(ctx, 740, gold);

    // Grille des chiffres non nuls : 3 colonnes, 2 pour quatre chiffres.
    const figures = input.figures.slice(0, 6);
    const columns = summaryColumns(figures.length);
    const cellWidth = columns === 3 ? TEXT_WIDTH / 3 : 320;
    const gridLeft = CENTER - (cellWidth * columns) / 2;
    figures.forEach((figure, i) => {
        const x = gridLeft + cellWidth * (i % columns) + cellWidth / 2;
        const top = 806 + Math.floor(i / columns) * 242;
        ctx.fillStyle = gold;
        fitText(ctx, formatNumber(figure.value), top + 100, {
            size: 120,
            min: 56,
            font: quote,
            maxWidth: cellWidth - 24,
            x,
        });
        ctx.fillStyle = muted;
        ctx.font = `26px ${mono}`;
        track(ctx, 0.2, 26);
        ctx.fillText(figure.label.toUpperCase(), x, top + 158);
        track(ctx, 0, 0);
    });
    const rows = Math.ceil(figures.length / columns);
    let y = 806 + rows * 242 - 8;
    filet(ctx, y, gold);

    // Rayon et plume de prédilection.
    y += 56;
    for (const { label, value } of input.favorites) {
        ctx.fillStyle = subtle;
        ctx.font = `24px ${mono}`;
        track(ctx, 0.26, 24);
        ctx.fillText(label.toUpperCase(), CENTER, y + 24);
        track(ctx, 0, 0);
        ctx.fillStyle = gold;
        fitText(ctx, value, y + 100, { size: 60, min: 40, font: quote });
        y += 170;
    }

    // Signature : médaillon, nom du site, devise.
    const footer = HEIGHT - MARGIN - 24;
    ctx.font = `500 40px ${title}`;
    const brand = "Nuit d'Encre";
    const brandWidth = ctx.measureText(brand).width;
    const groupLeft = CENTER - (64 + 20 + brandWidth) / 2;
    moonMedallion(ctx, groupLeft + 32, footer - 108, gold);
    // Même teinte que le nom du site dans `UI/Logo`.
    ctx.fillStyle = token("popover-foreground");
    ctx.textAlign = "left";
    ctx.fillText(brand, groupLeft + 84, footer - 94);
    ctx.textAlign = "center";
    ctx.fillStyle = goldMuted;
    ctx.font = `italic 32px ${quote}`;
    ctx.fillText("« Un livre est une lanterne. »", CENTER, footer);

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

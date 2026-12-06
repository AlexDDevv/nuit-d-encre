import { useState } from "react";
import { LuDownload, LuLink, LuShare } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { useToast } from "@/hooks/toast/useToast";
import {
    ofReader,
    summaryFavorites,
    summaryFigures,
    yearInReviewPath,
} from "@/lib/yearInReview";
import { SlideProps } from "@/types/types";
import { drawSummaryImage } from "./drawSummaryImage";

function isAbort(error: unknown): boolean {
    return error instanceof DOMException && error.name === "AbortError";
}

/** Télécharge un fichier produit dans le navigateur. */
function download(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
}

/** Le navigateur sait partager un fichier (feuille de partage mobile). */
const SHARES_FILES = Boolean(
    navigator.canShare?.({
        files: [new File([], "bilan.png", { type: "image/png" })],
    }),
);

/**
 * Partage du bilan : le lien (feuille de partage du téléphone, sinon copie) et
 * l'image du récapitulatif, partagée comme fichier quand le navigateur le
 * permet (avec un bouton pour la télécharger à côté), téléchargée sinon.
 */
export default function ShareActions({ review, subject }: SlideProps) {
    const { showToast } = useToast();
    const [drawing, setDrawing] = useState(false);
    const title = `L'année de lecture ${review.year} ${ofReader(subject.userName)}`;

    const shareLink = async () => {
        const url = `${window.location.origin}${yearInReviewPath(subject.id, review.year)}`;
        try {
            if (navigator.share) {
                await navigator.share({ title, url });
                return;
            }
            await navigator.clipboard.writeText(url);
            showToast({ type: "success", title: "Lien copié" });
        } catch (error) {
            if (isAbort(error)) return;
            showToast({
                type: "error",
                title: "Partage impossible",
                description: "Copiez l'adresse depuis la barre du navigateur.",
            });
        }
    };

    /** Dessine l'image du récapitulatif puis la confie à `deliver`. */
    const withImage = async (
        deliver: (blob: Blob, fileName: string) => Promise<void> | void,
    ) => {
        setDrawing(true);
        try {
            const blob = await drawSummaryImage({
                userName: subject.userName,
                year: review.year,
                figures: summaryFigures(review),
                favorites: summaryFavorites(review),
            });
            await deliver(blob, `bilan-${review.year}.png`);
        } catch (error) {
            if (isAbort(error)) return;
            showToast({
                type: "error",
                title: "Image indisponible",
                description: "L'image n'a pas pu être créée. Réessayez.",
            });
        } finally {
            setDrawing(false);
        }
    };
    const downloadImage = () => void withImage(download);
    const shareImage = () =>
        void withImage((blob, fileName) =>
            navigator.share({
                files: [new File([blob], fileName, { type: "image/png" })],
                title,
            }),
        );

    const linkButton = (
        <Button
            variant="outline"
            size="lg"
            leftIcon={<LuLink size={18} />}
            onClick={shareLink}
            fullWidth
        >
            Partager le lien
        </Button>
    );

    if (!SHARES_FILES) {
        return (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Button
                    variant="primary"
                    size="lg"
                    leftIcon={<LuDownload size={18} />}
                    loading={drawing}
                    onClick={downloadImage}
                    fullWidth
                >
                    Télécharger l'image
                </Button>
                {linkButton}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-2.5">
            <div className="flex gap-2.5">
                <Button
                    variant="primary"
                    size="lg"
                    leftIcon={<LuShare size={18} />}
                    loading={drawing}
                    onClick={shareImage}
                    className="flex-1"
                >
                    Partager l'image
                </Button>
                <Tooltip content="Télécharger l'image">
                    <Button
                        variant="secondary"
                        size="iconLg"
                        ariaLabel="Télécharger l'image"
                        icon={<LuDownload size={20} />}
                        disabled={drawing}
                        onClick={downloadImage}
                        className="shrink-0"
                    />
                </Tooltip>
            </div>
            {linkButton}
        </div>
    );
}

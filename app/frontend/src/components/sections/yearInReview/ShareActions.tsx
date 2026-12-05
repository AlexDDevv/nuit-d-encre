import { useState } from "react";
import { LuImageDown, LuLink } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import { useToast } from "@/hooks/toast/useToast";
import { summaryFigures, yearInReviewPath } from "@/lib/yearInReview";
import { authorFullName } from "@/lib/utils";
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

/**
 * Partage du bilan : le lien (feuille de partage du téléphone, sinon copie) et
 * l'image du récapitulatif (partagée comme fichier quand le navigateur le
 * permet, téléchargée sinon).
 */
export default function ShareActions({ review, subject }: SlideProps) {
    const { showToast } = useToast();
    const [drawing, setDrawing] = useState(false);
    const title = `L'année de lecture ${review.year} de ${subject.userName}`;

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

    const shareImage = async () => {
        setDrawing(true);
        try {
            const [category] = review.topCategories;
            const [author] = review.topAuthors;
            const blob = await drawSummaryImage({
                userName: subject.userName,
                year: review.year,
                figures: summaryFigures(review),
                topGenre: category?.name ?? null,
                topAuthor: author ? authorFullName(author.author) : null,
            });
            const fileName = `bilan-${review.year}.png`;
            const file = new File([blob], fileName, { type: "image/png" });
            if (navigator.canShare?.({ files: [file] })) {
                await navigator.share({ files: [file], title });
            } else {
                download(blob, fileName);
            }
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

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3">
                <Button
                    variant="primary"
                    size="lg"
                    leftIcon={<LuImageDown size={18} />}
                    loading={drawing}
                    onClick={shareImage}
                >
                    Partager l'image
                </Button>
                <Button
                    variant="outline"
                    size="lg"
                    leftIcon={<LuLink size={18} />}
                    onClick={shareLink}
                >
                    Partager le lien
                </Button>
            </div>
            {subject.isOwner && !subject.isLibraryPublic && (
                <p className="text-muted-foreground text-sm">
                    Votre bibliothèque est privée : le lien ne s'ouvrira que
                    pour vous. L'image, elle, se partage partout.
                </p>
            )}
        </div>
    );
}

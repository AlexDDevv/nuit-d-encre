import { useMemo } from "react";
import { LuPencil, LuTrash2 } from "react-icons/lu";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { BookReview } from "@/types/types";
import ReviewVoteButtons from "@/components/sections/book/ReviewVoteButtons";
import ReviewComments from "@/components/sections/book/ReviewComments";
import RatingStars from "@/components/sections/library/UI/RatingStars";
import Button from "@/components/UI/Button/Button";
import UserLink from "@/components/sections/profile/UserLink";
import { cn } from "@/lib/utils";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import SpoilerText from "@/components/sections/shared/spoiler/SpoilerText";
import ReportButton from "@/components/sections/moderation/ReportButton";
import ModeratedNote from "@/components/sections/moderation/ModeratedNote";

interface ReviewCardProps {
    review: BookReview;
    /** Titre du livre, pour le rappel du signalement. */
    bookTitle: string;
    onEdit?: (review: BookReview) => void;
    onDelete?: (reviewId: string) => void;
    isDeletingReview?: boolean;
}

export default function ReviewCard({
    review,
    bookTitle,
    onEdit,
    onDelete,
    isDeletingReview,
}: ReviewCardProps) {
    const { user } = useAuthContext();
    const isOwnReview = !!user && !!review.user && user.id === review.user.id;

    const timeAgo = useMemo(
        () =>
            formatDistanceToNow(new Date(review.createdAt), {
                addSuffix: true,
                locale: fr,
            }),
        [review.createdAt],
    );

    return (
        <article
            className={cn(
                "flex flex-col gap-3.5 rounded-xl border-2 p-5 transition-colors duration-200",
                isOwnReview
                    ? "border-primary/45 bg-secondary/18"
                    : "border-border bg-card/60 hover:border-primary/40",
            )}
        >
            {review.moderationReason && (
                <ModeratedNote
                    targetType="REVIEW"
                    targetId={review.id}
                    reason={review.moderationReason}
                    ownerId={review.user?.id}
                />
            )}
            <div className="flex items-start gap-3.5">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <UserLink
                            id={review.user?.id}
                            avatar={review.user?.avatar}
                            userName={
                                review.user?.userName ?? "Lecteur supprimé"
                            }
                        />
                        {isOwnReview && (
                            <span className="border-primary/35 bg-primary/15 text-primary text-xxs tracking-label rounded-full border px-2 py-px font-mono uppercase">
                                Votre critique
                            </span>
                        )}
                    </div>
                    <div className="mt-1 flex items-center gap-2.5">
                        <RatingStars value={review.rating} readOnly size="sm" />
                        <span className="text-muted-foreground font-body text-xs">
                            {timeAgo}
                        </span>
                    </div>
                </div>

                {/* actions propriétaire */}
                {isOwnReview && (onEdit || onDelete) && (
                    <div className="flex items-center gap-2">
                        {onEdit && (
                            <Button
                                variant="secondary"
                                size="icon"
                                onClick={() => onEdit(review)}
                                ariaLabel="Modifier ma critique"
                                icon={<LuPencil />}
                            />
                        )}
                        {onDelete && (
                            <Button
                                variant="destructive"
                                size="icon"
                                onClick={() => onDelete(review.id)}
                                loading={isDeletingReview}
                                disabled={isDeletingReview}
                                ariaLabel="Supprimer ma critique"
                                icon={<LuTrash2 />}
                            />
                        )}
                    </div>
                )}
                {!isOwnReview && !review.moderationReason && (
                    <ReportButton
                        target={{
                            targetType: "REVIEW",
                            targetId: review.id,
                            summary: `La critique de ${review.user?.userName ?? "Lecteur supprimé"} sur ${bookTitle}`,
                        }}
                        ownerId={review.user?.id}
                        className="-mr-2 -mt-2"
                    />
                )}
            </div>

            {review.reviewText && (
                <p
                    className={cn(
                        "font-quote whitespace-pre-wrap italic",
                        review.moderationReason
                            ? "text-foreground/60"
                            : "text-foreground/85",
                    )}
                >
                    <SpoilerText text={review.reviewText} />
                </p>
            )}

            <div className="mt-auto flex flex-col gap-3">
                <ReviewVoteButtons
                    reviewId={review.id}
                    initialHelpfulCount={review.helpfulCount || 0}
                    initialNotHelpfulCount={review.notHelpfulCount || 0}
                    myVote={review.myVote ?? null}
                    isOwnReview={isOwnReview}
                />
                <ReviewComments
                    reviewId={review.id}
                    reviewAuthorId={review.user?.id}
                    comments={review.comments ?? []}
                    commentCount={review.commentCount ?? 0}
                />
            </div>
        </article>
    );
}

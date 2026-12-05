import { Navigate } from "react-router-dom";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { latestReviewYear, yearInReviewPath } from "@/lib/yearInReview";

/** `/bilan` : son propre bilan, de la dernière année ouverte. */
export default function MyYearInReview() {
    const { user } = useAuthContext();
    if (!user) return null;
    return (
        <Navigate to={yearInReviewPath(user.id, latestReviewYear())} replace />
    );
}

import { ADMIN_REVIEWS } from "@/graphql/admin/admin";
import { AdminReviewRow } from "@/types/types";
import { useAdminPage } from "./useAdminPage";

/** Une page de critiques, de la plus récente à la plus ancienne (onglet Critiques). */
export function useAdminReviews() {
    return useAdminPage<AdminReviewRow>(ADMIN_REVIEWS, "adminReviews");
}

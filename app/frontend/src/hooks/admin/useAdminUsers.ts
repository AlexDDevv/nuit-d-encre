import { ADMIN_USERS } from "@/graphql/admin/admin";
import { AdminUserRow } from "@/types/types";
import { useAdminPage } from "./useAdminPage";

/** Une page de comptes, cherchés par nom ou email (onglet Utilisateurs). */
export function useAdminUsers(search: string) {
    return useAdminPage<AdminUserRow>(ADMIN_USERS, "adminUsers", search);
}

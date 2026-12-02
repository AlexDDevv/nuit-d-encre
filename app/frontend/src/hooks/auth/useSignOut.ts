import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useToast } from "@/hooks/toast/useToast";

/** Déconnexion depuis la navigation (sidebar, panneau « Plus » mobile). */
export function useSignOut() {
    const { logout } = useAuthContext();
    const navigate = useNavigate();
    const { showToast } = useToast();

    return useCallback(() => {
        logout();
        navigate("/books");
        showToast({
            type: "success",
            title: "Déconnexion réussie !",
            description: "À bientôt sur Nuit d'Encre !",
        });
    }, [logout, navigate, showToast]);
}

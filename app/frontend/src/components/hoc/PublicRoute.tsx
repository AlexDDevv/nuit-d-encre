/**
 * @fileoverview Higher Order Component for protecting public routes from authenticated users
 * @module PublicRoute
 */

import { NocturneLoader } from "@/components/UI/loader";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { redirectTarget } from "@/lib/navigation";
import { Navigate, useSearchParams } from "react-router-dom";

/**
 * PublicRoute Component
 *
 * A Higher Order Component that restricts access to routes intended for unauthenticated users.
 * It checks if the user is authenticated and:
 * - Shows a loader while checking authentication status
 * - Redirects an authenticated user to the page asked for in `redirect`
 *   (books page by default), once the render is done (`<Navigate>`)
 * - Renders the public content if the user is not authenticated
 *
 * @component
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - The public content to be rendered when user is not authenticated
 * @returns {JSX.Element | null} The rendered public route content, loader, or redirects authenticated users
 */
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, isLoading } = useAuthContext();
    const [searchParams] = useSearchParams();

    // Show loader while auth status is loading
    if (isLoading) {
        return <NocturneLoader concept="medaillon" fullscreen label />;
    }

    // Lecteur connecté (dont juste après la connexion) : vers la page
    // demandée. Un appel à navigate() pendant le rendu ferait changer l'état
    // du routeur au milieu du rendu, et React le refuse.
    if (user) {
        return (
            <Navigate
                to={redirectTarget(searchParams.get("redirect"))}
                replace
            />
        );
    }

    // Render public content if user is not authenticated
    return <>{children}</>;
};

export default PublicRoute;

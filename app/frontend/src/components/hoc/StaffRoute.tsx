import { NocturneLoader } from "@/components/UI/loader";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import AdminRequired from "@/components/sections/auth/AdminRequired";
import { isStaff } from "@/lib/report";

/**
 * Panel d'administration : admin et modérateur. Le modérateur n'y voit que
 * l'onglet « Signalements » ; les queries des autres onglets restent
 * réservées à l'admin côté serveur.
 */
const StaffRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, isLoading } = useAuthContext();

    if (isLoading)
        return <NocturneLoader concept="medaillon" fullscreen label />;

    if (!isStaff(user)) {
        return <AdminRequired />;
    }

    return <>{children}</>;
};

export default StaffRoute;

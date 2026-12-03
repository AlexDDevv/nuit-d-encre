import { Link, useLocation } from "react-router-dom";
import { LuLogIn } from "react-icons/lu";
import Logo from "@/components/UI/Logo";
import Button from "@/components/UI/Button";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { NAV } from "@/data/navigation";
import { loginHref } from "@/lib/navigation";

/**
 * En-tête des écrans mobiles : la marque à gauche, à droite l'accès au compte
 * (avatar vers le profil, ou « Se connecter » pour un visiteur). La navigation
 * elle-même vit dans la barre d'onglets du bas.
 */
export default function MobileHeader() {
    const { user, isLoading } = useAuthContext();
    const { pathname } = useLocation();

    return (
        <header className="flex shrink-0 flex-col">
            <div className="flex h-16 items-center justify-between px-4">
                <Logo to={NAV.books.href} compact />
                {user ? (
                    <Link
                        to={NAV.profile.href}
                        aria-label="Votre profil"
                        className="rounded-full"
                    >
                        <ReaderAvatar
                            tone="gold"
                            userName={user.userName}
                            avatar={user.avatar}
                            spin="hover"
                            className="size-9 text-sm"
                        />
                    </Link>
                ) : (
                    !isLoading && (
                        <Button
                            variant="hamburger"
                            size="sm"
                            to={loginHref(pathname)}
                            leftIcon={<LuLogIn />}
                        >
                            Se connecter
                        </Button>
                    )
                )}
            </div>
            <span aria-hidden="true" className="filet h-px" />
        </header>
    );
}

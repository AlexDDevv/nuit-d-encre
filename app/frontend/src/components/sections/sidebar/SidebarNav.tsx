import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import Button from "@/components/UI/Button";
import { LuUserPlus, LuLogIn, LuLogOut } from "react-icons/lu";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { INFO_LINKS, NAV, memberLinks } from "@/data/navigation";
import { isOnPath, loginHref, registerHref } from "@/lib/navigation";
import { NavItem, SidebarNavProps } from "@/types/types";

// Ordre de la barre : découverte, espace membre (si connecté), informations,
// puis connexion / déconnexion.
const DISCOVER_LINKS: NavItem[] = [NAV.books, NAV.authors, NAV.library];

export default function SidebarNav({ collapsed }: SidebarNavProps) {
    const { user } = useAuthContext();
    const { pathname } = useLocation();
    const onSignOut = useSignOut();

    const guestLinks: NavItem[] = user
        ? []
        : [
              {
                  href: registerHref(pathname),
                  label: "S'inscrire",
                  icon: LuUserPlus,
                  ariaLabel: "S'inscrire à Nuit d'Encre",
              },
              {
                  href: loginHref(pathname),
                  label: "Se connecter",
                  icon: LuLogIn,
                  ariaLabel: "Se connecter à Nuit d'Encre",
              },
          ];

    const labelClasses = cn(
        "whitespace-nowrap transition-opacity",
        collapsed
            ? "opacity-0 duration-150"
            : "opacity-100 duration-200 delay-150",
    );

    const renderLink = (link: NavItem) => {
        const Icon = link.icon;
        const active = isOnPath(pathname, link.href);

        return (
            <li key={link.href}>
                <Tooltip
                    content={collapsed ? link.label : null}
                    position="right"
                >
                    <Button
                        variant="nav"
                        to={link.href}
                        fullWidth
                        isNavBtnSelected={active}
                        ariaLabel={link.ariaLabel}
                        aria-current={active ? "page" : undefined}
                        leftIcon={<Icon className="shrink-0" />}
                        className={cn(
                            collapsed &&
                                "justify-center rounded-md [&>span:first-child]:mr-0",
                        )}
                    >
                        <span className={labelClasses}>{link.label}</span>
                    </Button>
                </Tooltip>
            </li>
        );
    };

    return (
        <nav
            aria-label="Navigation principale"
            className="flex flex-1 flex-col gap-1 p-4"
        >
            <ul className="flex flex-col gap-1">
                {DISCOVER_LINKS.map(renderLink)}
                {memberLinks(user).map(renderLink)}
                {INFO_LINKS.map(renderLink)}
            </ul>
            <ul className="flex flex-col gap-1">
                {guestLinks.map(renderLink)}
                {user && (
                    <li>
                        <Tooltip
                            content={collapsed ? "Se déconnecter" : null}
                            position="right"
                        >
                            <Button
                                variant="nav"
                                fullWidth
                                onClick={onSignOut}
                                ariaLabel="Se déconnecter de Nuit d'Encre"
                                leftIcon={<LuLogOut className="shrink-0" />}
                                className={cn(
                                    collapsed &&
                                        "justify-center rounded-md [&>span:first-child]:mr-0",
                                )}
                            >
                                <span className={labelClasses}>
                                    Se déconnecter
                                </span>
                            </Button>
                        </Tooltip>
                    </li>
                )}
            </ul>
        </nav>
    );
}

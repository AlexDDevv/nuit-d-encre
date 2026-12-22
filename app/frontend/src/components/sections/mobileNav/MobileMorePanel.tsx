import { Link, useLocation } from "react-router-dom";
import { motion, Transition } from "motion/react";
import { LuChevronRight, LuLogIn, LuLogOut, LuUserPlus } from "react-icons/lu";
import Button from "@/components/UI/Button";
import Diamond from "@/components/UI/Diamond";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import Pill from "@/components/UI/Pill";
import { MonoEyebrow } from "@/components/sections/shared/ornaments";
import {
    Copyright,
    SocialLinks,
} from "@/components/sections/shared/SiteCredits";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { INFO_LINKS, NAV, memberLinks } from "@/data/navigation";
import { isOnPath, loginHref, registerHref } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { MobileMorePanelProps, NavItem } from "@/types/types";

// Entrée décélérée (le panneau « se pose »), sortie accélérée et plus brève.
const openTransition: Transition = { duration: 0.4, ease: [0.22, 1, 0.36, 1] };
const closeTransition: Transition = { duration: 0.25, ease: [0.4, 0, 1, 1] };

/**
 * Panneau « Plus » de la barre d'onglets mobile : ce qui ne tient pas dans
 * les cinq onglets. Il se pose au-dessus de la barre, qui reste visible ; le
 * cadre transparent borne sa hauteur à l'écran, le panneau défile au-delà.
 */
export default function MobileMorePanel({ id, ref }: MobileMorePanelProps) {
    const { user } = useAuthContext();
    const { pathname } = useLocation();
    const onSignOut = useSignOut();

    // Le Fil est un onglet ; les Auteurs, onglet du visiteur, passent ici.
    const links: NavItem[] = user
        ? [
              NAV.authors,
              ...memberLinks(user).filter((link) => link !== NAV.feed),
          ]
        : INFO_LINKS;

    return (
        <div className="bottom-tab-bar pointer-events-none fixed inset-x-0 top-6 z-40 flex flex-col justify-end">
            <motion.div
                ref={ref}
                id={id}
                role="dialog"
                aria-label="Plus"
                tabIndex={-1}
                className="bg-popover border-primary/40 shadow-modal inset-shadow-highlight pointer-events-auto flex min-h-0 flex-col gap-4 overflow-y-auto rounded-t-xl border border-b-0 px-5 pb-5 pt-3 focus:outline-none"
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: openTransition }}
                exit={{ y: "100%", opacity: 0, transition: closeTransition }}
            >
                <span
                    aria-hidden="true"
                    className="bg-muted-foreground/40 h-1 w-9 shrink-0 self-center rounded-full"
                />

                {user ? (
                    <div className="border-border bg-sunken flex items-center gap-3 rounded-xl border-2 p-4">
                        <ReaderAvatar
                            tone="gold"
                            userName={user.userName}
                            avatar={user.avatar}
                            className="size-11 text-base"
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="font-title text-popover-foreground truncate font-medium">
                                {user.userName}
                            </span>
                            {user.title && (
                                <span className="font-quote text-gold-muted truncate text-sm italic">
                                    {user.title.label}
                                </span>
                            )}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                            <Pill tone="gold">Niv. {user.level}</Pill>
                            {user.role === "admin" && (
                                <Pill tone="deep">Admin</Pill>
                            )}
                            {user.role === "moderator" && (
                                <Pill tone="deep">Modération</Pill>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="border-border bg-sunken flex flex-col gap-4 rounded-xl border-2 p-4">
                        <MonoEyebrow>
                            <Diamond />
                            La veillée
                        </MonoEyebrow>
                        <div className="flex flex-col gap-1">
                            <p className="font-quote text-popover-foreground text-2xl/tight italic">
                                Rejoignez la veillée
                            </p>
                            <p className="text-muted-foreground text-sm">
                                Tenez vos rayons, suivez vos lectures et vos
                                plumes favorites.
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <Button
                                to={registerHref(pathname)}
                                size="md"
                                leftIcon={<LuUserPlus />}
                            >
                                S'inscrire
                            </Button>
                            <Button
                                variant="outlineMuted"
                                to={loginHref(pathname)}
                                size="md"
                                leftIcon={<LuLogIn />}
                                className="justify-center"
                            >
                                Se connecter
                            </Button>
                        </div>
                    </div>
                )}

                <nav aria-label="Autres pages" className="flex flex-col">
                    <MonoEyebrow>
                        <Diamond />
                        La maison
                    </MonoEyebrow>
                    <ul>
                        {links.map((link) => (
                            <PanelLinkRow
                                key={link.href}
                                link={link}
                                active={isOnPath(pathname, link.href)}
                            />
                        ))}
                    </ul>
                </nav>

                <footer className="border-border flex items-center justify-between gap-3 border-t pt-4">
                    {user ? (
                        <>
                            <div className="flex flex-wrap items-center gap-x-3 text-sm">
                                <FooterLink link={NAV.about} />
                                <Diamond className="text-xxxs" />
                                <FooterLink link={NAV.terms} />
                            </div>
                            <Button
                                variant="social"
                                size="sm"
                                onClick={onSignOut}
                                leftIcon={<LuLogOut />}
                            >
                                Se déconnecter
                            </Button>
                        </>
                    ) : (
                        <>
                            <div className="flex flex-col gap-1">
                                <span className="font-quote text-gold-muted text-sm italic">
                                    « Un livre est une lanterne. »
                                </span>
                                <Copyright />
                            </div>
                            <SocialLinks />
                        </>
                    )}
                </footer>
            </motion.div>
        </div>
    );
}

function PanelLinkRow({ link, active }: { link: NavItem; active: boolean }) {
    const Icon = link.icon;
    return (
        <li className="border-hairline border-b border-dashed last:border-b-0">
            <Link
                to={link.href}
                aria-current={active ? "page" : undefined}
                className="text-popover-foreground group flex items-center gap-4 rounded-lg py-3"
            >
                <span
                    className={cn(
                        "bg-sunken grid size-9 shrink-0 place-items-center rounded-lg border text-lg transition-colors",
                        active
                            ? "border-primary/50 text-primary"
                            : "border-border text-gold-muted group-hover:text-primary",
                    )}
                >
                    <Icon aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                    <span
                        className={cn(
                            "font-quote text-xl/tight font-medium",
                            active && "text-primary",
                        )}
                    >
                        {link.label}
                    </span>
                    <span className="font-quote text-muted-foreground text-sm italic">
                        {link.hint}
                    </span>
                </span>
                <LuChevronRight
                    aria-hidden="true"
                    className="text-subtle-foreground group-hover:text-primary shrink-0 transition-colors"
                />
            </Link>
        </li>
    );
}

function FooterLink({ link }: { link: NavItem }) {
    return (
        <Link
            to={link.href}
            aria-label={link.ariaLabel}
            className="text-muted-foreground hover:text-primary rounded-sm py-2 transition-colors"
        >
            {link.label}
        </Link>
    );
}

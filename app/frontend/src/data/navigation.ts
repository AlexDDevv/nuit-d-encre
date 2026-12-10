import {
    LuBookOpenText,
    LuFlag,
    LuLibraryBig,
    LuMessageCircleQuestion,
    LuNewspaper,
    LuShield,
    LuTrophy,
    LuUser,
} from "react-icons/lu";
import { FaFeatherPointed } from "react-icons/fa6";
import { LiaBalanceScaleSolid } from "react-icons/lia";
import { NavItem, User } from "@/types/types";

/**
 * Pages de la navigation : source unique de la sidebar (tablette, desktop)
 * et de la navigation mobile (onglets, panneau « Plus »).
 */
export const NAV = {
    books: {
        href: "/books",
        label: "Livres",
        icon: LuBookOpenText,
        ariaLabel: "Rechercher un livre",
    },
    authors: {
        href: "/authors",
        label: "Auteurs",
        icon: FaFeatherPointed,
        ariaLabel: "Rechercher un auteur",
        hint: "Plumes et signatures",
    },
    library: {
        href: "/library",
        label: "Bibliothèque",
        shortLabel: "Rayons",
        icon: LuLibraryBig,
        ariaLabel: "Accéder à sa bibliothèque",
    },
    feed: {
        href: "/fil",
        label: "Fil d'activité",
        shortLabel: "Fil",
        icon: LuNewspaper,
        ariaLabel: "Voir le fil d'activité",
    },
    leaderboard: {
        href: "/classement",
        label: "Classement",
        icon: LuTrophy,
        ariaLabel: "Voir le classement des lecteurs",
        hint: "Les plus assidus de la maison",
    },
    profile: {
        href: "/profil",
        label: "Profil",
        icon: LuUser,
        ariaLabel: "Accéder à son profil",
        hint: "Votre carnet et vos titres",
    },
    admin: {
        href: "/admin",
        label: "Admin",
        icon: LuShield,
        ariaLabel: "Accéder au panel admin",
        hint: "Les clés de la maison",
    },
    moderation: {
        href: "/admin#reports",
        label: "Modération",
        icon: LuFlag,
        ariaLabel: "Accéder à la file de modération",
        hint: "Les signalements à traiter",
    },
    about: {
        href: "/about",
        label: "À propos",
        icon: LuMessageCircleQuestion,
        ariaLabel: "À propos de Nuit d'Encre",
        hint: "L'histoire de la maison",
    },
    terms: {
        href: "/terms-of-use",
        label: "Mentions légales",
        icon: LiaBalanceScaleSolid,
        ariaLabel: "Mentions légales de Nuit d'Encre",
        hint: "Les petites lignes",
    },
} satisfies Record<string, NavItem>;

export const INFO_LINKS: NavItem[] = [NAV.about, NAV.terms];

/**
 * Espace membre : l'admin garde son profil derrière son avatar et voit à
 * sa place le panel d'administration ; le modérateur garde son profil et
 * reçoit la file de modération en plus.
 */
export function memberLinks(user: User | null): NavItem[] {
    if (!user) return [];
    if (user.role === "moderator") {
        return [NAV.feed, NAV.leaderboard, NAV.profile, NAV.moderation];
    }
    return [
        NAV.feed,
        NAV.leaderboard,
        user.role === "admin" ? NAV.admin : NAV.profile,
    ];
}

/** Vrai si `pathname` est `href` ou l'une de ses sous-pages. */
export function isOnPath(pathname: string, href: string): boolean {
    return pathname === href || pathname.startsWith(href + "/");
}

/**
 * Cible du bouton d'enregistrement : un auteur depuis la section Auteurs,
 * un livre partout ailleurs. `noun` complète le libellé (« Enregistrer un
 * livre », « Ajouter un auteur »).
 */
export function scribeTarget(pathname: string): {
    href: string;
    noun: string;
} {
    return isOnPath(pathname, "/authors")
        ? { href: "/authors/scribe", noun: "un auteur" }
        : { href: "/books/scribe", noun: "un livre" };
}

/** Vrai sur une page d'enregistrement (livre ou auteur). */
export function isScribePath(pathname: string): boolean {
    return pathname === "/books/scribe" || pathname === "/authors/scribe";
}

/** Connexion qui ramène ensuite sur `pathname`. */
export function loginHref(pathname: string): string {
    return `/connexion?redirect=${encodeURIComponent(pathname)}`;
}

/** Inscription qui ramène ensuite sur `pathname`. */
export function registerHref(pathname: string): string {
    return `/register?redirect=${encodeURIComponent(pathname)}`;
}

/**
 * Page où ramener le lecteur après connexion (paramètre `redirect`). Seul un
 * chemin du site est suivi : `//hôte` et `/\hôte` (que le navigateur lit
 * comme `//hôte`) mèneraient ailleurs. Sinon, le catalogue.
 */
export function redirectTarget(param: string | null): string {
    if (!param?.startsWith("/") || /^\/[/\\]/.test(param)) return "/books";
    return param;
}

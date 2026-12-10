/**
 * Seed de démonstration / test fonctionnel.
 *
 * Génère un jeu de données « léger » mais qui exerce TOUTES les fonctionnalités
 * de Nuit d'Encre :
 *  - comptes avec rôles variés (admin, modérateur, lecteur, nouveau venu),
 *    profils complets/partiels/vides, adresses vérifiées, niveaux & XP
 *    cohérents avec l'historique d'actions (UserActions), chaque action
 *    portant la cible et les métadonnées qu'écrit son resolver, et sa clé
 *    de déduplication (`xpKey`) écrite dans `xp_grant`,
 *  - auteurs complets et incomplets (hasIncompleteInfo),
 *  - catégories dont « Autre »,
 *  - livres complets et importés-incomplets (hasIncompleteBookInfo), tous les
 *    formats, plusieurs langues, avec/sans critiques, avec/sans recommandations,
 *  - bibliothèques perso couvrant tous les ReadingStatus (« abandonné » sans
 *    action), favoris ordonnés, deux bibliothèques partagées (Elise,
 *    Insomniaque), les autres privées,
 *  - dates de lecture relatives au jour du seed (heure de Paris, jamais
 *    dans le futur) : rien ne vieillit au changement d'année,
 *  - défis de lecture de l'année : en cours chez Elise (50-60 %), atteint
 *    chez Insomniaque (READING_GOAL_REACHED), privé chez Gaspard,
 *  - carnet de lecture : séances sur trois semaines (pages croissantes,
 *    notes courtes, longues ou absentes), relecture numérotée (Dune
 *    d'Elise, notes de la première lecture conservées), série de 7 jours
 *    jusqu'à aujourd'hui (READING_DAY, READING_STREAK), notes partagées
 *    (READING_NOTE_SHARED) et notes privées, dont une note « partagée » sur
 *    la bibliothèque privée de Marc qui ne doit apparaître nulle part,
 *  - Marc : six jours de lecture jusqu'à hier et aucune séance aujourd'hui,
 *    pour qu'une séance saisie le jour même montre +5 XP et la série,
 *  - classement mensuel rempli (actions datées du mois en cours),
 *  - critiques courtes et détaillées (bonus > 200 caractères), balises
 *    spoiler ||…|| dans des critiques et un commentaire,
 *  - votes d'utilité (jamais sur sa propre critique),
 *  - recommandations,
 *  - citations publiques, privée, avec spoiler, au plafond de longueur,
 *    likes croisés (jamais sur sa propre citation), dont une citation d'un
 *    compte effacé (anonymisée) ; la citation privée de ce compte disparaît,
 *  - abonnements entre utilisateurs (graphe de follows crédible, sans XP),
 *  - commentaires plats sous des critiques existantes (sans XP),
 *  - catalogue assez volumineux pour paginer (livres, auteurs, bibliothèque),
 *  - contenus extrêmes pour le responsive (titres, noms, bio, critiques,
 *    commentaires et notes de carnet très longs, mot insécable),
 *  - bannières de site (une active, les autres en historique),
 *  - compte Google sans mot de passe (bibliothèque entièrement privée),
 *  - compte supprimé via `eraseUserAccount` (contributions anonymisées).
 *
 * Les dates dépendent du jour du lancement : relancer le seed le jour des
 * captures d'écran, sinon « aujourd'hui » et « hier » ne correspondent plus.
 *
 * ⚠️ Destructif : vide toutes les tables métier (sauf `title`) avant insertion.
 * L'admin défini dans `.env` (ADMIN_*) est recréé en fin de seed.
 *
 * Mot de passe des comptes de test : variable d'environnement `SEED_PASSWORD`,
 * obligatoire partout (aucun défaut versionné) : sans elle le script s'arrête
 * avant de toucher à la base.
 *
 * La préprod tourne aussi en `NODE_ENV=production` (cookie `secure`). Pour
 * qu'une commande lancée dans le mauvais conteneur ne vide pas la vraie base,
 * le seed exige en plus `ALLOW_DESTRUCTIVE_SEED=true`, posée sur l'app de
 * préprod seulement : l'oublier sur la prod est sans danger.
 *
 * Lancement :
 *  - dev : `pnpm seed:db` (ou `docker compose exec back pnpm seed:db`)
 *  - prod (conteneur compilé, sans ts-node) : `node dist/scripts/seed-database.js`
 */

import "reflect-metadata";
import "dotenv/config";

import { dataSource } from "../database/config/datasource";
import { User } from "../database/entities/user/user";
import { Author } from "../database/entities/author/author";
import { Category } from "../database/entities/category/category";
import { Book } from "../database/entities/book/book";
import { UserBook } from "../database/entities/user/user-book";
import { BookReview } from "../database/entities/book/bookReview";
import { BookReviewVote } from "../database/entities/book/bookReviewVote";
import { BookReviewComment } from "../database/entities/book/bookReviewComment";
import { Report } from "../database/entities/moderation/report";
import { BookRecommendation } from "../database/entities/book/bookRecommendation";
import { UserFollow } from "../database/entities/user/user-follow";
import { UserActions } from "../database/entities/user/user-actions";
import { XpGrant } from "../database/entities/user/xp-grant";
import { ReadingSession } from "../database/entities/user/reading-session";
import { ReadingGoal } from "../database/entities/gamification/reading-goal";
import { addDays, parisToday, parisYear } from "../utils/paris-date";
import { readingGoalXp } from "../services/gamification/reading-goal-service";
import {
    STREAK_LENGTH,
    streakMilestoneDays,
} from "../services/reading/reading-streak";
import { xpKeys } from "../utils/xp-keys";
import { SiteBanner } from "../database/entities/banner/site-banner";
import { register } from "../services/auth-service";
import { Quote } from "../database/entities/book/quote";
import { QuoteLike } from "../database/entities/book/quote-like";
import { BookList } from "../database/entities/book/book-list";
import { BookListItem } from "../database/entities/book/book-list-item";
import { PUBLICATION_MIN_ITEMS } from "../services/bookLists/book-list-publication";
import { eraseUserAccount } from "../services/rgpd/erasure-service";
import { seedTitles } from "./seed-titles";
import { createAdmin } from "./create-admin";
import { addUserXP } from "../services/grind/user-xp-service";
import { ActionXPMap } from "../utils/actionsXpMap";
import {
    BannerAudience,
    BannerVariant,
    Roles,
    UserRole,
    ReadingStatus,
    UserActionType,
} from "../types/types";

import { BookFormat } from "../types/book";
// ---------------------------------------------------------------------------
// Données déclaratives (référencées par clés)
// ---------------------------------------------------------------------------

// Mot de passe commun aux comptes de test. Pas de défaut versionné : un mot de
// passe public finirait sur un compte admin de démo.
function requireSeedPassword(): string {
    const password = process.env.SEED_PASSWORD;
    if (!password) {
        throw new Error(
            "SEED_PASSWORD est obligatoire : définissez-la dans app/backend/.env.",
        );
    }
    return password;
}

const PASSWORD = requireSeedPassword();

if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_DESTRUCTIVE_SEED !== "true"
) {
    throw new Error(
        "Seed refusé : ALLOW_DESTRUCTIVE_SEED=true est requis en production (préprod uniquement).",
    );
}

// Livre « populaire » qui recevra une masse de critiques (test de pagination,
// page = 10 critiques côté resolver).
const POPULAR_BOOK_KEY = "1984";
// Nombre de lecteurs « figurants » qui critiquent le livre populaire.
const FILLER_REVIEWERS = 26;

type UserSeed = {
    key: string;
    email: string;
    userName: string;
    role: UserRole;
    avatar?: string;
    banner?: string;
    bio?: string;
    // Compte Google pur : pas de mot de passe, connexion impossible en local.
    googleId?: string;
    // Bibliothèque partagée sur le profil (privée par défaut).
    isLibraryPublic?: boolean;
};

const usersData: UserSeed[] = [
    {
        key: "admin",
        email: "admin@nuitdencre.test",
        userName: "Archiviste",
        role: Roles.Admin,
        avatar: "https://i.pravatar.cc/300?img=12",
        banner: "https://picsum.photos/seed/admin-banner/1200/320",
        bio: "Gardien des collections de la Nuit d'Encre. J'archive, je classe, je veille.",
    },
    {
        key: "elise",
        email: "elise@nuitdencre.test",
        userName: "EliseLit",
        role: Roles.User,
        isLibraryPublic: true,
        avatar: "https://i.pravatar.cc/300?img=45",
        banner: "https://picsum.photos/seed/elise-banner/1200/320",
        bio: "Dévoreuse de science-fiction et de classiques. Toujours un marque-page à portée.",
    },
    {
        key: "marc",
        email: "marc@nuitdencre.test",
        userName: "MarcModere",
        role: Roles.Moderator,
        // profil partiel : bio seule, ni avatar ni bannière
        bio: "Modérateur du soir. J'aime les polars qui ne se laissent pas deviner.",
    },
    {
        key: "nora",
        email: "nora@nuitdencre.test",
        userName: "NoraNouvelle",
        role: Roles.User,
        // nouveau venu : aucun profil, aucune bibliothèque, niveau 1 / 0 XP
    },
    {
        key: "insomniaque",
        email: "insomniaque@nuitdencre.test",
        // cas limite responsive : pseudo long, bio à 300 caractères (max)
        userName: "Bibliothécaire_Insomniaque_des_Grands_Boulevards",
        role: Roles.User,
        // seconde bibliothèque partagée : son carnet se lit depuis le fil
        isLibraryPublic: true,
        avatar: "https://i.pravatar.cc/300?img=32",
        banner: "https://picsum.photos/seed/insomniaque-banner/1600/400",
        bio: "Je lis la nuit, je relis à l'aube et je note tout dans des carnets qui débordent des étagères. Amatrice de sommes interminables, de notes de bas de page et de digressions, je laisse des critiques beaucoup trop longues. Si vous cherchez un avis concis, passez votre chemin : ici on prend son temps.",
    },
    {
        key: "gaspard",
        email: "gaspard.google@nuitdencre.test",
        userName: "Gaspard",
        role: Roles.User,
        avatar: "https://i.pravatar.cc/300?img=68",
        googleId: "seed-google-000000000001",
        // compte Google pur, bibliothèque entièrement privée, ni bio ni bannière
    },
];

type AuthorSeed = {
    key: string;
    firstname: string;
    lastname: string;
    birthDate?: string;
    nationality?: string;
    biography?: string;
    wikipediaUrl?: string;
    officialWebsite?: string;
    creator: string;
};

const authorsData: AuthorSeed[] = [
    {
        key: "exupery",
        firstname: "Antoine de",
        lastname: "Saint-Exupéry",
        birthDate: "1900-06-29",
        nationality: "fr",
        biography:
            "Écrivain, poète et aviateur français, auteur du Petit Prince, l'un des livres les plus lus au monde.",
        wikipediaUrl:
            "https://fr.wikipedia.org/wiki/Antoine_de_Saint-Exup%C3%A9ry",
        creator: "admin",
    },
    {
        key: "orwell",
        firstname: "George",
        lastname: "Orwell",
        birthDate: "1903-06-25",
        nationality: "en",
        biography:
            "Écrivain et journaliste britannique, célèbre pour 1984 et La Ferme des animaux, critiques du totalitarisme.",
        wikipediaUrl: "https://fr.wikipedia.org/wiki/George_Orwell",
        creator: "elise",
    },
    {
        key: "herbert",
        firstname: "Frank",
        lastname: "Herbert",
        birthDate: "1920-10-08",
        nationality: "us",
        biography:
            "Auteur américain de science-fiction, créateur du cycle de Dune, fresque écologique et politique.",
        wikipediaUrl: "https://fr.wikipedia.org/wiki/Frank_Herbert",
        creator: "elise",
    },
    {
        key: "shelley",
        firstname: "Mary",
        lastname: "Shelley",
        birthDate: "1797-08-30",
        nationality: "en",
        biography:
            "Romancière britannique, pionnière de la science-fiction avec Frankenstein, écrit à seulement dix-huit ans.",
        wikipediaUrl: "https://fr.wikipedia.org/wiki/Mary_Shelley",
        creator: "marc",
    },
    {
        key: "tolkien",
        firstname: "J.R.R.",
        lastname: "Tolkien",
        birthDate: "1892-01-03",
        nationality: "en",
        biography:
            "Écrivain et philologue britannique, père de la fantasy moderne avec Le Seigneur des Anneaux et Le Hobbit.",
        wikipediaUrl: "https://fr.wikipedia.org/wiki/J._R._R._Tolkien",
        officialWebsite: "https://www.tolkienestate.com/",
        creator: "admin",
    },
    {
        key: "christie",
        firstname: "Agatha",
        lastname: "Christie",
        birthDate: "1890-09-15",
        nationality: "en",
        biography:
            "Romancière britannique, reine du roman policier, créatrice d'Hercule Poirot et de Miss Marple.",
        wikipediaUrl: "https://fr.wikipedia.org/wiki/Agatha_Christie",
        creator: "marc",
    },
    {
        key: "hugo",
        firstname: "Victor",
        lastname: "Hugo",
        birthDate: "1802-02-26",
        nationality: "fr",
        biography:
            "Géant des lettres françaises, poète, dramaturge et romancier, auteur des Misérables et de Notre-Dame de Paris.",
        wikipediaUrl: "https://fr.wikipedia.org/wiki/Victor_Hugo",
        creator: "admin",
    },
    {
        key: "murakami",
        firstname: "Haruki",
        lastname: "Murakami",
        // partiellement incomplet : biographie présente mais ni date, ni nationalité, ni wikipedia
        biography:
            "Romancier japonais contemporain, mêlant réalisme et onirisme dans une œuvre traduite dans le monde entier.",
        creator: "elise",
    },
    {
        key: "montclair",
        firstname: "Elva",
        lastname: "Montclair",
        // Autrice fictive des livres importés du seed, fiche volontairement
        // vide : aucun champ optionnel renseigné (fiche à compléter).
        creator: "marc",
    },

    // --- Volume (pagination de la page Auteurs : 12 par page) ---------------
    ...(
        [
            [
                "camus",
                "Albert",
                "Camus",
                "1913-11-07",
                "fr",
                "Romancier, essayiste et dramaturge français, prix Nobel de littérature 1957, penseur de l'absurde et de la révolte.",
                "Albert_Camus",
                "admin",
            ],
            [
                "zola",
                "Émile",
                "Zola",
                "1840-04-02",
                "fr",
                "Chef de file du naturalisme, auteur des vingt romans des Rougon-Macquart et figure de l'affaire Dreyfus.",
                "%C3%89mile_Zola",
                "admin",
            ],
            [
                "verne",
                "Jules",
                "Verne",
                "1828-02-08",
                "fr",
                "Pionnier du roman d'aventures scientifiques, auteur des Voyages extraordinaires.",
                "Jules_Verne",
                "elise",
            ],
            [
                "asimov",
                "Isaac",
                "Asimov",
                "1920-01-02",
                "us",
                "Biochimiste et écrivain américain, maître de l'âge d'or de la science-fiction, père des lois de la robotique.",
                "Isaac_Asimov",
                "elise",
            ],
            [
                "leguin",
                "Ursula K.",
                "Le Guin",
                "1929-10-21",
                "us",
                "Autrice américaine de science-fiction et de fantasy, créatrice de Terremer et de l'Ekumen.",
                "Ursula_K._Le_Guin",
                "elise",
            ],
            [
                "simenon",
                "Georges",
                "Simenon",
                "1903-02-13",
                "be",
                "Romancier belge prolifique, créateur du commissaire Maigret.",
                "Georges_Simenon",
                "marc",
            ],
            [
                "yourcenar",
                "Marguerite",
                "Yourcenar",
                "1903-06-08",
                "fr",
                "Romancière et essayiste, première femme élue à l'Académie française.",
                "Marguerite_Yourcenar",
                "admin",
            ],
            [
                "pratchett",
                "Terry",
                "Pratchett",
                "1948-04-28",
                "en",
                "Romancier britannique, auteur satirique des Annales du Disque-monde.",
                "Terry_Pratchett",
                "insomniaque",
            ],
            [
                "atwood",
                "Margaret",
                "Atwood",
                "1939-11-18",
                "ca",
                "Romancière et poétesse canadienne, autrice de La Servante écarlate.",
                "Margaret_Atwood",
                "elise",
            ],
            [
                "dumas",
                "Alexandre",
                "Dumas",
                "1802-07-24",
                "fr",
                "Romancier et dramaturge, maître du roman historique et feuilletonesque.",
                "Alexandre_Dumas",
                "admin",
            ],
            [
                "beauvoir",
                "Simone de",
                "Beauvoir",
                "1908-01-09",
                "fr",
                "Philosophe, romancière et essayiste, figure majeure de l'existentialisme et du féminisme.",
                "Simone_de_Beauvoir",
                "insomniaque",
            ],
            [
                "maupassant",
                "Guy de",
                "Maupassant",
                "1850-08-05",
                "fr",
                "Nouvelliste et romancier, maître du récit court, du réalisme normand au fantastique de la folie.",
                "Guy_de_Maupassant",
                "admin",
            ],
            [
                "poe",
                "Edgar Allan",
                "Poe",
                "1809-01-19",
                "us",
                "Poète et conteur américain, père du récit policier moderne et maître du fantastique macabre.",
                "Edgar_Allan_Poe",
                "insomniaque",
            ],
            [
                "stoker",
                "Bram",
                "Stoker",
                "1847-11-08",
                "ie",
                "Romancier irlandais, créateur de Dracula, roman épistolaire fondateur du mythe vampirique.",
                "Bram_Stoker",
                "marc",
            ],
            [
                "hobb",
                "Robin",
                "Hobb",
                "1952-03-05",
                "us",
                "Romancière américaine de fantasy, autrice du cycle de L'Assassin royal et des Royaumes des Six-Duchés.",
                "Robin_Hobb",
                "elise",
            ],
            [
                "vargas",
                "Fred",
                "Vargas",
                "1957-06-07",
                "fr",
                "Romancière et archéozoologue française, autrice des enquêtes du commissaire Adamsberg.",
                "Fred_Vargas",
                "admin",
            ],
        ] as const
    ).map(
        ([
            key,
            firstname,
            lastname,
            birthDate,
            nationality,
            biography,
            wiki,
            creator,
        ]): AuthorSeed => ({
            key,
            firstname,
            lastname,
            birthDate,
            nationality,
            biography,
            wikipediaUrl: `https://fr.wikipedia.org/wiki/${wiki}`,
            creator,
        }),
    ),

    // --- Cas limite responsive : noms très longs, biographie fleuve ---------
    {
        key: "longname",
        firstname: "Anne-Marie Clémentine Joséphine",
        lastname: "de La Tour-d'Auvergne-Montmorency-Laval",
        birthDate: "1954-03-21",
        nationality: "ch",
        biography: [
            "Bibliothécaire de formation, archiviste par vocation et romancière par accident, elle a passé trente ans à classer les fonds oubliés des bibliothèques municipales de Suisse romande avant de publier, sur le tard, une série de chroniques dont la longueur des titres est devenue une marque de fabrique.",
            "Son œuvre, volontiers digressive, mêle souvenirs de lecture, inventaires imaginaires et portraits de lecteurs de passage. Chaque volume s'ouvre sur une liste d'objets trouvés entre les pages des livres rendus : tickets de métro, fleurs séchées, lettres jamais envoyées.",
            "Traduite dans une dizaine de langues, elle refuse toute interview et ne répond qu'au courrier manuscrit, qu'elle archive évidemment avec le plus grand soin.",
        ].join("\n\n"),
        wikipediaUrl: "https://fr.wikipedia.org/wiki/Biblioth%C3%A9caire",
        officialWebsite:
            "https://www.chroniques-crepusculaires-de-la-bibliothecaire-insomniaque.example.org/",
        creator: "insomniaque",
    },
];

type BookSeed = {
    key: string;
    title: string;
    author: string;
    category: string;
    isbn13: string;
    pageCount: number;
    publishedYear: number;
    language: string;
    publisher: string;
    format: BookFormat;
    summary: string;
    cover: boolean; // si vrai, couverture Open Library dérivée de l'ISBN
    coverUrl?: string; // couverture explicite (prioritaire sur `cover`)
    isImported: boolean;
    creator: string;
    // Exclu du parcours du doyen : garde un livre sans critique ni recommandation.
    untouched?: boolean;
};

const IMPORT_SUMMARY = "Importé depuis une source externe.";

// ISBN-13 fictif mais valide (clé de contrôle calculée), préfixe 979-10-9.
const fakeIsbn13 = (seq: number) => {
    const base = `9791090${String(seq).padStart(5, "0")}`;
    const sum = [...base].reduce(
        (acc, digit, i) => acc + Number(digit) * (i % 2 === 0 ? 1 : 3),
        0,
    );
    return `${base}${(10 - (sum % 10)) % 10}`;
};

// Couverture de substitution stable pour les livres de volume.
const placeholderCover = (key: string) =>
    `https://picsum.photos/seed/nde-${key}/400/600`;

const booksData: BookSeed[] = [
    // --- Livres complets -----------------------------------------------------
    {
        key: "petitprince",
        title: "Le Petit Prince",
        author: "exupery",
        category: "Roman",
        isbn13: "9782070612758",
        pageCount: 96,
        publishedYear: 1943,
        language: "fr",
        publisher: "Gallimard",
        format: "pocket",
        summary:
            "Un aviateur échoué dans le désert rencontre un petit prince venu d'une autre planète. Un conte poétique sur l'enfance, l'amitié et l'essentiel qui est invisible pour les yeux.",
        cover: true,
        isImported: false,
        creator: "admin",
    },
    {
        key: "1984",
        title: "1984",
        author: "orwell",
        category: "Science-Fiction",
        isbn13: "9780451524935",
        pageCount: 328,
        publishedYear: 1949,
        language: "en",
        publisher: "Signet Classics",
        format: "paperback",
        summary:
            "Dans une société de surveillance totale dirigée par Big Brother, Winston Smith tente de préserver sa liberté de penser. Une dystopie devenue référence absolue.",
        cover: true,
        isImported: false,
        creator: "elise",
    },
    {
        key: "dune",
        title: "Dune",
        author: "herbert",
        category: "Science-Fiction",
        isbn13: "9780441013593",
        pageCount: 412,
        publishedYear: 1965,
        language: "en",
        publisher: "Ace",
        format: "hardcover",
        summary:
            "Sur la planète désertique Arrakis, seule source de l'épice convoitée, le jeune Paul Atreides devient le pivot d'une lutte de pouvoir interstellaire.",
        cover: true,
        isImported: false,
        creator: "elise",
    },
    {
        key: "frankenstein",
        title: "Frankenstein",
        author: "shelley",
        category: "Fantastique",
        isbn13: "9780486282114",
        pageCount: 166,
        publishedYear: 1818,
        language: "en",
        publisher: "Dover Publications",
        format: "large",
        summary:
            "Le savant Victor Frankenstein donne vie à une créature qu'il abandonne aussitôt. Récit fondateur sur la responsabilité de la science et la solitude.",
        cover: true,
        isImported: false,
        creator: "marc",
    },
    {
        key: "lotr",
        title: "Le Seigneur des Anneaux",
        author: "tolkien",
        category: "Fantasy",
        isbn13: "9780544003415",
        pageCount: 1178,
        publishedYear: 1954,
        language: "en",
        publisher: "Mariner Books",
        format: "hardcover",
        summary:
            "Le hobbit Frodon hérite d'un anneau de pouvoir qu'il doit détruire au cœur du Mordor. L'épopée fondatrice de la fantasy moderne.",
        cover: true,
        isImported: false,
        creator: "admin",
    },
    {
        key: "orient",
        title: "Le Crime de l'Orient-Express",
        author: "christie",
        category: "Policier",
        isbn13: "9780062693662",
        pageCount: 274,
        publishedYear: 1934,
        language: "en",
        publisher: "William Morrow",
        format: "pocket",
        summary:
            "Bloqué par la neige, l'Orient-Express devient le théâtre d'un meurtre. Hercule Poirot doit démasquer un coupable parmi des passagers tous suspects.",
        cover: true,
        isImported: false,
        creator: "marc",
    },
    {
        key: "kafka",
        title: "Kafka sur le rivage",
        author: "murakami",
        category: "Roman",
        isbn13: "9782264043498",
        pageCount: 618,
        publishedYear: 2002,
        language: "fr",
        publisher: "10/18",
        format: "paperback",
        summary:
            "Deux trajectoires s'entrelacent : un adolescent en fuite et un vieil homme qui parle aux chats. Un roman onirique où le réel se dérobe.",
        cover: true,
        isImported: false,
        creator: "elise",
    },
    {
        key: "ferme",
        title: "La Ferme des animaux",
        author: "orwell",
        category: "Roman",
        isbn13: "9780451526342",
        pageCount: 112,
        publishedYear: 1945,
        language: "fr",
        publisher: "Folio",
        format: "pocket",
        // livre sans aucune critique ni recommandation : teste les états vides
        summary:
            "Les animaux d'une ferme se révoltent contre les humains pour instaurer l'égalité. Mais la révolution dérive peu à peu vers une nouvelle tyrannie.",
        cover: true,
        isImported: false,
        creator: "admin",
        untouched: true,
    },
    {
        key: "miserables",
        title: "Les Misérables",
        author: "hugo",
        category: "Roman",
        isbn13: "9782253096337",
        pageCount: 1664,
        publishedYear: 1862,
        language: "fr",
        publisher: "Le Livre de Poche",
        format: "hardcover",
        summary:
            "De Jean Valjean à Cosette, une fresque sur la misère, la justice et la rédemption dans la France du XIXe siècle.",
        cover: true,
        isImported: false,
        creator: "admin",
    },

    // --- Livres importés / incomplets ---------------------------------------
    {
        key: "import_full_incomplete",
        title: "El Misterio Importado",
        author: "montclair",
        category: "Autre",
        isbn13: "9990000000017",
        pageCount: 0, // incomplet : pageCount 0
        publishedYear: 2010,
        language: "es",
        publisher: "Editorial Desconocida",
        format: "paperback",
        summary: IMPORT_SUMMARY, // incomplet : résumé importé par défaut
        cover: false, // incomplet : pas de couverture
        isImported: true,
        creator: "marc",
    },
    {
        key: "import_cat_autre",
        title: "Das Unvollständige Buch",
        author: "montclair",
        category: "Autre", // incomplet : catégorie « Autre »
        isbn13: "9990000000024",
        pageCount: 240, // pages renseignées…
        publishedYear: 2015,
        language: "de",
        publisher: "Unbekannter Verlag",
        format: "semi_pocket",
        summary:
            "Un livre importé dont seul le rangement en catégorie « Autre » reste à corriger.",
        // …et couverture présente : incomplet uniquement par la catégorie.
        // ISBN fictif, inconnu d'Open Library : image de remplacement.
        cover: true,
        coverUrl: placeholderCover("unvollstandig"),
        isImported: true,
        creator: "elise",
    },
    {
        key: "import_no_cover",
        title: "Racconto Senza Copertina",
        author: "murakami",
        category: "Roman",
        isbn13: "9990000000031",
        pageCount: 180,
        publishedYear: 2018,
        language: "it",
        publisher: "Casa Editrice Notturna",
        format: "pocket",
        summary:
            "Un récit importé complet en tout point, sauf sa couverture toujours manquante.",
        cover: false, // incomplet uniquement par l'absence de couverture
        isImported: true,
        creator: "elise",
    },

    // --- Volume (pagination de l'accueil : 12 livres par page) --------------
    // [clé, titre, auteur, catégorie, année, pages, éditeur, format, résumé, créateur, untouched]
    ...(
        [
            [
                "etranger",
                "L'Étranger",
                "camus",
                "Roman",
                1942,
                184,
                "Gallimard",
                "pocket",
                "Meursault, employé de bureau à Alger, tue un homme sur une plage écrasée de soleil. Son procès devient celui de son indifférence.",
                "admin",
                false,
            ],
            [
                "peste",
                "La Peste",
                "camus",
                "Roman",
                1947,
                352,
                "Folio",
                "pocket",
                "Une épidémie de peste met Oran en quarantaine. Le docteur Rieux et quelques hommes résistent au fléau, chacun à sa manière.",
                "admin",
                false,
            ],
            [
                "sisyphe",
                "Le Mythe de Sisyphe",
                "camus",
                "Essai",
                1942,
                187,
                "Folio",
                "pocket",
                "Essai sur l'absurde : faut-il que la vie ait un sens pour être vécue ? Il faut imaginer Sisyphe heureux.",
                "insomniaque",
                false,
            ],
            [
                "germinal",
                "Germinal",
                "zola",
                "Roman",
                1885,
                592,
                "Le Livre de Poche",
                "pocket",
                "Étienne Lantier arrive dans le bassin minier du Nord et prend la tête d'une grève qui tourne à la tragédie.",
                "admin",
                false,
            ],
            [
                "assommoir",
                "L'Assommoir",
                "zola",
                "Roman",
                1877,
                576,
                "Folio",
                "paperback",
                "Gervaise, blanchisseuse courageuse, voit sa vie emportée par l'alcool et la misère du Paris ouvrier.",
                "admin",
                false,
            ],
            [
                "vingtmille",
                "Vingt mille lieues sous les mers",
                "verne",
                "Science-Fiction",
                1870,
                512,
                "Hetzel",
                "hardcover",
                "Le professeur Aronnax est fait prisonnier à bord du Nautilus, le sous-marin du mystérieux capitaine Nemo.",
                "elise",
                false,
            ],
            [
                "tourdumonde",
                "Le Tour du monde en quatre-vingts jours",
                "verne",
                "Roman",
                1872,
                320,
                "Le Livre de Poche",
                "pocket",
                "Phileas Fogg parie sa fortune qu'il bouclera le tour du globe en quatre-vingts jours, flanqué de son valet Passepartout.",
                "elise",
                false,
            ],
            [
                "terrelune",
                "De la Terre à la Lune",
                "verne",
                "Science-Fiction",
                1865,
                288,
                "Folio",
                "ebook",
                "Les membres du Gun-Club de Baltimore décident d'envoyer un obus habité vers la Lune.",
                "elise",
                true,
            ],
            [
                "fondation",
                "Fondation",
                "asimov",
                "Science-Fiction",
                1951,
                416,
                "Folio SF",
                "pocket",
                "Le mathématicien Hari Seldon prédit la chute de l'Empire galactique et fonde une communauté chargée d'abréger l'âge des ténèbres.",
                "elise",
                false,
            ],
            [
                "robots",
                "Les Robots",
                "asimov",
                "Science-Fiction",
                1950,
                320,
                "J'ai lu",
                "pocket",
                "Neuf nouvelles explorant les paradoxes des trois lois de la robotique à travers la carrière de la robopsychologue Susan Calvin.",
                "elise",
                false,
            ],
            [
                "terremer",
                "Le Sorcier de Terremer",
                "leguin",
                "Fantasy",
                1968,
                256,
                "Le Livre de Poche",
                "pocket",
                "Le jeune Ged, doué pour la magie, libère par orgueil une ombre qu'il devra pourchasser jusqu'aux confins de l'archipel.",
                "elise",
                false,
            ],
            [
                "maingauche",
                "La Main gauche de la nuit",
                "leguin",
                "Science-Fiction",
                1969,
                352,
                "Robert Laffont",
                "paperback",
                "Un envoyé terrien sur la planète glacée Nivôse doit comprendre une société où le genre n'est pas fixe.",
                "insomniaque",
                false,
            ],
            [
                "pietr",
                "Pietr-le-Letton",
                "simenon",
                "Policier",
                1931,
                190,
                "Le Livre de Poche",
                "pocket",
                "La première enquête du commissaire Maigret, sur la piste d'un escroc international insaisissable.",
                "marc",
                false,
            ],
            [
                "clochard",
                "Maigret et le Clochard",
                "simenon",
                "Policier",
                1963,
                180,
                "Presses de la Cité",
                "paperback",
                "Un clochard est repêché dans la Seine après une agression. Maigret s'intéresse à cet ancien médecin devenu vagabond.",
                "marc",
                true,
            ],
            [
                "hadrien",
                "Mémoires d'Hadrien",
                "yourcenar",
                "Roman",
                1951,
                364,
                "Gallimard",
                "paperback",
                "Au soir de sa vie, l'empereur Hadrien écrit à son successeur Marc Aurèle une longue lettre sur le pouvoir, l'amour et la mort.",
                "admin",
                false,
            ],
            [
                "huitiemecouleur",
                "La Huitième Couleur",
                "pratchett",
                "Fantasy",
                1983,
                288,
                "Pocket",
                "pocket",
                "Rincevent, mage raté, doit escorter Deuxfleurs, premier touriste du Disque-monde, à travers mille catastrophes.",
                "insomniaque",
                false,
            ],
            [
                "mortimer",
                "Mortimer",
                "pratchett",
                "Fantasy",
                1987,
                320,
                "Pocket",
                "pocket",
                "La Mort prend un apprenti, Mortimer, qui s'empresse de tout dérégler en sauvant une princesse promise au trépas.",
                "insomniaque",
                false,
            ],
            [
                "servante",
                "La Servante écarlate",
                "atwood",
                "Science-Fiction",
                1985,
                512,
                "Robert Laffont",
                "paperback",
                "Dans la république théocratique de Galaad, Defred est une servante vouée à la reproduction. Elle se souvient d'avant.",
                "elise",
                false,
            ],
            [
                "mousquetaires",
                "Les Trois Mousquetaires",
                "dumas",
                "Roman",
                1844,
                896,
                "Folio",
                "pocket",
                "Le jeune d'Artagnan monte à Paris et se lie à Athos, Porthos et Aramis au service du roi contre les intrigues de Richelieu.",
                "admin",
                false,
            ],
            [
                "montecristo",
                "Le Comte de Monte-Cristo",
                "dumas",
                "Roman",
                1844,
                1504,
                "Le Livre de Poche",
                "hardcover",
                "Trahi et emprisonné au château d'If, Edmond Dantès s'évade et prépare une vengeance patiente et implacable.",
                "admin",
                false,
            ],
            [
                "deuxiemesexe",
                "Le Deuxième Sexe",
                "beauvoir",
                "Essai",
                1949,
                1000,
                "Gallimard",
                "paperback",
                "« On ne naît pas femme : on le devient. » Une analyse fondatrice de la condition féminine.",
                "insomniaque",
                false,
            ],
            [
                "jeunefille",
                "Mémoires d'une jeune fille rangée",
                "beauvoir",
                "Essai",
                1958,
                480,
                "Folio",
                "pocket",
                "Premier volet autobiographique : l'enfance bourgeoise et l'émancipation intellectuelle de la jeune Simone.",
                "insomniaque",
                true,
            ],
            [
                "nil",
                "Mort sur le Nil",
                "christie",
                "Policier",
                1937,
                352,
                "Le Livre de Poche",
                "pocket",
                "Une riche héritière est assassinée lors d'une croisière sur le Nil. Hercule Poirot est à bord.",
                "marc",
                false,
            ],
            [
                "ackroyd",
                "Le Meurtre de Roger Ackroyd",
                "christie",
                "Policier",
                1926,
                312,
                "Le Livre de Poche",
                "pocket",
                "Dans un paisible village anglais, un notable est poignardé. Le dénouement a fait scandale à sa parution.",
                "marc",
                false,
            ],
            [
                "notredame",
                "Notre-Dame de Paris",
                "hugo",
                "Roman",
                1831,
                940,
                "Folio",
                "pocket",
                "Autour de la cathédrale, le destin tragique d'Esmeralda, de Quasimodo et de l'archidiacre Frollo.",
                "admin",
                false,
            ],
            [
                "hobbit",
                "Le Hobbit",
                "tolkien",
                "Fantasy",
                1937,
                400,
                "Le Livre de Poche",
                "pocket",
                "Bilbon Sacquet, hobbit casanier, est entraîné par Gandalf et treize nains dans la reconquête d'un trésor gardé par un dragon.",
                "admin",
                false,
            ],
            [
                "messie",
                "Le Messie de Dune",
                "herbert",
                "Science-Fiction",
                1969,
                336,
                "Pocket",
                "pocket",
                "Douze ans après sa victoire, Paul Atréides règne sur un empire que son propre culte menace de consumer.",
                "elise",
                false,
            ],
            [
                "1q84",
                "1Q84",
                "murakami",
                "Roman",
                2009,
                560,
                "10/18",
                "paperback",
                "Tokyo, 1984. Aomamé et Tengo glissent dans un monde parallèle éclairé par deux lunes.",
                "elise",
                false,
            ],
            [
                "horla",
                "Le Horla",
                "maupassant",
                "Fantastique",
                1887,
                96,
                "Folio",
                "pocket",
                "Le journal d'un homme persuadé qu'un être invisible boit son eau et lui vole sa volonté. La folie, vue de l'intérieur.",
                "admin",
                false,
            ],
            [
                "contesnuit",
                "Contes de la bécasse",
                "maupassant",
                "Roman",
                1883,
                224,
                "Le Livre de Poche",
                "pocket",
                "Des récits de chasse, de campagne normande et de petites cruautés humaines, racontés au coin du feu.",
                "admin",
                false,
            ],
            [
                "histoiresextra",
                "Histoires extraordinaires",
                "poe",
                "Fantastique",
                1856,
                384,
                "Folio",
                "pocket",
                "Meurtres de la rue Morgue, Scarabée d'or, Puits et le Pendule : les nouvelles de Poe traduites par Baudelaire.",
                "insomniaque",
                false,
            ],
            [
                "gordonpym",
                "Les Aventures d'Arthur Gordon Pym",
                "poe",
                "Fantastique",
                1838,
                320,
                "Gallimard",
                "paperback",
                "Un jeune passager clandestin dérive vers le pôle Sud, de mutineries en naufrages, jusqu'au blanc absolu.",
                "insomniaque",
                false,
            ],
            [
                "dracula",
                "Dracula",
                "stoker",
                "Fantastique",
                1897,
                640,
                "J'ai Lu",
                "pocket",
                "Le clerc de notaire Jonathan Harker se rend en Transylvanie chez un comte qui ne se reflète pas dans les miroirs.",
                "marc",
                false,
            ],
            [
                "apprentiassassin",
                "L'Apprenti assassin",
                "hobb",
                "Fantasy",
                1995,
                416,
                "Pygmalion",
                "paperback",
                "FitzChevalerie, bâtard royal, est formé en secret à l'art de tuer pour le compte de son grand-père le roi.",
                "elise",
                false,
            ],
            [
                "assassinroi",
                "L'Assassin du roi",
                "hobb",
                "Fantasy",
                1996,
                448,
                "Pygmalion",
                "paperback",
                "Fitz, de retour à Castelcerf, apprend que l'ennemi le plus dangereux siège peut-être à la table royale.",
                "elise",
                false,
            ],
            [
                "cerclesbleus",
                "L'Homme aux cercles bleus",
                "vargas",
                "Policier",
                1991,
                224,
                "J'ai Lu",
                "pocket",
                "Des cercles à la craie apparaissent la nuit dans Paris autour d'objets sans valeur, jusqu'au jour où l'un entoure un corps.",
                "admin",
                false,
            ],
            [
                "parsvite",
                "Pars vite et reviens tard",
                "vargas",
                "Policier",
                2001,
                352,
                "J'ai Lu",
                "pocket",
                "Des 4 inversés peints sur des portes parisiennes, et la peur de la peste qui revient. Adamsberg enquête.",
                "admin",
                false,
            ],
            [
                "hommeenvers",
                "L'Homme à l'envers",
                "vargas",
                "Policier",
                1999,
                320,
                "J'ai Lu",
                "pocket",
                "Dans le Mercantour, un loup égorge des brebis, puis une éleveuse. Adamsberg descend des Alpes à Paris et retour.",
                "marc",
                false,
            ],
        ] as const
    ).map(
        (
            [
                key,
                title,
                author,
                category,
                publishedYear,
                pageCount,
                publisher,
                format,
                summary,
                creator,
                untouched,
            ],
            i,
        ): BookSeed => ({
            key,
            title,
            author,
            category,
            isbn13: fakeIsbn13(i + 1),
            pageCount,
            publishedYear,
            language: "fr",
            publisher,
            format,
            summary,
            cover: false,
            coverUrl: placeholderCover(key),
            isImported: false,
            creator,
            untouched,
        }),
    ),

    // --- Cas limite responsive : titre, éditeur et résumé très longs --------
    {
        key: "longtitle",
        title: "Chroniques crépusculaires d'une bibliothécaire insomniaque qui archivait les rêves oubliés des lecteurs de passage entre deux averses sur les quais de la Seine, tome premier : l'encre et la nuit",
        author: "longname",
        category:
            "Littérature de l'imaginaire, récits d'anticipation et autres contrées oniriques",
        isbn13: fakeIsbn13(999),
        pageCount: 2468,
        publishedYear: 2024,
        language: "fr",
        publisher:
            "Éditions des Veilleurs Nocturnes et des Bibliothèques Imaginaires Réunies",
        format: "hardcover",
        summary: [
            "Chaque nuit, lorsque la bibliothèque municipale ferme ses portes, Clémence reste à l'intérieur. Officiellement pour inventorier les retours ; en réalité pour recueillir ce que les lecteurs abandonnent entre les pages : des tickets, des fleurs séchées, des listes de courses, et parfois des rêves entiers, pliés en quatre, que personne n'est jamais revenu chercher.",
            "Au fil des saisons, elle constitue un fonds clandestin où chaque rêve est classé, coté et relié. Mais lorsqu'un lecteur se présente au guichet pour réclamer le sien, l'ordre patient de ses rayonnages vacille : que se passe-t-il quand on rend à quelqu'un ce qu'il a oublié avoir perdu ?",
            "Premier tome d'une saga en sept volumes, ce roman-fleuve entremêle journal de bord, fiches de catalogage, correspondances et fragments oniriques. Une déclaration d'amour aux bibliothèques, aux lecteurs anonymes et à toutes les histoires qui continuent de vivre une fois le livre refermé.",
            "Édition augmentée d'un index des rêves, d'une cartographie des quais et de soixante pages de notes de l'autrice.",
        ].join("\n\n"),
        cover: false,
        coverUrl: placeholderCover("longtitle"),
        isImported: false,
        creator: "insomniaque",
    },
];

const categoriesData = [
    "Roman",
    "Science-Fiction",
    "Fantasy",
    "Fantastique",
    "Policier",
    "Essai",
    "Autre",
    // catégorie sans aucun livre (filtre vide)
    "Poésie",
    // cas limite responsive : nom de catégorie long (max 100)
    "Littérature de l'imaginaire, récits d'anticipation et autres contrées oniriques",
];

/**
 * Jour de lecture relatif au jour du seed (heure de Paris) : `ago` jours
 * avant aujourd'hui, ou `inYear`, fraction de l'année écoulée (0 = 1er
 * janvier, 1 = aujourd'hui) pour les lectures qui comptent dans le défi.
 * Aucune date n'est jamais dans le futur.
 */
type DaySpec = { ago: number } | { inYear: number };

type LibrarySeed = {
    user: string;
    book: string;
    status: ReadingStatus;
    started?: DaySpec;
    finished?: DaySpec;
    // Relecture : numéro de la lecture en cours, `finished` = fin de la
    // précédente (conservée, comme `applyStatusTransition`).
    readingNumber?: number;
    isFavorite?: boolean;
    favoriteRank?: number;
};

const libraryData: LibrarySeed[] = [
    // Elise : bibliothèque riche et partagée, tous les statuts, favoris
    // ordonnés ; cinq lectures terminées dans l'année (défi de 10).
    {
        user: "elise",
        book: "1984",
        status: ReadingStatus.READ,
        started: { inYear: 0.2 },
        finished: { inYear: 0.25 },
        isFavorite: true,
        favoriteRank: 1,
    },
    {
        // Relecture : lu il y a cinq mois, repris il y a six jours.
        user: "elise",
        book: "dune",
        status: ReadingStatus.READING,
        readingNumber: 2,
        started: { ago: 6 },
        finished: { ago: 150 },
    },
    {
        user: "elise",
        book: "etranger",
        status: ReadingStatus.READING,
        started: { ago: 5 },
    },
    {
        user: "elise",
        book: "petitprince",
        status: ReadingStatus.READ,
        started: { inYear: 0.08 },
        finished: { inYear: 0.1 },
        isFavorite: true,
        favoriteRank: 2,
    },
    {
        user: "elise",
        book: "kafka",
        status: ReadingStatus.PAUSED,
        started: { ago: 45 },
    },
    {
        user: "elise",
        book: "lotr",
        status: ReadingStatus.TO_READ,
    },
    {
        user: "elise",
        book: "miserables",
        status: ReadingStatus.ABANDONED,
        started: { ago: 120 },
    },
    {
        user: "elise",
        book: "peste",
        status: ReadingStatus.READ,
        started: { inYear: 0.4 },
        finished: { inYear: 0.45 },
    },
    {
        user: "elise",
        book: "vingtmille",
        status: ReadingStatus.READ,
        started: { inYear: 0.55 },
        finished: { inYear: 0.6 },
    },
    {
        user: "elise",
        book: "servante",
        status: ReadingStatus.READ,
        started: { inYear: 0.74 },
        finished: { inYear: 0.8 },
    },
    // Trois lectures de plus pour un bilan de l'année fourni : Orwell deux
    // fois (auteur le plus lu), un policier, et Frankenstein lu d'une traite
    // (série au carnet, voir sessionsData).
    {
        user: "elise",
        book: "orient",
        status: ReadingStatus.READ,
        started: { inYear: 0.3 },
        finished: { inYear: 0.33 },
    },
    {
        user: "elise",
        book: "ferme",
        status: ReadingStatus.READ,
        started: { inYear: 0.31 },
        finished: { inYear: 0.34 },
    },
    {
        user: "elise",
        book: "frankenstein",
        status: ReadingStatus.READ,
        started: { ago: 30 },
        finished: { ago: 22 },
    },
    // Marc : quelques lectures, un favori
    {
        user: "marc",
        book: "frankenstein",
        status: ReadingStatus.READ,
        started: { inYear: 0.05 },
        finished: { inYear: 0.1 },
        isFavorite: true,
        favoriteRank: 1,
    },
    {
        user: "marc",
        book: "orient",
        status: ReadingStatus.READ,
        started: { inYear: 0.25 },
        finished: { inYear: 0.3 },
    },
    {
        user: "marc",
        book: "1984",
        status: ReadingStatus.READING,
        started: { ago: 9 },
    },
    {
        user: "marc",
        book: "dracula",
        status: ReadingStatus.READ,
        started: { inYear: 0.5 },
        finished: { inYear: 0.55 },
        isFavorite: true,
        favoriteRank: 2,
    },
    // Admin : bibliothèque modeste, une lecture de l'an dernier
    {
        user: "admin",
        book: "petitprince",
        status: ReadingStatus.READ,
        started: { ago: 400 },
        finished: { ago: 398 },
        isFavorite: true,
        favoriteRank: 1,
    },
    {
        user: "admin",
        book: "lotr",
        status: ReadingStatus.READ,
        started: { inYear: 0.02 },
        finished: { inYear: 0.15 },
    },
    {
        user: "admin",
        book: "miserables",
        status: ReadingStatus.TO_READ,
    },
    // Nora : aucune entrée (état vide volontaire)
    // Insomniaque : bibliothèque partagée, contenus longs, trois favoris
    // ordonnés, défi atteint
    {
        user: "insomniaque",
        book: "longtitle",
        status: ReadingStatus.READ,
        started: { inYear: 0.3 },
        finished: { inYear: 0.55 },
        isFavorite: true,
        favoriteRank: 1,
    },
    {
        user: "insomniaque",
        book: "montecristo",
        status: ReadingStatus.READ,
        started: { inYear: 0.05 },
        finished: { inYear: 0.2 },
        isFavorite: true,
        favoriteRank: 2,
    },
    {
        user: "insomniaque",
        book: "mortimer",
        status: ReadingStatus.READ,
        started: { inYear: 0.6 },
        finished: { inYear: 0.62 },
        isFavorite: true,
        favoriteRank: 3,
    },
    {
        user: "insomniaque",
        book: "deuxiemesexe",
        status: ReadingStatus.READING,
        started: { ago: 21 },
    },
    {
        user: "insomniaque",
        book: "sisyphe",
        status: ReadingStatus.PAUSED,
        started: { ago: 40 },
    },
    {
        user: "insomniaque",
        book: "import_cat_autre",
        status: ReadingStatus.READ,
        started: { inYear: 0.33 },
        finished: { inYear: 0.35 },
    },
    // Gaspard (Google) : bibliothèque entièrement privée
    {
        user: "gaspard",
        book: "fondation",
        status: ReadingStatus.READING,
        started: { ago: 100 },
    },
    {
        user: "gaspard",
        book: "hobbit",
        status: ReadingStatus.READ,
        started: { inYear: 0.45 },
        finished: { inYear: 0.5 },
        isFavorite: true,
        favoriteRank: 1,
    },
];

// Carnet de lecture : séances (page atteinte, jour, note facultative).
// Invariants vérifiés à l'insertion : pages croissantes au fil d'une même
// lecture, pas de séance avant le début de la lecture en cours ni après la
// fin d'une lecture terminée, note de 2 000 caractères au plus.
// `shared` n'a d'effet visible que si la bibliothèque est partagée : la note
// partagée de Marc (bibliothèque privée) ne doit apparaître nulle part.
type SessionSeed = {
    user: string;
    book: string;
    // Numéro de la lecture (1 par défaut) ; relecture = 2.
    reading?: number;
    day: DaySpec;
    page: number;
    note?: string;
    shared?: boolean;
};

const INSOMNIAQUE_LONG_NOTE = [
    "Page 402, et je dois m'arrêter pour écrire, sinon je vais tout oublier. Le chapitre sur la formation m'a retournée : l'idée que l'on n'apprend pas seulement à être une femme mais qu'on apprend à s'excuser de l'être, à se tenir, à se taire, à se trouver trop grande ou trop bruyante. J'ai reconnu des phrases entières de mon enfance, prononcées par des gens qui m'aimaient et qui ne pensaient pas à mal.",
    "Ce qui me frappe, c'est la méthode. Beauvoir ne s'indigne presque jamais : elle décrit, elle cite, elle accumule, et c'est l'accumulation qui finit par faire scandale. Les notes de bas de page sont des mondes à elles seules ; j'en ai recopié trois dans le carnet bleu, celui des citations, avant de me rendre compte que je recopiais la moitié du livre.",
    "Je relis certains paragraphes à voix basse, la nuit, pour en sentir le rythme. Il y a une phrase sur l'adolescente qui regarde par la fenêtre et attend que sa vie commence ; je l'ai lue quatre fois. Je ne sais pas si c'est de la philosophie, de la sociologie ou un roman déguisé, et je crois que c'est justement ce qui la rend si vivante soixante-dix ans plus tard.",
    "Reste six cents pages. Au rythme actuel, j'en ai jusqu'à la fin de l'hiver, et c'est très bien ainsi : certains livres se lisent comme on traverse une saison, sans chercher à arriver.",
].join("\n\n");

const sessionsData: SessionSeed[] = [
    // Elise, Dune, première lecture (terminée il y a cinq mois) : ses notes
    // restent dans le carnet sous « Lecture 1 ».
    {
        user: "elise",
        book: "dune",
        day: { ago: 168 },
        page: 60,
        note: "Le glossaire en fin de volume est indispensable, je le garde ouvert à côté.",
    },
    { user: "elise", book: "dune", day: { ago: 163 }, page: 180 },
    {
        user: "elise",
        book: "dune",
        day: { ago: 157 },
        page: 310,
        note: "La scène du test de la boîte de douleur relue deux fois. Tout le livre tient dans cette patience.",
        shared: true,
    },
    {
        user: "elise",
        book: "dune",
        day: { ago: 150 },
        page: 412,
        note: "Fini. Je sais déjà que j'y reviendrai.",
    },
    // Elise, Dune, relecture (lecture 2) : série de 7 jours jusqu'à
    // aujourd'hui, en alternance avec L'Étranger.
    { user: "elise", book: "dune", reading: 2, day: { ago: 6 }, page: 40 },
    {
        user: "elise",
        book: "dune",
        reading: 2,
        day: { ago: 4 },
        page: 95,
        note: "En relecture, on voit tout ce que les épigraphes annoncent. Herbert ne cache rien, il suffisait de lire les débuts de chapitre.",
        shared: true,
    },
    {
        user: "elise",
        book: "dune",
        reading: 2,
        day: { ago: 2 },
        page: 140,
        note: "Note pour moi : comparer avec la traduction de Michel Demuth, les noms de lieux changent.",
    },
    {
        user: "elise",
        book: "dune",
        reading: 2,
        day: { ago: 0 },
        page: 188,
        note: "Le désert ne m'avait pas paru si silencieux la première fois. Cette relecture est plus lente, et meilleure.",
        shared: true,
    },
    { user: "elise", book: "etranger", day: { ago: 5 }, page: 30 },
    {
        user: "elise",
        book: "etranger",
        day: { ago: 3 },
        page: 72,
        note: "« Aujourd'hui, maman est morte. » Cent fois citée, et pourtant elle cogne encore.",
        shared: true,
    },
    { user: "elise", book: "etranger", day: { ago: 1 }, page: 110 },
    // Elise, Kafka sur le rivage : mis en pause, la jauge reste à mi-chemin.
    { user: "elise", book: "kafka", day: { ago: 20 }, page: 120 },
    {
        user: "elise",
        book: "kafka",
        day: { ago: 16 },
        page: 210,
        note: "Je mets en pause : trop de chats qui parlent pour mon humeur du moment.",
    },
    // Elise, 1984 : lecture terminée dans l'année, journal court.
    { user: "elise", book: "1984", day: { inYear: 0.21 }, page: 90 },
    {
        user: "elise",
        book: "1984",
        day: { inYear: 0.23 },
        page: 240,
        note: "La novlangue me fait plus peur que Big Brother.",
        shared: true,
    },
    // Elise, Frankenstein : huit soirs d'affilée (plus longue série du bilan).
    ...[30, 29, 28, 27, 26, 25, 24, 23].map((ago, i) => ({
        user: "elise",
        book: "frankenstein",
        day: { ago },
        page: 20 * (i + 1),
    })),
    {
        user: "elise",
        book: "frankenstein",
        day: { ago: 22 },
        page: 166,
        note: "Fini d'une traite, la créature m'a émue bien plus que son créateur.",
    },
    // Marc (bibliothèque privée) : six jours d'affilée jusqu'à hier, rien
    // aujourd'hui, pour qu'une séance saisie le jour même rapporte +5 XP et
    // le bonus de série de 7 jours.
    { user: "marc", book: "1984", day: { ago: 6 }, page: 40 },
    {
        user: "marc",
        book: "1984",
        day: { ago: 5 },
        page: 85,
        note: "Note privée de Marc : relire le passage sur les Deux Minutes de la Haine.",
    },
    {
        user: "marc",
        book: "1984",
        day: { ago: 4 },
        page: 120,
        note: "Note partagée de Marc, mais bibliothèque privée : invisible pour les autres.",
        shared: true,
    },
    { user: "marc", book: "1984", day: { ago: 3 }, page: 160 },
    { user: "marc", book: "1984", day: { ago: 2 }, page: 205 },
    {
        user: "marc",
        book: "1984",
        day: { ago: 1 },
        page: 240,
        note: "O'Brien entre en scène. Je me méfie de lui depuis la page 20.",
    },
    // Insomniaque (bibliothèque partagée) : un pavé sur trois semaines,
    // notes longues pour le responsive, une note privée.
    {
        user: "insomniaque",
        book: "deuxiemesexe",
        day: { ago: 21 },
        page: 45,
        note: "Commencé ce soir, crayon à la main. L'introduction pose la question en une ligne : qu'est-ce qu'une femme ? Et mille pages pour y répondre, ou plutôt pour montrer pourquoi la question est piégée.",
        shared: true,
    },
    { user: "insomniaque", book: "deuxiemesexe", day: { ago: 18 }, page: 120 },
    {
        user: "insomniaque",
        book: "deuxiemesexe",
        day: { ago: 14 },
        page: 210,
        note: "Note privée : penser à demander l'édition Folio à la médiathèque, la mienne perd ses pages.",
    },
    {
        user: "insomniaque",
        book: "deuxiemesexe",
        day: { ago: 11 },
        page: 260,
        note: "Les mythes, chapitre dense. Montherlant en prend pour son grade.",
        shared: true,
    },
    { user: "insomniaque", book: "deuxiemesexe", day: { ago: 8 }, page: 330 },
    {
        user: "insomniaque",
        book: "deuxiemesexe",
        day: { ago: 3 },
        page: 402,
        note: INSOMNIAQUE_LONG_NOTE,
        shared: true,
    },
    {
        user: "insomniaque",
        book: "sisyphe",
        day: { ago: 38 },
        page: 40,
        note: "« Il faut imaginer Sisyphe heureux. » J'essaie, mais pas ce soir.",
    },
    { user: "insomniaque", book: "sisyphe", day: { ago: 30 }, page: 88 },
];

// Défis de l'année en cours : Elise en cours (5 ou 6 lectures sur 10,
// bibliothèque partagée), Insomniaque atteint (action READING_GOAL_REACHED),
// Gaspard sur une bibliothèque privée, masqué aux visiteurs.
const goalsData = [
    { user: "elise", target: 10 },
    { user: "insomniaque", target: 4 },
    { user: "gaspard", target: 6 },
];

const DETAILED = (txt: string) => txt; // simple marqueur de lisibilité

type ReviewSeed = {
    user: string;
    book: string;
    rating: number;
    text?: string;
};

const reviewsData: ReviewSeed[] = [
    // Critiques bien notées des abonnements d'Élise (« Aimés par vos abonnements »)
    {
        user: "admin",
        book: "fondation",
        rating: 5,
        text: "Une fresque qui pense à l'échelle des siècles, servie par des dialogues d'une grande vivacité.",
    },
    { user: "marc", book: "terremer", rating: 4 },
    {
        user: "elise",
        book: "1984",
        rating: 5,
        text: DETAILED(
            "Une lecture qui hante longtemps après la dernière page. Orwell construit un monde d'une cohérence glaçante, où le langage lui-même devient une arme. La novlangue, la réécriture permanente du passé, la solitude de Winston : tout concourt à montrer comment un régime peut coloniser jusqu'à la pensée. Un classique qui n'a rien perdu de son tranchant.",
        ),
    },
    {
        user: "marc",
        book: "1984",
        rating: 4,
        text: "Glaçant et toujours d'actualité. Un peu lent au milieu.",
    },
    {
        user: "elise",
        book: "dune",
        rating: 4,
        text: DETAILED(
            "Un univers d'une densité rare : politique, écologie, religion et économie de l'épice s'entremêlent sans jamais perdre le lecteur. Herbert prend le temps d'installer Arrakis et ses enjeux, et la patience est récompensée : ||la trahison du docteur Yueh et la chute des Atréides au milieu du livre|| changent tout. Quelques longueurs dans les passages contemplatifs, mais la construction du monde force le respect.",
        ),
    },
    {
        user: "marc",
        book: "frankenstein",
        rating: 5,
        text: DETAILED(
            "Bien plus qu'une histoire de monstre : un texte sur l'abandon, la responsabilité et la quête de reconnaissance. La créature, éloquente et désespérée, renverse notre regard. Que doit-on à ce que l'on crée ? Mary Shelley pose la question avec une modernité stupéfiante pour 1818.",
        ),
    },
    {
        user: "admin",
        book: "frankenstein",
        rating: 3,
        text: "Intéressant mais le style daté m'a tenu à distance.",
    },
    {
        user: "marc",
        book: "orient",
        rating: 5,
        text: DETAILED(
            "Le huis clos parfait. Christie distribue les indices avec une élégance redoutable et la résolution, audacieuse (||tous les passagers sont coupables, chacun a porté un coup||), relit toute l'enquête. Poirot y est au sommet de son art. Un modèle de mécanique narrative qu'on a envie de relire aussitôt pour repérer ce qu'on avait manqué.",
        ),
    },
    {
        user: "admin",
        book: "lotr",
        rating: 5,
        text: DETAILED(
            "La pierre angulaire de la fantasy. Tolkien ne raconte pas seulement une quête, il fait exister un monde entier - ses langues, ses peuples, sa géographie, son histoire profonde. Le souffle épique côtoie des moments d'une grande tendresse. Exigeant, parfois lent, mais d'une richesse inépuisable.",
        ),
    },
    {
        user: "elise",
        book: "lotr",
        rating: 4,
        text: "Magistral, même si les chansons m'ont parfois ralentie.",
    },
    {
        user: "admin",
        book: "petitprince",
        rating: 5,
        text: "Un livre dont on redécouvre le sens à chaque âge.",
    },
    {
        user: "elise",
        book: "petitprince",
        rating: 5,
        text: DETAILED(
            "On croit le connaître par cœur, et pourtant il dit toujours quelque chose de neuf. Sous la simplicité du conte affleure une mélancolie douce sur ce qu'on perd en grandissant. La rose, le renard, l'allumeur de réverbères : autant de petites leçons qui ne moralisent jamais. Bouleversant de sobriété.",
        ),
    },
    // Cas limites : critique fleuve, note minimale, note seule
    {
        user: "insomniaque",
        book: "montecristo",
        rating: 5,
        text: [
            "Il m'a fallu près de deux mois pour venir à bout de ces mille cinq cents pages, et je ne regrette pas une seule minute passée au château d'If ou dans les salons parisiens. Dumas a ce talent rare de rendre chaque chapitre indispensable tout en donnant l'impression d'improviser au fil de la plume.",
            "La première partie, celle de l'emprisonnement d'Edmond Dantès, est un sommet. La rencontre avec l'abbé Faria, l'apprentissage des langues, des sciences et de la patience, puis l'évasion dans le linceul : tout y est haletant, et pourtant d'une grande profondeur. On assiste à la mort d'un homme et à la naissance d'un autre, plus froid, plus lucide, plus terrible.",
            "Vient ensuite la longue mécanique de la vengeance. Certains lecteurs la trouvent interminable ; je l'ai savourée comme une partie d'échecs dont on connaîtrait l'issue sans deviner les coups. Fernand, Danglars, Villefort : chacun tombe par où il a péché, et Monte-Cristo ne fait souvent que tirer sur le fil que leurs propres fautes ont tissé.",
            "Ce qui m'a le plus frappée, c'est la façon dont le roman interroge la légitimité de cette justice privée. Plus le comte triomphe, plus il doute. ||La mort du petit Édouard|| est un point de bascule bouleversant : le justicier découvre qu'il n'est pas la Providence, et que la vengeance a un prix qu'on ne choisit pas de payer.",
            "Quelques bémols tout de même : certains personnages secondaires restent des silhouettes, les coïncidences s'accumulent parfois un peu trop commodément, et les dialogues ont les défauts de leurs qualités feuilletonesques. Mais qu'importe : « Attendre et espérer », la dernière phrase, résonne longtemps après avoir refermé le livre. Un monument à lire au moins une fois, idéalement lors d'un long hiver.",
        ].join("\n\n"),
    },
    {
        user: "insomniaque",
        book: "import_cat_autre",
        rating: 1,
        text: "Traduction introuvable, mise en page illisible, et une fin qui n'en est pas une. Je ne le recommande pas.",
    },
    { user: "insomniaque", book: "mortimer", rating: 4 },
    {
        user: "marc",
        book: "longtitle",
        rating: 3,
        text: "Le titre est plus long que certains chapitres, mais l'idée des rêves oubliés est charmante.",
    },
];

type VoteSeed = {
    user: string;
    reviewUser: string; // auteur de la critique visée
    reviewBook: string; // livre de la critique visée
    helpful: boolean;
};

const votesData: VoteSeed[] = [
    // critique détaillée d'Elise sur 1984 : jugée utile
    { user: "marc", reviewUser: "elise", reviewBook: "1984", helpful: true },
    { user: "admin", reviewUser: "elise", reviewBook: "1984", helpful: true },
    // critique courte de Marc sur 1984 : avis partagés
    { user: "elise", reviewUser: "marc", reviewBook: "1984", helpful: true },
    { user: "admin", reviewUser: "marc", reviewBook: "1984", helpful: false },
    // critique d'Admin sur LOTR : jugée utile
    { user: "elise", reviewUser: "admin", reviewBook: "lotr", helpful: true },
    { user: "marc", reviewUser: "admin", reviewBook: "lotr", helpful: true },
    // critique de Marc sur Frankenstein
    {
        user: "admin",
        reviewUser: "marc",
        reviewBook: "frankenstein",
        helpful: true,
    },
];

type QuoteSeed = {
    key: string;
    user: string;
    book: string;
    text: string;
    page?: number;
    isPrivate?: boolean;
    hasSpoiler?: boolean;
    /** Lecteurs qui aiment la citation (jamais l'auteur, jamais si privée). */
    likedBy?: string[];
};

// Citations : œuvres du domaine public, en traduction maison pour les textes
// étrangers.
const quotesData: QuoteSeed[] = [
    {
        key: "elise|miserables|1",
        user: "elise",
        book: "miserables",
        text: "Il dort. Quoique le sort fût pour lui bien étrange, il vivait. Il mourut quand il n'eut plus son ange.",
        page: 1658,
        hasSpoiler: true,
        likedBy: ["marc", "insomniaque"],
    },
    {
        key: "elise|miserables|2",
        user: "elise",
        book: "miserables",
        text: "Rien n'est plus imminent que l'impossible.",
        page: 412,
        likedBy: ["marc", "nora", "insomniaque", "gaspard"],
    },
    {
        key: "insomniaque|miserables",
        user: "insomniaque",
        book: "miserables",
        text: "Mourir n'est rien ; c'est affreux de ne pas vivre.",
        page: 1540,
        likedBy: ["elise"],
    },
    {
        key: "marc|1984",
        user: "marc",
        book: "1984",
        text: "La guerre, c'est la paix. La liberté, c'est l'esclavage. L'ignorance, c'est la force.",
        page: 6,
        likedBy: ["elise", "nora"],
    },
    {
        key: "marc|ferme",
        user: "marc",
        book: "ferme",
        text: "Tous les animaux sont égaux, mais certains animaux sont plus égaux que d'autres.",
        page: 102,
        likedBy: ["insomniaque"],
    },
    {
        key: "nora|frankenstein",
        user: "nora",
        book: "frankenstein",
        text: "Prends garde : je suis sans peur, et donc puissant.",
        page: 141,
        likedBy: [],
    },
    {
        key: "elise|frankenstein|prive",
        user: "elise",
        book: "frankenstein",
        text: "À relire : la lettre de Walton, tout le livre y est déjà.",
        page: 3,
        isPrivate: true,
    },
    {
        // Cas limite responsive : citation au plafond de longueur.
        key: "insomniaque|1984|longue",
        user: "insomniaque",
        book: "1984",
        text: (
            "Le passé était effacé, l'effacement oublié, le mensonge devenait vérité. " +
            "Si le Parti pouvait plonger la main dans le passé et dire de tel ou tel événement qu'il n'avait jamais eu lieu, cela n'était-il pas plus terrifiant que la torture et la mort ? "
        )
            .repeat(4)
            .trim()
            .slice(0, 1000),
        page: 37,
        likedBy: ["gaspard"],
    },
];

type BookListSeed = {
    user: string;
    name: string;
    description?: string;
    isPrivate: boolean;
    /** Livres dans l'ordre, avec le mot facultatif du propriétaire. */
    items: { book: string; note?: string }[];
};

// Listes : les deux usages (ranger pour soi, partager ses goûts) et les seuils
// du fil (3 livres) et de la fiche livre (2 livres).
const bookListsData: BookListSeed[] = [
    {
        user: "elise",
        name: "Mes classiques de chevet",
        description:
            "Les livres que je garde à portée de main, ceux qu'on rouvre au hasard d'une insomnie. Dans l'ordre où je les offrirais.",
        isPrivate: false,
        items: [
            {
                book: "miserables",
                note: "À relire chaque hiver : Jean Valjean ne vieillit pas.",
            },
            {
                book: "frankenstein",
                note: "Commencez par les lettres de Walton, tout le livre y est déjà.",
            },
            { book: "1984" },
            {
                book: "petitprince",
                note: "Le seul que je relis en une soirée.",
            },
        ],
    },
    {
        user: "elise",
        name: "À offrir",
        isPrivate: true,
        items: [{ book: "petitprince" }, { book: "ferme" }],
    },
    {
        user: "marc",
        name: "Dystopies pour commencer",
        description:
            "Trois portes d'entrée, de la plus courte à la plus vaste.",
        isPrivate: false,
        items: [
            { book: "ferme", note: "Cent pages, et tout est dit." },
            { book: "1984" },
            { book: "dune", note: "Plus politique qu'on ne le croit." },
        ],
    },
    {
        // Publique à deux livres : sur la fiche livre, pas encore dans le fil.
        user: "nora",
        name: "Lectures d'été",
        isPrivate: false,
        items: [{ book: "lotr" }, { book: "orient" }],
    },
    {
        // Cas limite responsive : nom au plafond de 80 caractères.
        user: "insomniaque",
        name: "Les romans qu'on dévore d'une traite, un dimanche de pluie, sous un vieux plaid",
        isPrivate: false,
        items: [
            { book: "longtitle" },
            { book: "miserables" },
            { book: "kafka", note: "Pour les nuits où l'on ne dort pas." },
            { book: "import_no_cover" },
        ],
    },
    {
        user: "gaspard",
        name: "Plus tard",
        isPrivate: true,
        items: [],
    },
];

type RecommendationSeed = { user: string; book: string };

const recommendationsData: RecommendationSeed[] = [
    { user: "elise", book: "1984" },
    { user: "admin", book: "1984" },
    { user: "elise", book: "dune" },
    { user: "admin", book: "lotr" },
    { user: "elise", book: "lotr" },
    { user: "marc", book: "frankenstein" },
    // Goûts des abonnements d'Élise (admin, marc ; le doyen recommande tout) :
    // scores différents dans « Aimés par vos abonnements », sur des livres
    // qu'Élise n'a pas. Dracula est recommandé et en favori chez Marc : un
    // seul « j'aime » compté.
    { user: "admin", book: "hobbit" },
    { user: "marc", book: "hobbit" },
    { user: "admin", book: "apprentiassassin" },
    { user: "marc", book: "apprentiassassin" },
    { user: "marc", book: "dracula" },
    { user: "admin", book: "cerclesbleus" },
];

// Actions de complétion (corrections d'infos manquantes) pour exercer
// BOOK_COMPLETED / AUTHOR_COMPLETED dans l'historique de gamification.
const completionActions: {
    user: string;
    type: UserActionType;
    target: string;
}[] = [
    {
        user: "marc",
        type: UserActionType.BOOK_COMPLETED,
        target: "import_full_incomplete",
    },
    {
        user: "elise",
        type: UserActionType.AUTHOR_COMPLETED,
        target: "murakami",
    },
];

// Graphe d'abonnements (follower → following). Ni auto-suivi, ni doublon
// (contrainte d'unicité côté entité). Le doyen « power » est la figure la plus
// suivie ; « nora » (nouvelle venue) suit quelques actifs sans être suivie ;
// les figurants gonflent les compteurs d'abonnés des profils phares.
type FollowSeed = { follower: string; following: string };

const followsData: FollowSeed[] = [
    // Utilisateurs nommés
    { follower: "elise", following: "power" },
    { follower: "elise", following: "admin" },
    { follower: "elise", following: "marc" },
    { follower: "admin", following: "elise" },
    { follower: "admin", following: "power" },
    { follower: "marc", following: "elise" },
    { follower: "marc", following: "power" },
    { follower: "nora", following: "power" },
    { follower: "nora", following: "elise" },
    { follower: "nora", following: "admin" },
    // Le doyen n'est pas complètement à part : il suit deux profils actifs
    { follower: "power", following: "elise" },
    { follower: "power", following: "admin" },
    // Figurants → profils phares (compteurs d'abonnés crédibles)
    { follower: "filler1", following: "power" },
    { follower: "filler1", following: "elise" },
    { follower: "filler2", following: "power" },
    { follower: "filler2", following: "elise" },
    { follower: "filler3", following: "power" },
    { follower: "filler3", following: "admin" },
    { follower: "filler4", following: "power" },
    { follower: "filler5", following: "power" },
    { follower: "filler6", following: "power" },
    { follower: "filler6", following: "marc" },
    { follower: "filler7", following: "power" },
    { follower: "filler7", following: "marc" },
    { follower: "filler8", following: "elise" },
    { follower: "filler9", following: "elise" },
    { follower: "filler10", following: "admin" },
    { follower: "filler11", following: "power" },
    { follower: "filler12", following: "power" },
    // Nouveaux profils
    { follower: "insomniaque", following: "elise" },
    { follower: "insomniaque", following: "power" },
    { follower: "elise", following: "insomniaque" },
    { follower: "marc", following: "insomniaque" },
    { follower: "filler5", following: "insomniaque" },
    { follower: "gaspard", following: "power" },
];

// Commentaires (liste plate) accrochés à des critiques existantes, référencées
// par la clé `user|book` de `reviewsByKey`. Les commentateurs sont en général
// différents de l'auteur de la critique — mais l'auteur peut répondre.
type CommentSeed = { review: string; user: string; content: string };

const commentsData: CommentSeed[] = [
    // Fil sous la critique détaillée de 1984 par Elise
    {
        review: "elise|1984",
        user: "marc",
        content:
            "Entièrement d'accord sur la novlangue — c'est la partie qui m'a le plus marqué. Le passage sur la réduction du vocabulaire donne le vertige.",
    },
    {
        review: "elise|1984",
        user: "admin",
        content:
            "Belle analyse. À rapprocher de l'appendice sur le novlangue, souvent zappé, qui prolonge exactement ton propos.",
    },
    {
        review: "elise|1984",
        user: "filler1",
        content: "Ça me donne envie de le relire, merci pour la critique.",
    },
    {
        review: "elise|1984",
        user: "elise",
        content:
            "@Archiviste bien vu pour l'appendice, je l'avais survolé la première fois. Relecture obligatoire du coup !",
    },
    // Fil sous la critique courte de 1984 par Marc
    {
        review: "marc|1984",
        user: "elise",
        content:
            "Le ventre mou du milieu, je l'ai ressenti aussi — mais je crois que cette lenteur sert la sensation d'enfermement.",
    },
    {
        review: "marc|1984",
        user: "marc",
        content:
            "Pas faux, vu comme ça la longueur devient un parti pris plutôt qu'un défaut.",
    },
    // Fil sous la critique de Dune par Elise
    {
        review: "elise|dune",
        user: "filler2",
        content:
            "Les longueurs contemplatives, c'est justement ce que je préfère ! Chacun son Arrakis.",
    },
    {
        review: "elise|dune",
        user: "marc",
        content:
            "Le glossaire à la fin m'a sauvé, sinon je me serais perdu dans les maisons et l'épice.",
    },
    // Fil sous une critique du doyen (Dune)
    {
        review: "power|dune",
        user: "elise",
        content:
            "« chaque relecture en révèle une strate nouvelle » — c'est exactement ça. On n'y lit pas la même chose à 20 et à 40 ans.",
    },
    {
        review: "power|dune",
        user: "admin",
        content:
            "Une référence pour la fiche du livre, merci pour la profondeur.",
    },
    // Fil sous une critique figurante du livre populaire
    {
        review: "filler3|1984",
        user: "power",
        content:
            "Critique honnête et bien tournée. J'ai voté utile — continue à partager tes lectures.",
    },
    {
        review: "filler3|1984",
        user: "marc",
        content: "D'accord avec le doyen, point de vue rafraîchissant.",
    },
    // Cas limites responsive sous la critique fleuve de Monte-Cristo
    {
        review: "insomniaque|montecristo",
        user: "elise",
        content:
            "Ta critique est presque aussi longue que le roman, et je l'ai lue d'une traite. La partie sur ||la mort d'Édouard|| m'a convaincue de le relire cet hiver.",
    },
    {
        review: "insomniaque|montecristo",
        user: "filler4",
        content:
            "Attendreetespéreeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeer !!! https://fr.wikipedia.org/wiki/Le_Comte_de_Monte-Cristo#Accueil_et_post%C3%A9rit%C3%A9_de_l%27%C5%93uvre",
    },
    {
        review: "insomniaque|montecristo",
        user: "insomniaque",
        content: "Merci à vous deux !",
    },
];

// Bannières de site : une seule active à la fois (invariant du resolver) ;
// les autres couvrent chaque variante/audience pour l'onglet admin.
const bannersData: {
    title: string;
    message?: string;
    variant: BannerVariant;
    audience: BannerAudience;
    dismissible: boolean;
    actionLabel?: string;
    actionUrl?: string;
    isActive: boolean;
}[] = [
    {
        title: "Nouveau : suivez vos lecteurs préférés",
        message:
            "Abonnez-vous aux profils qui vous inspirent et retrouvez leurs dernières lectures dans votre fil d'activité.",
        variant: BannerVariant.INFO,
        audience: BannerAudience.ALL,
        dismissible: true,
        actionLabel: "Découvrir le catalogue",
        actionUrl: "/books",
        isActive: true,
    },
    {
        title: "Maintenance programmée dimanche de 2h à 4h",
        message:
            "Le site sera ponctuellement indisponible pendant la mise à jour de la base de données. Vos bibliothèques ne seront pas affectées.",
        variant: BannerVariant.WARNING,
        audience: BannerAudience.AUTHENTICATED,
        dismissible: false,
        isActive: false,
    },
    {
        title: "Merci ! La Nuit d'Encre a franchi le cap des 1 000 critiques",
        variant: BannerVariant.SUCCESS,
        audience: BannerAudience.ALL,
        dismissible: true,
        actionLabel: "Lire le billet",
        actionUrl: "https://example.org/blog/1000-critiques",
        isActive: false,
    },
    {
        // sans message : titre seul
        title: "Incident en cours sur l'import Google Books",
        variant: BannerVariant.ERROR,
        audience: BannerAudience.ALL,
        dismissible: false,
        isActive: false,
    },
];

// ---------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------

// `default=false` : sans couverture connue, Open Library répond 404 (la carte
// affiche alors la couverture de repli) au lieu d'un GIF transparent d'un
// pixel, chargé sans erreur, qui laissait la carte vide.
const coverFor = (isbn13: string) =>
    `https://covers.openlibrary.org/b/isbn/${isbn13}-L.jpg?default=false`;

const DETAILED_THRESHOLD = 200;

type PendingAction = {
    type: UserActionType;
    // Date imposée (lecture, séance) ; sinon répartie à la persistance.
    at?: Date;
    targetId?: string;
    metadata?: string;
    // Clé de déduplication, construite comme le resolver (`utils/xp-keys.ts`).
    xpKey?: string;
    // Montant variable (défi atteint) ; sinon `ActionXPMap`.
    xp?: number;
};

type ActionInput = {
    targetId?: string;
    metadata?: Record<string, unknown>;
    xpKey?: string;
    at?: Date;
    xp?: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

// Nombre d'actions récentes datées du mois en cours, par lecteur : elles
// s'ajoutent à la série du jour d'Elise pour remplir le classement mensuel.
const MONTH_TAIL: Record<string, number> = {
    insomniaque: 3,
    marc: 3,
    filler2: 2,
    filler7: 1,
};

async function seed() {
    await dataSource.initialize();
    console.log("🔌 Connexion à la base établie");

    // Les titres de gamification sont conservés et garantis présents.
    await seedTitles();

    // Purge des tables métier (l'ordre importe peu grâce à CASCADE).
    await dataSource.query(
        `TRUNCATE TABLE
            "user_actions",
            "xp_grant",
            "book_list_item",
            "book_list",
            "quote_like",
            "quote",
            "reading_session",
            "email_token",
            "report",
            "user_follow",
            "book_review_comment",
            "book_review_vote",
            "book_recommendation",
            "book_review",
            "user_book",
            "reading_goal",
            "book",
            "author",
            "category",
            "site_banner",
            "user"
        RESTART IDENTITY CASCADE`,
    );
    console.log("🧹 Tables métier vidées");

    // --- Base de temps -------------------------------------------------------
    // Toutes les dates sont relatives au jour du seed, à l'heure de Paris
    // (celle du défi, du carnet et du classement).
    const now = Date.now();
    const today = parisToday();
    const year = parisYear();
    const jan1 = `${year}-01-01`;
    const daysBetween = (from: string, to: string) =>
        Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
    const elapsedInYear = daysBetween(jan1, today);
    const toDay = (spec: DaySpec) =>
        "ago" in spec
            ? addDays(today, -spec.ago)
            : addDays(jan1, Math.floor(spec.inYear * elapsedInYear));
    const [{ todayStart, monthStart }] = await dataSource.query(
        `SELECT
            (date_trunc('day', now() AT TIME ZONE 'Europe/Paris') AT TIME ZONE 'Europe/Paris') AS "todayStart",
            (date_trunc('month', now() AT TIME ZONE 'Europe/Paris') AT TIME ZONE 'Europe/Paris') AS "monthStart"`,
    );
    const monthStartMs = new Date(monthStart).getTime();
    // Instant d'une action datée d'un jour : le soir (vers 19 h, Paris),
    // jamais après maintenant.
    const at = (day: string) =>
        new Date(
            Math.min(
                new Date(todayStart).getTime() +
                    daysBetween(today, day) * DAY_MS +
                    19 * 60 * 60 * 1000,
                now - 60 * 1000,
            ),
        );

    // --- Utilisateurs --------------------------------------------------------
    const usersByKey = new Map<string, User>();
    // Historique d'actions par utilisateur (clé = userKey)
    const actionsByUser = new Map<string, PendingAction[]>();
    for (const u of usersData) actionsByUser.set(u.key, []);

    for (const u of usersData) {
        const user = u.googleId
            ? User.create({
                  email: u.email,
                  googleId: u.googleId,
                  hashedPassword: null,
                  userName: u.userName,
                  role: u.role,
                  level: 1,
                  xp: 0,
                  emailVerifiedAt: new Date(),
              })
            : await register(u.email, PASSWORD, u.userName, u.role, true);
        user.avatar = u.avatar ?? null;
        user.banner = u.banner ?? null;
        user.bio = u.bio ?? null;
        user.isLibraryPublic = u.isLibraryPublic ?? false;
        await user.save();
        usersByKey.set(u.key, user);
    }
    console.log(`👤 ${usersData.length} utilisateurs créés`);

    // Les actions sans date imposée sont réparties, dans l'ordre où elles
    // sont consignées, sur les 90 derniers jours (jamais dans le futur,
    // quel que soit leur nombre).
    const pushAction = (
        userKey: string,
        type: UserActionType,
        input: ActionInput = {},
    ) => {
        actionsByUser.get(userKey)!.push({
            type,
            at: input.at,
            targetId: input.targetId,
            metadata: input.metadata
                ? JSON.stringify(input.metadata)
                : undefined,
            xpKey: input.xpKey,
            xp: input.xp,
        });
    };

    // Critique + bonus détaillé, métadonnées et clés comme `createReview`.
    const pushReviewActions = (
        userKey: string,
        review: BookReview,
        book: Book,
        at?: Date,
    ) => {
        pushAction(userKey, UserActionType.REVIEW_CREATED, {
            targetId: review.id,
            metadata: { bookTitle: book.title, rating: review.rating },
            xpKey: xpKeys.book(book.id),
            at,
        });
        const text = review.reviewText;
        if (text && text.length > DETAILED_THRESHOLD) {
            pushAction(userKey, UserActionType.DETAILED_REVIEW_BONUS, {
                targetId: review.id,
                metadata: { bookTitle: book.title, textLength: text.length },
                xpKey: xpKeys.book(book.id),
                at,
            });
        }
    };

    // L'XP « critique jugée utile » revient à l'auteur de la critique.
    const pushHelpfulVote = (
        ownerKey: string,
        review: BookReview,
        voter: User,
    ) =>
        pushAction(ownerKey, UserActionType.REVIEW_VOTED_HELPFUL, {
            targetId: review.id,
            metadata: { voterId: voter.id, voterName: voter.userName },
            xpKey: xpKeys.helpfulVote(review.id, voter.id),
        });

    // --- Catégories ----------------------------------------------------------
    const admin = usersByKey.get("admin")!;
    const categoriesByName = new Map<string, Category>();
    for (const name of categoriesData) {
        const category = Category.create({ name, createdBy: admin });
        await category.save();
        categoriesByName.set(name, category);
    }
    console.log(`🏷️  ${categoriesData.length} catégories créées`);

    // --- Auteurs -------------------------------------------------------------
    const authorsByKey = new Map<string, Author>();
    for (const a of authorsData) {
        const author = Author.create({
            firstname: a.firstname,
            lastname: a.lastname,
            birthDate: a.birthDate,
            nationality: a.nationality,
            biography: a.biography,
            wikipediaUrl: a.wikipediaUrl,
            officialWebsite: a.officialWebsite,
            user: usersByKey.get(a.creator)!,
        });
        await author.save();
        authorsByKey.set(a.key, author);
        pushAction(a.creator, UserActionType.AUTHOR_ADDED, {
            targetId: author.id,
            metadata: { firstname: a.firstname, lastname: a.lastname },
            xpKey: xpKeys.author(author.id),
        });
    }
    console.log(`✍️  ${authorsData.length} auteurs créés`);

    // --- Livres --------------------------------------------------------------
    const booksByKey = new Map<string, Book>();
    for (const b of booksData) {
        const book = Book.create({
            title: b.title,
            summary: b.summary,
            author: authorsByKey.get(b.author)!,
            category: categoriesByName.get(b.category)!,
            isbn13: b.isbn13,
            pageCount: b.pageCount,
            publishedYear: b.publishedYear,
            language: b.language,
            publisher: b.publisher,
            format: b.format,
            coverUrl: b.coverUrl ?? (b.cover ? coverFor(b.isbn13) : undefined),
            isImported: b.isImported,
            user: usersByKey.get(b.creator)!,
        });
        await book.save();
        booksByKey.set(b.key, book);
        pushAction(
            b.creator,
            b.isImported
                ? UserActionType.BOOK_IMPORTED
                : UserActionType.BOOK_ADDED,
            {
                targetId: book.id,
                metadata: { title: b.title },
                xpKey: xpKeys.isbn13(b.isbn13),
            },
        );
    }
    console.log(`📚 ${booksData.length} livres créés`);

    // --- Bibliothèques -------------------------------------------------------
    // Jours de fin de lecture par lecteur, pour le défi annuel.
    const finishedDaysByUser = new Map<string, string[]>();
    // clé = `${userKey}|${bookKey}`
    const entriesByKey = new Map<string, UserBook>();
    for (const l of libraryData) {
        const startedAt = l.started ? toDay(l.started) : null;
        const finishedAt = l.finished ? toDay(l.finished) : null;
        const book = booksByKey.get(l.book)!;
        const entry = UserBook.create({
            user: usersByKey.get(l.user)!,
            book,
            status: l.status,
            startedAt,
            finishedAt,
            readingNumber: l.readingNumber ?? 1,
            isFavorite: l.isFavorite ?? false,
            favoriteRank: l.favoriteRank ?? null,
        });
        await entry.save();
        entriesByKey.set(`${l.user}|${l.book}`, entry);
        // Ajouté au plus tard au début de la lecture ou à la première séance
        // (une relecture a commencé bien avant son `startedAt`).
        const addedOn = [
            startedAt,
            ...sessionsData
                .filter((x) => x.user === l.user && x.book === l.book)
                .map((x) => toDay(x.day)),
        ]
            .filter((day): day is string => day !== null)
            .sort()[0];
        pushAction(l.user, UserActionType.BOOK_ADDED_TO_LIBRARY, {
            targetId: entry.id,
            metadata: { title: book.title },
            xpKey: xpKeys.book(book.id),
            at: addedOn ? at(addedOn) : undefined,
        });
        if (finishedAt) {
            pushAction(l.user, UserActionType.BOOK_FINISHED, {
                targetId: entry.id,
                metadata: { to: ReadingStatus.READ, title: book.title },
                xpKey: xpKeys.book(book.id),
                at: at(finishedAt),
            });
            const days = finishedDaysByUser.get(l.user) ?? [];
            finishedDaysByUser.set(l.user, [...days, finishedAt]);
        }
    }
    console.log(`📖 ${libraryData.length} entrées de bibliothèque créées`);

    // --- Carnet de lecture ---------------------------------------------------
    const lastPageByReading = new Map<string, number>();
    const readingDaysByUser = new Map<string, Set<string>>();
    for (const x of sessionsData) {
        const entry = entriesByKey.get(`${x.user}|${x.book}`)!;
        const reading = x.reading ?? 1;
        const readOn = toDay(x.day);
        const where = `${x.user} / ${x.book} / lecture ${reading} / ${readOn}`;
        const readingKey = `${entry.id}|${reading}`;
        const previousPage = lastPageByReading.get(readingKey) ?? 0;
        const isCurrent = reading === entry.readingNumber;
        const invariants: [boolean, string][] = [
            [reading <= entry.readingNumber, "lecture à venir"],
            [x.page > previousPage, "page non croissante"],
            [
                entry.book.pageCount === 0 || x.page <= entry.book.pageCount,
                "page au-delà du livre",
            ],
            [(x.note ?? "").length <= 2000, "note trop longue"],
            [
                !isCurrent || !entry.startedAt || readOn >= entry.startedAt,
                "séance avant le début de la lecture",
            ],
            [
                (isCurrent && entry.status !== ReadingStatus.READ) ||
                    !entry.finishedAt ||
                    readOn <= entry.finishedAt,
                "séance après la fin de la lecture",
            ],
        ];
        for (const [ok, message] of invariants) {
            if (!ok) throw new Error(`Séance invalide (${where}) : ${message}`);
        }
        lastPageByReading.set(readingKey, x.page);

        const session = await ReadingSession.create({
            userBook: entry,
            readingNumber: reading,
            page: x.page,
            readOn,
            note: x.note ?? null,
            isShared: x.shared ?? false,
            createdAt: at(readOn),
        }).save();

        // Comme `syncSharedNoteAction` : 0 XP, jamais le texte de la note.
        if (session.isShared && session.note) {
            pushAction(x.user, UserActionType.READING_NOTE_SHARED, {
                targetId: session.id,
                metadata: {
                    bookId: entry.book.id,
                    userBookId: entry.id,
                    title: entry.book.title,
                    page: session.page,
                },
                at: at(readOn),
            });
        }
        const days = readingDaysByUser.get(x.user) ?? new Set<string>();
        readingDaysByUser.set(x.user, days.add(readOn));
    }

    // XP de régularité, comme `grantReadingProgressXp` pour des séances
    // saisies le jour même : 5 XP par jour de lecture, bonus à chaque
    // septième jour consécutif.
    for (const [userKey, daySet] of readingDaysByUser) {
        const rewarded: string[] = [];
        const streaks = new Set<string>();
        for (const day of [...daySet].sort()) {
            pushAction(userKey, UserActionType.READING_DAY, {
                metadata: { day },
                xpKey: xpKeys.readingDay(day),
                at: at(day),
            });
            const milestones = streakMilestoneDays(rewarded, day);
            rewarded.push(day);
            for (const [i, milestone] of milestones.entries()) {
                if (streaks.has(milestone)) continue;
                streaks.add(milestone);
                pushAction(userKey, UserActionType.READING_STREAK, {
                    metadata: { days: (i + 1) * STREAK_LENGTH },
                    xpKey: xpKeys.readingStreak(milestone),
                    at: at(day),
                });
            }
        }
    }
    console.log(`📝 ${sessionsData.length} séances de lecture créées`);

    // --- Défis de lecture (année en cours) ----------------------------------
    // Comme `checkReadingGoal` : la lecture qui atteint l'objectif rapporte
    // l'XP du défi, une fois par année.
    for (const g of goalsData) {
        const goal = await ReadingGoal.create({
            user: usersByKey.get(g.user)!,
            year,
            target: g.target,
        }).save();
        const readThisYear = (finishedDaysByUser.get(g.user) ?? [])
            .filter((day) => day.startsWith(`${year}-`))
            .sort();
        if (readThisYear.length >= g.target) {
            pushAction(g.user, UserActionType.READING_GOAL_REACHED, {
                targetId: goal.id,
                metadata: { year, target: g.target },
                xpKey: xpKeys.readingGoal(year),
                xp: readingGoalXp(g.target),
                at: at(readThisYear[g.target - 1]),
            });
        }
    }
    console.log(`🎯 ${goalsData.length} défis de lecture créés`);

    // --- Critiques -----------------------------------------------------------
    // clé = `${userKey}|${bookKey}`
    const reviewsByKey = new Map<string, BookReview>();
    for (const r of reviewsData) {
        const review = BookReview.create({
            rating: r.rating,
            reviewText: r.text,
            user: usersByKey.get(r.user)!,
            book: booksByKey.get(r.book)!,
        });
        await review.save();
        reviewsByKey.set(`${r.user}|${r.book}`, review);
        pushReviewActions(r.user, review, booksByKey.get(r.book)!);
    }
    console.log(`⭐ ${reviewsData.length} critiques créées`);

    // --- Votes ---------------------------------------------------------------
    let voteCount = 0;
    for (const v of votesData) {
        const review = reviewsByKey.get(`${v.reviewUser}|${v.reviewBook}`);
        if (!review) continue;
        if (v.user === v.reviewUser) continue; // garde-fou : pas de vote sur sa propre critique
        const vote = BookReviewVote.create({
            isHelpful: v.helpful,
            user: usersByKey.get(v.user)!,
            review,
        });
        await vote.save();
        voteCount++;
        if (v.helpful) {
            pushHelpfulVote(v.reviewUser, review, usersByKey.get(v.user)!);
        }
    }
    console.log(`👍 ${voteCount} votes créés`);

    // --- Citations -----------------------------------------------------------
    // Comme `addQuote` / `toggleQuoteLike` : XP d'ajout une fois par livre,
    // XP de like une fois par lecteur, action de fil pour les publiques.
    let quoteLikeCount = 0;
    const quoteXpGranted = new Set<string>();
    for (const q of quotesData) {
        const book = booksByKey.get(q.book)!;
        if (q.text.length > 1000)
            throw new Error(`Citation trop longue (${q.key})`);
        if (q.page && book.pageCount > 0 && q.page > book.pageCount) {
            throw new Error(`Citation au-delà du livre (${q.key})`);
        }
        const quote = await Quote.create({
            user: usersByKey.get(q.user)!,
            book,
            text: q.text,
            page: q.page ?? null,
            isPrivate: q.isPrivate ?? false,
            hasSpoiler: q.hasSpoiler ?? false,
        }).save();
        if (!quoteXpGranted.has(`${q.user}|${q.book}`)) {
            quoteXpGranted.add(`${q.user}|${q.book}`);
            pushAction(q.user, UserActionType.QUOTE_ADDED, {
                targetId: book.id,
                metadata: { bookId: book.id, title: book.title },
                xpKey: xpKeys.book(book.id),
            });
        }
        if (quote.isPrivate) continue;
        pushAction(q.user, UserActionType.QUOTE_SHARED, {
            targetId: quote.id,
            metadata: {
                bookId: book.id,
                title: book.title,
                page: quote.page,
                text: quote.text,
                hasSpoiler: quote.hasSpoiler,
            },
        });
        for (const liker of q.likedBy ?? []) {
            if (liker === q.user) continue; // garde-fou : pas de like sur sa propre citation
            await QuoteLike.create({
                user: usersByKey.get(liker)!,
                quote,
            }).save();
            quoteLikeCount++;
            pushAction(q.user, UserActionType.QUOTE_LIKE_RECEIVED, {
                targetId: quote.id,
                xpKey: xpKeys.quoteLike(quote.id, usersByKey.get(liker)!.id),
            });
        }
    }
    console.log(
        `❝ ${quotesData.length} citations créées, ${quoteLikeCount} likes`,
    );

    // --- Listes ---------------------------------------------------------------
    // Comme `setBookInLists` / `syncBookListPublication` : positions 0…n-1,
    // annonce du fil pour une publique d'au moins 3 livres, XP une fois.
    let bookListItemCount = 0;
    const firstListXpGranted = new Set<string>();
    for (const l of bookListsData) {
        if (l.name.length > 80)
            throw new Error(`Nom de liste trop long (${l.name})`);
        const list = await BookList.create({
            user: usersByKey.get(l.user)!,
            name: l.name,
            description: l.description ?? null,
            isPrivate: l.isPrivate,
        }).save();
        for (const [position, it] of l.items.entries()) {
            await BookListItem.create({
                list,
                book: booksByKey.get(it.book)!,
                position,
                note: it.note ?? null,
            }).save();
            bookListItemCount++;
        }
        if (l.isPrivate || l.items.length < PUBLICATION_MIN_ITEMS) continue;
        pushAction(l.user, UserActionType.BOOK_LIST_SHARED, {
            targetId: list.id,
            metadata: {
                name: list.name,
                itemCount: l.items.length,
                books: l.items.slice(0, 3).map((it) => {
                    const book = booksByKey.get(it.book)!;
                    return { id: book.id, title: book.title };
                }),
            },
        });
        if (!firstListXpGranted.has(l.user)) {
            firstListXpGranted.add(l.user);
            pushAction(l.user, UserActionType.BOOK_LIST_PUBLISHED, {
                targetId: list.id,
                xpKey: xpKeys.firstPublicList(),
            });
        }
    }
    console.log(
        `📜 ${bookListsData.length} listes créées, ${bookListItemCount} livres rangés`,
    );

    // --- Recommandations -----------------------------------------------------
    for (const rec of recommendationsData) {
        const recommendation = BookRecommendation.create({
            user: usersByKey.get(rec.user)!,
            book: booksByKey.get(rec.book)!,
        });
        await recommendation.save();
        // Comme `recommendBook` : la cible est le livre (lien du fil).
        const book = booksByKey.get(rec.book)!;
        pushAction(rec.user, UserActionType.BOOK_RECOMMENDED, {
            targetId: book.id,
            metadata: { title: book.title },
            xpKey: xpKeys.book(book.id),
        });
    }
    console.log(`🤝 ${recommendationsData.length} recommandations créées`);

    // -----------------------------------------------------------------------
    // Cas de charge
    //   1. Une masse de critiques sur un même livre (pagination).
    //   2. Un lecteur « doyen » poussé au moins au niveau maximum des titres
    //      (10) ; l'XP n'étant pas plafonné, son catalogue le fait dépasser.
    // Ces utilisateurs supplémentaires rejoignent le calcul d'XP via
    // `extraXpUsers` ; `targetLevel` déclenche un complément d'actions.
    // -----------------------------------------------------------------------
    const extraXpUsers: { key: string; targetLevel?: number }[] = [];

    const popularBook = booksByKey.get(POPULAR_BOOK_KEY)!;
    const popularTitle = booksData.find(
        (b) => b.key === POPULAR_BOOK_KEY,
    )!.title;

    const fillerShort = [
        "Un classique indémodable.",
        "Bof, un peu surcoté à mon goût.",
        "Glaçant et brillant.",
        "Je n'ai pas réussi à entrer dedans.",
        "Lecture marquante, à conseiller.",
        "Dérangeant, dans le bon sens.",
        "Daté par endroits mais puissant.",
        "Une claque littéraire.",
    ];
    const fillerLong = [
        "Relu des années après, l'effet est intact : la mécanique de l'oppression y est décrite avec une précision presque clinique. Ce qui frappe, c'est moins l'intrigue que la lente érosion de la capacité à penser par soi-même. Un livre dont chaque page résonne avec une actualité dérangeante.",
        "Difficile de rester indifférent face à ce huis clos mental. L'auteur ne cherche pas à séduire mais à alerter, et c'est précisément ce qui rend la lecture si inconfortable et si nécessaire. La dernière partie, en particulier, m'a hanté longtemps après avoir refermé le livre.",
    ];

    // Clés des critiques figurantes, pour les votes du doyen.
    const fillerReviewRefs: { reviewKey: string; ownerKey: string }[] = [];

    for (let i = 1; i <= FILLER_REVIEWERS; i++) {
        const key = `filler${i}`;
        const num = String(i).padStart(2, "0");
        const user = await register(
            `lecteur${num}@nuitdencre.test`,
            PASSWORD,
            `Lecteur ${num}`,
            Roles.User,
            true,
        );
        usersByKey.set(key, user);
        actionsByUser.set(key, []);
        extraXpUsers.push({ key });

        // Entrée de bibliothèque (lu) sur le livre populaire.
        const startedAt = addDays(today, -(i + 30));
        const finishedAt = addDays(today, -i);
        const entry = UserBook.create({
            user,
            book: popularBook,
            status: ReadingStatus.READ,
            startedAt,
            finishedAt,
            isFavorite: false,
            favoriteRank: null,
        });
        await entry.save();
        pushAction(key, UserActionType.BOOK_ADDED_TO_LIBRARY, {
            targetId: entry.id,
            metadata: { title: popularTitle },
            xpKey: xpKeys.book(popularBook.id),
            at: at(startedAt),
        });
        pushAction(key, UserActionType.BOOK_FINISHED, {
            targetId: entry.id,
            metadata: { to: ReadingStatus.READ, title: popularTitle },
            xpKey: xpKeys.book(popularBook.id),
            at: at(finishedAt),
        });

        // Critique variée : certaines détaillées, certaines courtes,
        // une sur cinq sans texte (note seule).
        const noText = i % 5 === 0;
        const detailed = i % 5 === 2;
        const text = noText
            ? undefined
            : detailed
              ? fillerLong[i % fillerLong.length]
              : fillerShort[i % fillerShort.length];
        const rating = 2 + (i % 4); // 2 → 5

        const review = BookReview.create({
            rating,
            reviewText: text,
            user,
            book: popularBook,
        });
        await review.save();
        const reviewKey = `${key}|${POPULAR_BOOK_KEY}`;
        reviewsByKey.set(reviewKey, review);
        fillerReviewRefs.push({ reviewKey, ownerKey: key });
        pushReviewActions(key, review, popularBook);
    }
    console.log(
        `🧑‍🤝‍🧑 ${FILLER_REVIEWERS} lecteurs figurants + critiques sur « ${popularTitle} »`,
    );

    // --- Doyen : lecteur poussé au niveau maximum ---------------------------
    const powerReviewText = (title: string) =>
        `Après tant de lectures, « ${title} » conserve une place à part dans ma bibliothèque. ` +
        "On y revient comme à un repère : chaque relecture en révèle une strate nouvelle, " +
        "une nuance qu'on avait laissée filer. C'est le genre d'ouvrage qui ne se referme " +
        "jamais vraiment et continue de dialoguer avec tout ce qu'on lira ensuite.";

    const doyen = await register(
        "doyen@nuitdencre.test",
        PASSWORD,
        "Doyen",
        Roles.User,
        true,
    );
    usersByKey.set("power", doyen);
    actionsByUser.set("power", []);
    extraXpUsers.push({ key: "power", targetLevel: 10 });

    // Le doyen a lu, critiqué (en détail) et recommandé l'ensemble du catalogue,
    // hormis les livres `untouched` qui doivent rester sans critique.
    const doyenStartedAt = addDays(today, -200);
    const doyenFinishedAt = addDays(today, -120);
    for (const b of booksData.filter((b) => !b.untouched)) {
        const book = booksByKey.get(b.key)!;

        const entry = UserBook.create({
            user: doyen,
            book,
            status: ReadingStatus.READ,
            startedAt: doyenStartedAt,
            finishedAt: doyenFinishedAt,
            isFavorite: false,
            favoriteRank: null,
        });
        await entry.save();
        pushAction("power", UserActionType.BOOK_ADDED_TO_LIBRARY, {
            targetId: entry.id,
            metadata: { title: b.title },
            xpKey: xpKeys.book(book.id),
            at: at(doyenStartedAt),
        });
        pushAction("power", UserActionType.BOOK_FINISHED, {
            targetId: entry.id,
            metadata: { to: ReadingStatus.READ, title: b.title },
            xpKey: xpKeys.book(book.id),
            at: at(doyenFinishedAt),
        });

        const review = BookReview.create({
            rating: 5,
            reviewText: powerReviewText(b.title),
            user: doyen,
            book,
        });
        await review.save();
        reviewsByKey.set(`power|${b.key}`, review);
        pushReviewActions("power", review, book);

        const reco = BookRecommendation.create({ user: doyen, book });
        await reco.save();
        pushAction("power", UserActionType.BOOK_RECOMMENDED, {
            targetId: book.id,
            metadata: { title: b.title },
            xpKey: xpKeys.book(book.id),
        });
    }

    // Le doyen juge utiles quelques critiques figurantes (alimente le tri
    // « helpful » sur le livre populaire et récompense leurs auteurs).
    const votesToCast = Math.min(8, fillerReviewRefs.length);
    for (let i = 0; i < votesToCast; i++) {
        const { reviewKey, ownerKey } = fillerReviewRefs[i];
        const review = reviewsByKey.get(reviewKey)!;
        const vote = BookReviewVote.create({
            isHelpful: true,
            user: doyen,
            review,
        });
        await vote.save();
        pushHelpfulVote(ownerKey, review, doyen);
    }
    console.log(
        `🎖️  Doyen créé (catalogue complet lu/critiqué/recommandé, ${votesToCast} votes émis)`,
    );

    // --- Actions de complétion ----------------------------------------------
    // Métadonnées comme `updateBook` / `updateAuthor` (titre, ou prénom et nom).
    for (const c of completionActions) {
        if (c.type === UserActionType.BOOK_COMPLETED) {
            const book = booksByKey.get(c.target)!;
            pushAction(c.user, c.type, {
                targetId: book.id,
                metadata: { title: book.title },
                xpKey: xpKeys.book(book.id),
            });
        } else {
            const author = authorsByKey.get(c.target)!;
            pushAction(c.user, c.type, {
                targetId: author.id,
                metadata: {
                    firstname: author.firstname,
                    lastname: author.lastname,
                },
                xpKey: xpKeys.author(author.id),
            });
        }
    }

    // --- Persistance des UserActions + recalcul niveau/XP --------------------
    // Base + utilisateurs supplémentaires (figurants, doyen).
    const xpUsers: { key: string; targetLevel?: number }[] = [
        ...usersData.map((u) => ({ key: u.key })),
        ...extraXpUsers,
    ];

    // Les actions sans date se répartissent avant le mois en cours ; seules
    // les dernières de quelques lecteurs (MONTH_TAIL) tombent dans le mois,
    // pour un podium mensuel rempli dès le 1er (admin exclu du classement).
    const spreadEnd = monthStartMs - 60 * 60 * 1000;
    for (const [userKey, count] of Object.entries(MONTH_TAIL)) {
        const tail = actionsByUser
            .get(userKey)!
            .filter((a) => !a.at)
            .slice(-count);
        tail.forEach((a, i) => {
            a.at = new Date(
                monthStartMs + ((i + 1) / (count + 1)) * (now - monthStartMs),
            );
        });
    }

    for (const xu of xpUsers) {
        const actions = actionsByUser.get(xu.key)!;
        const user = usersByKey.get(xu.key)!;

        let xp = 0;
        let level = 1;

        const persist = async (a: PendingAction, createdAt: Date) => {
            const gained = a.xp ?? ActionXPMap[a.type];
            await UserActions.create({
                user,
                type: a.type,
                xp: gained,
                createdAt,
                targetId: a.targetId,
                metadata: a.metadata,
            }).save();
            if (a.xpKey) {
                await XpGrant.create({
                    user,
                    type: a.type,
                    xpKey: a.xpKey,
                }).save();
            }
            const result = addUserXP(xp, level, gained);
            xp = result.newXP;
            level = result.newLevel;
        };

        // Les actions sans date se répartissent, dans leur ordre, entre
        // J-90 et la fin de la plage ; toutes sont ensuite persistées dans
        // l'ordre chronologique.
        const undated = actions.filter((a) => !a.at);
        const spreadStart = now - 90 * DAY_MS;
        const step = (spreadEnd - spreadStart) / Math.max(undated.length, 1);
        const dated = actions.map((a) => ({
            action: a,
            createdAt:
                a.at ?? new Date(spreadStart + undated.indexOf(a) * step),
        }));
        dated.sort((x, y) => x.createdAt.getTime() - y.createdAt.getTime());
        for (const { action, createdAt } of dated) {
            await persist(action, createdAt);
        }

        // Complément jusqu'au niveau cible : des jalons de lecture
        // (BOOK_FINISHED sans cible ni clé), datés avant la plage répartie.
        let padding = 0;
        while (xu.targetLevel && level < xu.targetLevel) {
            await persist(
                {
                    type: UserActionType.BOOK_FINISHED,
                    metadata: JSON.stringify({ note: "Jalon de lecture" }),
                },
                new Date(spreadStart - (padding + 1) * 6 * 60 * 60 * 1000),
            );
            padding++;
        }

        user.xp = xp;
        user.level = level;
        await user.save();
        console.log(
            `   ↳ ${user.userName} : niveau ${level}, ${xp} XP, ${actions.length + padding} actions`,
        );
    }

    // --- Abonnements (follows) ----------------------------------------------
    // Aucun XP associé : purs inserts relationnels. On écarte l'auto-suivi et
    // les doublons pour respecter la contrainte d'unicité de l'entité.
    const seenFollows = new Set<string>();
    let followCount = 0;
    for (const f of followsData) {
        if (f.follower === f.following) continue;
        const pairKey = `${f.follower}|${f.following}`;
        if (seenFollows.has(pairKey)) continue;
        seenFollows.add(pairKey);

        const follow = UserFollow.create({
            follower: usersByKey.get(f.follower)!,
            following: usersByKey.get(f.following)!,
        });
        await follow.save();
        followCount++;
    }
    console.log(`🔗 ${followCount} abonnements créés`);

    // --- Commentaires de critiques ------------------------------------------
    // Liste plate, aucun XP associé. Accrochés aux critiques via `reviewsByKey`.
    let commentCount = 0;
    for (const c of commentsData) {
        const review = reviewsByKey.get(c.review)!;
        const comment = BookReviewComment.create({
            content: c.content,
            user: usersByKey.get(c.user)!,
            review,
        });
        await comment.save();
        commentCount++;
    }
    console.log(`💬 ${commentCount} commentaires de critiques créés`);

    // --- Bannières de site ---------------------------------------------------
    for (const b of bannersData) {
        await SiteBanner.create({
            ...b,
            message: b.message ?? null,
            actionLabel: b.actionLabel ?? null,
            actionUrl: b.actionUrl ?? null,
            createdBy: admin,
        }).save();
    }
    console.log(`📢 ${bannersData.length} bannières créées (1 active)`);

    // --- Compte supprimé (RGPD) ----------------------------------------------
    // Le compte contribue normalement puis est effacé via le vrai service :
    // ses critiques, recommandation, commentaire, livre et auteur restent en
    // base avec un userId NULL (« Lecteur supprimé » côté front).
    const departed = await register(
        "parti@nuitdencre.test",
        PASSWORD,
        "LecteurParti",
        Roles.User,
    );
    const calvino = await Author.create({
        firstname: "Italo",
        lastname: "Calvino",
        birthDate: "1923-10-15",
        nationality: "it",
        biography:
            "Écrivain italien, conteur des Villes invisibles et architecte de récits combinatoires.",
        wikipediaUrl: "https://fr.wikipedia.org/wiki/Italo_Calvino",
        user: departed,
    }).save();
    const voyageur = await Book.create({
        title: "Si par une nuit d'hiver un voyageur",
        summary:
            "Un lecteur commence un roman, puis un autre, puis un autre : dix débuts de livres enchâssés dans une enquête sur l'acte même de lire.",
        author: calvino,
        category: categoriesByName.get("Roman")!,
        isbn13: fakeIsbn13(998),
        pageCount: 288,
        publishedYear: 1979,
        language: "fr",
        publisher: "Points",
        format: "pocket",
        coverUrl: placeholderCover("voyageur"),
        isImported: false,
        user: departed,
    }).save();
    await UserBook.create({
        user: departed,
        book: voyageur,
        status: ReadingStatus.READ,
        startedAt: addDays(today, -40),
        finishedAt: addDays(today, -30),
    }).save();
    const departedReview = await BookReview.create({
        rating: 4,
        reviewText:
            "Un vertige de lecteur : on se fait piéger à chaque chapitre, et on en redemande.",
        user: departed,
        book: voyageur,
    }).save();
    await BookReview.create({
        rating: 2,
        reviewText: "Trop long pour moi, j'ai décroché à la moitié.",
        user: departed,
        book: booksByKey.get("dune")!,
    }).save();
    await BookRecommendation.create({
        user: departed,
        book: booksByKey.get("dune")!,
    }).save();
    await BookReviewComment.create({
        content:
            "Je découvre ta critique trop tard, mais elle m'a donné envie de m'y remettre.",
        user: departed,
        review: reviewsByKey.get("elise|dune")!,
    }).save();
    await BookReviewComment.create({
        content: "Ravie qu'il t'ait plu autant qu'à moi !",
        user: usersByKey.get("elise")!,
        review: departedReview,
    }).save();
    await BookReviewVote.create({
        isHelpful: true,
        user: departed,
        review: reviewsByKey.get("elise|1984")!,
    }).save();
    await BookReviewVote.create({
        isHelpful: true,
        user: usersByKey.get("marc")!,
        review: departedReview,
    }).save();
    await UserFollow.create({
        follower: departed,
        following: usersByKey.get("elise")!,
    }).save();
    // Citation publique (anonymisée) et privée (supprimée) à l'effacement.
    await Quote.create({
        user: departed,
        book: booksByKey.get("petitprince")!,
        text: "On ne voit bien qu'avec le cœur. L'essentiel est invisible pour les yeux.",
        page: 72,
    }).save();
    await Quote.create({
        user: departed,
        book: booksByKey.get("petitprince")!,
        text: "Citation privée d'un compte effacé : ne doit apparaître nulle part.",
        isPrivate: true,
    }).save();
    await eraseUserAccount(departed.id);
    console.log(
        "🕳️  Compte « LecteurParti » effacé (critiques, livre, auteur et commentaire anonymisés)",
    );

    // --- Notifications de démonstration --------------------------------------
    // Compte des captures : chaque type de notification, réparti sur toutes les
    // périodes (aujourd'hui, hier, cette semaine, plus tôt), nouvelles et vues
    // mêlées. Les lignes reçues par Élise sont d'abord vieillies (créées « à
    // l'instant » par le seed), puis quelques-unes ramenées à des dates récentes.
    const elise = usersByKey.get("elise")!;
    const eliseDune = reviewsByKey.get("elise|dune")!;
    const elise1984 = reviewsByKey.get("elise|1984")!;
    for (const key of ["marc", "nora", "insomniaque", "gaspard"]) {
        await dataSource.query(
            `INSERT INTO "book_review_vote" ("isHelpful", "userId", "reviewId")
             VALUES (true, $1, $2)
             ON CONFLICT ("userId", "reviewId") DO UPDATE SET "isHelpful" = true`,
            [usersByKey.get(key)!.id, eliseDune.id],
        );
    }
    const spoilerComment = await BookReviewComment.create({
        content:
            "Je ne suis pas d'accord sur le début, il faut tenir cent pages. Mais ensuite ||la mort du duc Leto|| m'a laissé sans voix.",
        user: usersByKey.get("nora")!,
        review: eliseDune,
    }).save();
    const ago = (ms: number) => new Date(now - ms);
    const HOUR = 60 * 60 * 1000;
    // Tout ce qu'Élise a reçu part entre 10 et 70 jours en arrière.
    const spread = `${DAY_MS} * (10 + (row_number() OVER (ORDER BY t.id)) * 3 % 60) * interval '1 millisecond'`;
    await dataSource.query(
        `UPDATE "user_follow" f SET "createdAt" = now() - x.age
         FROM (SELECT t.id, ${spread} AS age FROM "user_follow" t WHERE t."followingId" = $1) x
         WHERE f.id = x.id`,
        [elise.id],
    );
    for (const table of ["book_review_comment", "book_review_vote"]) {
        await dataSource.query(
            `UPDATE "${table}" c SET "createdAt" = now() - x.age
             FROM (SELECT t.id, ${spread} AS age FROM "${table}" t
                   JOIN "book_review" r ON r.id = t."reviewId" WHERE r."userId" = $1) x
             WHERE c.id = x.id`,
            [elise.id],
        );
    }
    await dataSource.query(
        `UPDATE "quote_like" l SET "createdAt" = now() - x.age
         FROM (SELECT t.id, ${spread} AS age FROM "quote_like" t
               JOIN "quote" q ON q.id = t."quoteId" WHERE q."userId" = $1) x
         WHERE l.id = x.id`,
        [elise.id],
    );
    // Puis les plus récentes, une par type et par période.
    const setDate = (
        table: string,
        where: string,
        params: unknown[],
        date: Date,
    ) =>
        dataSource.query(
            `UPDATE "${table}" SET "createdAt" = $1 WHERE ${where}`,
            [date, ...params],
        );
    const id = (key: string) => usersByKey.get(key)!.id;
    const eliseQuote = `"quoteId" = (SELECT id FROM "quote" WHERE "userId" = $2 AND text LIKE $3)`;
    // Aujourd'hui (nouvelles).
    await setDate(
        "book_review_vote",
        `"reviewId" = $2 AND "userId" = $3`,
        [eliseDune.id, id("gaspard")],
        ago(6 * 60 * 1000),
    );
    await setDate(
        "book_review_comment",
        `id = $2`,
        [spoilerComment.id],
        ago(38 * 60 * 1000),
    );
    await setDate(
        "user_follow",
        `"followingId" = $2 AND "followerId" = $3`,
        [elise.id, id("nora")],
        ago(2 * HOUR),
    );
    await setDate(
        "quote_like",
        `${eliseQuote} AND "userId" = $4`,
        [elise.id, "Rien n'est plus imminent%", id("gaspard")],
        ago(5 * HOUR),
    );
    // Hier (vues).
    await setDate(
        "book_review_comment",
        `"reviewId" = $2 AND "userId" IS NULL`,
        [eliseDune.id],
        ago(30 * HOUR),
    );
    await setDate(
        "quote_like",
        `${eliseQuote} AND "userId" = $4`,
        [elise.id, "Il dort.%", id("marc")],
        ago(33 * HOUR),
    );
    // Cette semaine.
    await setDate(
        "book_review_vote",
        `"reviewId" = $2`,
        [elise1984.id],
        ago(3 * DAY_MS),
    );
    await setDate(
        "user_follow",
        `"followingId" = $2 AND "followerId" = $3`,
        [elise.id, id("marc")],
        ago(4 * DAY_MS),
    );
    // Requête directe : l'entité en mémoire n'a pas l'XP accordée depuis.
    await dataSource.query(
        `UPDATE "user" SET "notificationsSeenAt" = $1 WHERE id = $2`,
        [ago(24 * HOUR), elise.id],
    );
    console.log("🔔 Notifications de démonstration posées pour Élise");

    // --- Modération ----------------------------------------------------------
    // Une file de démonstration pour l'admin et Marc : trois sections remplies,
    // un contenu de l'admin que Marc ne peut pas juger, une fiche à corriger.
    // Élise et Nora reçoivent l'issue de leurs signalements, Le Doyen le
    // masquage de son commentaire.
    const spamComment = await BookReviewComment.create({
        content:
            "Retrouvez tous mes avis, et bien plus, sur mon blog : lien dans ma bio !",
        user: doyen,
        review: reviewsByKey.get("insomniaque|montecristo")!,
    }).save();
    const rudeComment = await BookReviewComment.create({
        content:
            "Il faut vraiment n'avoir rien compris pour écrire ça. Retourne lire tes bandes dessinées.",
        user: doyen,
        review: reviewsByKey.get("marc|1984")!,
    }).save();
    const report = (
        reporter: string,
        targetType: Report["targetType"],
        targetId: string,
        targetOwner: User | null,
        reason: Report["reason"],
        hoursAgo: number,
        extra: Partial<Report> = {},
    ) =>
        (
            Report.create({
                reporter: usersByKey.get(reporter)!,
                targetType,
                targetId,
                targetOwner,
                reason,
                details: null,
                ...extra,
            }) as Report
        )
            .save()
            .then((r) =>
                dataSource.query(
                    `UPDATE "report" SET "createdAt" = $1 WHERE id = $2`,
                    [ago(hoursAgo * HOUR), r.id],
                ),
            );
    // À traiter
    for (const [reporter, hours] of [
        ["elise", 30],
        ["nora", 20],
        ["filler1", 6],
    ] as const) {
        await report(
            reporter,
            "REVIEW_COMMENT",
            spamComment.id,
            doyen,
            "SPAM",
            hours,
        );
    }
    await report(
        "nora",
        "REVIEW",
        reviewsByKey.get("insomniaque|import_cat_autre")!.id,
        usersByKey.get("insomniaque")!,
        "UNMARKED_SPOILER",
        12,
        { details: "La fin est révélée dès la deuxième phrase." },
    );
    const orient = booksByKey.get("orient")!;
    await report(
        "elise",
        "BOOK",
        orient.id,
        orient.user ?? null,
        "WRONG_INFO",
        52,
        {
            details:
                "L'année indiquée est celle de la traduction, pas de la parution originale (1934).",
        },
    );
    await report(
        "nora",
        "REVIEW",
        reviewsByKey.get("admin|fondation")!.id,
        usersByKey.get("admin")!,
        "OTHER",
        3,
        { details: "La critique parle d'un autre livre que celui-ci." },
    );
    // Masqué : le commentaire blessant, jugé par l'admin
    await report(
        "elise",
        "REVIEW_COMMENT",
        rudeComment.id,
        doyen,
        "HARASSMENT",
        28,
        {
            status: "HIDDEN",
            resolvedAt: ago(26 * HOUR),
            resolvedBy: admin,
        },
    );
    await dataSource.query(
        `UPDATE "book_review_comment" SET "moderatedAt" = $1, "moderationReason" = 'HARASSMENT' WHERE id = $2`,
        [ago(26 * HOUR), rudeComment.id],
    );
    // Classé : un divulgâchage qui n'en était pas un
    await report(
        "nora",
        "REVIEW",
        reviewsByKey.get("marc|orient")!.id,
        usersByKey.get("marc")!,
        "UNMARKED_SPOILER",
        80,
        {
            status: "DISMISSED",
            resolvedAt: ago(50 * HOUR),
            resolvedBy: admin,
        },
    );
    console.log("🚩 7 signalements de démonstration (4 contenus à traiter)");

    // --- Admin .env ----------------------------------------------------------
    // Le TRUNCATE a supprimé l'admin créé au boot : on le restaure.
    await createAdmin();

    console.log("\n✅ Seed terminé.");
    console.log("   Comptes de test (mot de passe commun) :");
    for (const u of usersData) {
        console.log(
            `   • ${u.email}  (${u.role}${u.googleId ? ", compte Google, connexion impossible en local" : ""})`,
        );
    }
    console.log(
        `   • doyen@nuitdencre.test  (user, niveau ${usersByKey.get("power")!.level}, au-delà du niveau max affiché)`,
    );
    console.log(
        `   • lecteur01..${String(FILLER_REVIEWERS).padStart(2, "0")}@nuitdencre.test  (figurants, critiques de « ${popularTitle} »)`,
    );
    console.log("   Mot de passe : valeur de SEED_PASSWORD");

    await dataSource.destroy();
}

seed().catch(async (error) => {
    console.error("🚨 Échec du seed :", error);
    if (dataSource.isInitialized) await dataSource.destroy();
    process.exit(1);
});

/**
 * @fileoverview Router configuration for the application using React Router
 * @module router
 */

import App from "@/App";
import ProtectedRoute from "@/components/hoc/ProtectedRoute";
import PublicRoute from "@/components/hoc/PublicRoute";
import StaffRoute from "@/components/hoc/StaffRoute";
import Books from "@/pages/books/Books";
import ErrorElement from "@/components/UI/error/ErrorElement";
import { NocturneLoader } from "@/components/UI/loader";
import { lazy, ReactNode, Suspense } from "react";
import { LoaderConcept } from "@/types/types";
import {
    createBrowserRouter,
    RouterProvider,
    Navigate,
} from "react-router-dom";
import BookDetailsSkeleton from "@/components/UI/skeleton/BookDetailsSkeleton";
import BookCardSkeleton from "@/components/UI/skeleton/BookCardSkeleton";
import BookPreviewSkeleton from "@/components/UI/skeleton/BookPreviewSkeleton";
import AuthorDetailsSkeleton from "@/components/UI/skeleton/AuthorDetailsSkeleton";
import AuthorPageSkeleton from "@/components/UI/skeleton/AuthorPageSkeleton";
import FeedSkeleton from "@/components/UI/skeleton/FeedSkeleton";
import LeaderboardSkeleton from "@/components/UI/skeleton/LeaderboardSkeleton";
import NotificationsSkeleton from "@/components/UI/skeleton/NotificationsSkeleton";
import BookListSkeleton from "@/components/UI/skeleton/BookListSkeleton";
import LibrarySkeleton from "@/components/UI/skeleton/LibrarySkeleton";
import LibraryImportSkeleton from "@/components/UI/skeleton/LibraryImportSkeleton";
import ProfileSkeleton from "@/components/UI/skeleton/ProfileSkeleton";

/**
 *  Using lazy loading for pages
 * @description
 * Lazy loaded page components
 * These components are loaded only when needed, improving initial load time
 */
const Auth = lazy(() => import("@/pages/Auth"));
const ForgotPassword = lazy(() => import("@/pages/account/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/account/ResetPassword"));
const VerifyEmail = lazy(() => import("@/pages/account/VerifyEmail"));
const BookDetails = lazy(() => import("@/pages/books/BookDetails"));
const BookListPage = lazy(() => import("@/pages/BookListPage"));
const BookPreview = lazy(() => import("@/pages/books/BookPreview"));
const BookScribe = lazy(() => import("@/pages/books/BookScribe"));
const BookUpdate = lazy(() => import("@/pages/books/BookUpdate"));
const Authors = lazy(() => import("@/pages/authors/Authors"));
const AuthorScribe = lazy(() => import("@/pages/authors/AuthorScribe"));
const AuthorUpdate = lazy(() => import("@/pages/authors/AuthorUpdate"));
const AuthorDetails = lazy(() => import("@/pages/authors/AuthorDetails"));
const UserLibrary = lazy(() => import("@/pages/UserLibrary"));
const LibraryImport = lazy(() => import("@/pages/LibraryImport"));
const Admin = lazy(() => import("@/pages/Admin"));
const UserProfile = lazy(() => import("@/pages/UserProfile"));
const TermsOfUse = lazy(() => import("@/pages/TermsOfUse"));
const Contact = lazy(() => import("@/pages/Contact"));
const Fil = lazy(() => import("@/pages/Fil"));
const Classement = lazy(() => import("@/pages/Classement"));
const Notifications = lazy(() => import("@/pages/Notifications"));
const ReaderCarnet = lazy(() => import("@/pages/ReaderCarnet"));
const YearInReview = lazy(() => import("@/pages/YearInReview"));
const MyYearInReview = lazy(() => import("@/pages/MyYearInReview"));

/**
 * Router confirmation
 *
 * @description
 * Defines all routes in the application with their respective components
 * and protection levels
 */
/** Page chargée à la demande, derrière le squelette de sa mise en page. */
const withSkeleton = (skeleton: ReactNode, page: ReactNode) => (
    <Suspense fallback={skeleton}>{page}</Suspense>
);

/** Page chargée à la demande, derrière le loader de son domaine. */
const withLoader = (concept: LoaderConcept, page: ReactNode) =>
    withSkeleton(<NocturneLoader concept={concept} fullscreen label />, page);

const router = createBrowserRouter([
    {
        path: "/",
        element: <App />,
        errorElement: <ErrorElement />,
        children: [
            {
                index: true,
                element: <Navigate to="/books" replace />,
            },
            {
                path: "register",
                element: withLoader(
                    "medaillon",
                    <PublicRoute>
                        <Auth />
                    </PublicRoute>,
                ),
            },
            {
                path: "connexion",
                element: withLoader(
                    "medaillon",
                    <PublicRoute>
                        <Auth />
                    </PublicRoute>,
                ),
            },
            {
                path: "mot-de-passe-oublie",
                element: withLoader(
                    "medaillon",
                    <PublicRoute>
                        <ForgotPassword />
                    </PublicRoute>,
                ),
            },
            {
                path: "reinitialiser-mot-de-passe",
                element: withLoader("medaillon", <ResetPassword />),
            },
            {
                path: "verifier-email",
                element: withLoader("medaillon", <VerifyEmail />),
            },
            {
                index: true,
                path: "books",
                element: withSkeleton(<BookCardSkeleton />, <Books />),
            },
            {
                path: "books/preview/:isbn13",
                element: withSkeleton(<BookPreviewSkeleton />, <BookPreview />),
            },
            {
                path: "books/:slug",
                element: withSkeleton(<BookDetailsSkeleton />, <BookDetails />),
            },
            {
                path: "books/scribe",
                element: withLoader(
                    "plume",
                    <ProtectedRoute>
                        <BookScribe />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "books/update/:id",
                element: withLoader(
                    "plume",
                    <ProtectedRoute>
                        <BookUpdate />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "authors",
                element: withSkeleton(<AuthorPageSkeleton />, <Authors />),
            },
            {
                path: "authors/scribe",
                element: withLoader(
                    "plume",
                    <ProtectedRoute>
                        <AuthorScribe />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "authors/update/:id",
                element: withLoader(
                    "plume",
                    <ProtectedRoute>
                        <AuthorUpdate />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "authors/:slug",
                element: withSkeleton(
                    <AuthorDetailsSkeleton />,
                    <AuthorDetails />,
                ),
            },
            {
                path: "library",
                element: withSkeleton(
                    <LibrarySkeleton />,
                    <ProtectedRoute>
                        <UserLibrary />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "library/import",
                element: withSkeleton(
                    <LibraryImportSkeleton />,
                    <ProtectedRoute>
                        <LibraryImport />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "fil",
                element: withSkeleton(
                    <FeedSkeleton />,
                    <ProtectedRoute>
                        <Fil />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "notifications",
                element: withSkeleton(
                    <NotificationsSkeleton />,
                    <ProtectedRoute>
                        <Notifications />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "classement",
                element: withSkeleton(
                    <LeaderboardSkeleton />,
                    <ProtectedRoute>
                        <Classement />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "profil",
                element: withSkeleton(
                    <ProfileSkeleton />,
                    <ProtectedRoute>
                        <UserProfile />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "profil/:id",
                element: withSkeleton(<ProfileSkeleton />, <UserProfile />),
            },
            {
                // Bibliothèque partagée d'un autre lecteur, en lecture seule.
                path: "profil/:id/bibliotheque",
                element: withSkeleton(
                    <LibrarySkeleton />,
                    <ProtectedRoute>
                        <UserLibrary />
                    </ProtectedRoute>,
                ),
            },
            {
                // Une liste de lecture : publique sans compte, privée pour
                // son seul propriétaire (introuvable pour les autres).
                path: "listes/:slug",
                element: withSkeleton(<BookListSkeleton />, <BookListPage />),
            },
            {
                // Bilan de l'année : sans garde, c'est le lien partagé (l'API
                // ne le sert qu'à qui peut voir la bibliothèque).
                path: "profil/:id/bilan/:year",
                element: withLoader("livre", <YearInReview />),
            },
            {
                path: "bilan",
                element: withLoader(
                    "livre",
                    <ProtectedRoute>
                        <MyYearInReview />
                    </ProtectedRoute>,
                ),
            },
            {
                // Carnet de lecture d'un autre lecteur, en lecture seule.
                path: "profil/:id/carnet/:userBookId",
                element: withLoader(
                    "livre",
                    <ProtectedRoute>
                        <ReaderCarnet />
                    </ProtectedRoute>,
                ),
            },
            {
                path: "admin",
                element: withLoader(
                    "medaillon",
                    <ProtectedRoute>
                        <StaffRoute>
                            <Admin />
                        </StaffRoute>
                    </ProtectedRoute>,
                ),
            },
            {
                path: "terms-of-use",
                element: withLoader("chandelle", <TermsOfUse />),
            },
            {
                path: "about",
                element: withLoader("chandelle", <Contact />),
            },
        ],
    },
    {
        path: "*",
        errorElement: <ErrorElement />,
        loader: () => {
            // Simulate a 404 error for unmatched routes
            throw new Response("Page non trouvée", {
                status: 404,
                statusText: "Not Found",
            });
        },
    },
]);

/**
 * Router Component
 *
 * Provides routing functionality to the application using React Router
 * @component
 * @returns {JSX.Element} The RouterProvider component with the configured routes
 */
const Router = () => {
    return <RouterProvider router={router} />;
};

export default Router;

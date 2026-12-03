/**
 * @fileoverview Router configuration for the application using React Router
 * @module router
 */

import App from "@/App";
import ProtectedRoute from "@/components/hoc/ProtectedRoute";
import PublicRoute from "@/components/hoc/PublicRoute";
import AdminRoute from "@/components/hoc/AdminRoute";
import Books from "@/pages/books/Books";
import ErrorElement from "@/components/UI/error/ErrorElement";
import { NocturneLoader } from "@/components/UI/loader";
import { lazy, Suspense } from "react";
import {
    createBrowserRouter,
    RouterProvider,
    Navigate,
} from "react-router-dom";
import BookDetailsSkeleton from "@/components/UI/skeleton/BookDetailsSkeleton";
import BookPageSkeleton from "@/components/UI/skeleton/BookPageSkeleton";
import BookPreviewSkeleton from "@/components/UI/skeleton/BookPreviewSkeleton";
import AuthorDetailsSkeleton from "@/components/UI/skeleton/AuthorDetailsSkeleton";
import AuthorCardSkeleton from "@/components/UI/skeleton/AuthorCardSkeleton";
import FeedSkeleton from "@/components/UI/skeleton/FeedSkeleton";
import LeaderboardSkeleton from "@/components/UI/skeleton/LeaderboardSkeleton";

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
const Admin = lazy(() => import("@/pages/Admin"));
const UserProfile = lazy(() => import("@/pages/UserProfile"));
const TermsOfUse = lazy(() => import("@/pages/TermsOfUse"));
const Contact = lazy(() => import("@/pages/Contact"));
const Fil = lazy(() => import("@/pages/Fil"));
const Classement = lazy(() => import("@/pages/Classement"));
const ReaderCarnet = lazy(() => import("@/pages/ReaderCarnet"));

/**
 * Router confirmation
 *
 * @description
 * Defines all routes in the application with their respective components
 * and protection levels
 */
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
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="medaillon"
                                fullscreen
                                label
                            />
                        }
                    >
                        <PublicRoute>
                            <Auth />
                        </PublicRoute>
                    </Suspense>
                ),
            },
            {
                path: "connexion",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="medaillon"
                                fullscreen
                                label
                            />
                        }
                    >
                        <PublicRoute>
                            <Auth />
                        </PublicRoute>
                    </Suspense>
                ),
            },
            {
                path: "mot-de-passe-oublie",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="medaillon"
                                fullscreen
                                label
                            />
                        }
                    >
                        <PublicRoute>
                            <ForgotPassword />
                        </PublicRoute>
                    </Suspense>
                ),
            },
            {
                path: "reinitialiser-mot-de-passe",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="medaillon"
                                fullscreen
                                label
                            />
                        }
                    >
                        <ResetPassword />
                    </Suspense>
                ),
            },
            {
                path: "verifier-email",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="medaillon"
                                fullscreen
                                label
                            />
                        }
                    >
                        <VerifyEmail />
                    </Suspense>
                ),
            },
            {
                index: true,
                path: "books",
                element: (
                    <Suspense fallback={<BookPageSkeleton />}>
                        <Books />
                    </Suspense>
                ),
            },
            {
                path: "books/preview/:isbn13",
                element: (
                    <Suspense fallback={<BookPreviewSkeleton />}>
                        <BookPreview />
                    </Suspense>
                ),
            },
            {
                path: "books/:slug",
                element: (
                    <Suspense fallback={<BookDetailsSkeleton />}>
                        <BookDetails />
                    </Suspense>
                ),
            },
            {
                path: "books/scribe",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader concept="plume" fullscreen label />
                        }
                    >
                        <ProtectedRoute>
                            <BookScribe />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "books/update/:id",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader concept="plume" fullscreen label />
                        }
                    >
                        <ProtectedRoute>
                            <BookUpdate />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "authors",
                element: (
                    <Suspense fallback={<AuthorCardSkeleton />}>
                        <Authors />
                    </Suspense>
                ),
            },
            {
                path: "authors/scribe",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader concept="plume" fullscreen label />
                        }
                    >
                        <ProtectedRoute>
                            <AuthorScribe />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "authors/update/:id",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader concept="plume" fullscreen label />
                        }
                    >
                        <ProtectedRoute>
                            <AuthorUpdate />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "authors/:slug",
                element: (
                    <Suspense fallback={<AuthorDetailsSkeleton />}>
                        <AuthorDetails />
                    </Suspense>
                ),
            },
            {
                path: "library",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader concept="livre" fullscreen label />
                        }
                    >
                        <ProtectedRoute>
                            <UserLibrary />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "fil",
                element: (
                    <Suspense fallback={<FeedSkeleton />}>
                        <ProtectedRoute>
                            <Fil />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "classement",
                element: (
                    <Suspense fallback={<LeaderboardSkeleton />}>
                        <ProtectedRoute>
                            <Classement />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "profil",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="medaillon"
                                fullscreen
                                label
                            />
                        }
                    >
                        <ProtectedRoute>
                            <UserProfile />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "profil/:id",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="medaillon"
                                fullscreen
                                label
                            />
                        }
                    >
                        <UserProfile />
                    </Suspense>
                ),
            },
            {
                // Bibliothèque partagée d'un autre lecteur, en lecture seule.
                path: "profil/:id/bibliotheque",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader concept="livre" fullscreen label />
                        }
                    >
                        <ProtectedRoute>
                            <UserLibrary />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                // Une liste de lecture : publique sans compte, privée pour
                // son seul propriétaire (introuvable pour les autres).
                path: "listes/:slug",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader concept="livre" fullscreen label />
                        }
                    >
                        <BookListPage />
                    </Suspense>
                ),
            },
            {
                // Carnet de lecture d'un autre lecteur, en lecture seule.
                path: "profil/:id/carnet/:userBookId",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader concept="livre" fullscreen label />
                        }
                    >
                        <ProtectedRoute>
                            <ReaderCarnet />
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "admin",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="medaillon"
                                fullscreen
                                label
                            />
                        }
                    >
                        <ProtectedRoute>
                            <AdminRoute>
                                <Admin />
                            </AdminRoute>
                        </ProtectedRoute>
                    </Suspense>
                ),
            },
            {
                path: "terms-of-use",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="chandelle"
                                fullscreen
                                label
                            />
                        }
                    >
                        <TermsOfUse />
                    </Suspense>
                ),
            },
            {
                path: "about",
                element: (
                    <Suspense
                        fallback={
                            <NocturneLoader
                                concept="chandelle"
                                fullscreen
                                label
                            />
                        }
                    >
                        <Contact />
                    </Suspense>
                ),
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

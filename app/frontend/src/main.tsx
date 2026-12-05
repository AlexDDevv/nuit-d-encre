import { client } from "@/config/client";
import Router from "@/config/router";
import { ErrorBoundary } from "@/components/UI/error/ErrorBoundary";
import { AuthProvider } from "@/contexts/AuthContextProvider";
import { TooltipProvider } from "@/components/UI/Tooltip/Tooltip";
import { startErrorReporting } from "@/lib/errorReporting";
import "@/styles/index.css";
import { ApolloProvider } from "@apollo/client";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";

startErrorReporting();

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <ErrorBoundary>
            <HelmetProvider>
                <ApolloProvider client={client}>
                    <AuthProvider>
                        <TooltipProvider>
                            <Router />
                        </TooltipProvider>
                    </AuthProvider>
                </ApolloProvider>
            </HelmetProvider>
        </ErrorBoundary>
    </StrictMode>,
);

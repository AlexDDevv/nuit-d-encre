/// <reference types="vitest/config" />
import posthog from "@posthog/rollup-plugin";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

// Source maps du build de prod envoyées à PostHog (piles d'erreurs lisibles),
// puis supprimées de dist/ : jamais servies. Sans clé (dev, CI, build local),
// ni map ni envoi.
const posthogPersonalApiKey = process.env.POSTHOG_PERSONAL_API_KEY;
const posthogProjectId = process.env.POSTHOG_PROJECT_ID;

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
    plugins: [
        react({
            babel: {
                plugins:
                    command === "serve"
                        ? [["@react-dev-inspector/babel-plugin", {}]]
                        : [],
            },
        }),
        posthogPersonalApiKey && posthogProjectId
            ? posthog({
                  personalApiKey: posthogPersonalApiKey,
                  projectId: posthogProjectId,
                  host: process.env.POSTHOG_HOST ?? "https://eu.posthog.com",
                  sourcemaps: {
                      enabled: true,
                      releaseName: "nuit-d-encre-front",
                      deleteAfterUpload: true,
                  },
              })
            : null,
    ],
    test: {
        environment: "node",
        include: ["src/**/*.test.{ts,tsx}"],
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (!id.includes("node_modules")) return;

                    if (/[\\/]react-icons[\\/]/.test(id)) return "icons";
                    if (
                        /[\\/](@apollo|graphql|@wry|optimism|ts-invariant|zen-observable|symbol-observable)/.test(
                            id,
                        )
                    )
                        return "apollo";
                    if (
                        /[\\/](radix-ui|@radix-ui|motion|motion-dom|motion-utils|sonner|react-hook-form)[\\/]/.test(
                            id,
                        )
                    )
                        return "ui-vendor";
                    if (
                        /[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(
                            id,
                        )
                    )
                        return "react-vendor";
                },
            },
        },
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
    server: {
        host: true,
        port: 5173,
        watch: {
            usePolling: true,
        },
        proxy: {
            "/api": {
                target: "http://back:3310",
                changeOrigin: true,
                secure: false,
            },
        },
    },
}));

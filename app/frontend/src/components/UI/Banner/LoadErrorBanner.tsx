import Banner from "./Banner";
import { LoadErrorBannerProps } from "@/types/types";

/** Bloc qui n'a pas pu se charger : explication et « Réessayer ». */
export default function LoadErrorBanner({
    children,
    onRetry,
    retryAriaLabel,
    title = "La chandelle de l'atelier s'est éteinte",
}: LoadErrorBannerProps) {
    return (
        <Banner
            variant="error"
            title={title}
            className="max-w-none"
            action={{
                label: "Réessayer",
                ariaLabel: retryAriaLabel,
                onClick: onRetry,
            }}
        >
            {children}
        </Banner>
    );
}

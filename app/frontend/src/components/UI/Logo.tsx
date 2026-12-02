import { Link } from "react-router-dom";
import logo from "/logo/logo.svg";
import { cn } from "@/lib/utils";
import { LogoProps } from "@/types/types";

export default function Logo({ to, compact = false }: LogoProps) {
    return (
        <Link
            to={to}
            className={cn("flex items-center", compact ? "gap-2.5" : "gap-3")}
        >
            <div className={compact ? "size-9" : "h-14 w-14"}>
                <img
                    src={logo}
                    alt="Logo de Nuit d'Encre"
                    className="h-full w-full"
                />
            </div>
            <span
                className={cn(
                    "font-title text-popover-foreground font-medium",
                    compact && "text-lg",
                )}
            >
                Nuit d'Encre
            </span>
        </Link>
    );
}

import { SidebarFooterProps } from "@/types/types";
import { cn } from "@/lib/utils";
import {
    Copyright,
    SocialLinks,
} from "@/components/sections/shared/SiteCredits";

export default function SidebarFooter({
    collapsed,
    isAuthenticated,
}: SidebarFooterProps) {
    return (
        <footer
            className={cn(
                "flex flex-col",
                !isAuthenticated && "border-border gap-3 border-t p-4",
            )}
        >
            {!isAuthenticated && (
                <div
                    className={cn(
                        "overflow-hidden",
                        collapsed
                            ? "max-h-0 opacity-0 transition-all duration-150"
                            : "max-h-10 opacity-100 transition-all delay-150 duration-200",
                    )}
                >
                    <Copyright />
                </div>
            )}
            {!isAuthenticated && (
                <SocialLinks className={cn(collapsed && "flex-col")} />
            )}
        </footer>
    );
}

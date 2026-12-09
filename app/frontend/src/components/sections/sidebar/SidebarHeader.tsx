import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { cn } from "@/lib/utils";
import { LuPanelsLeftBottom } from "react-icons/lu";
import Logo from "@/components/UI/Logo";
import Button from "@/components/UI/Button";
import { SidebarHeaderProps } from "@/types/types";
import NotificationBell from "@/components/sections/notification/NotificationBell";

export default function SidebarHeader({
    collapsed,
    onToggle,
}: SidebarHeaderProps) {
    return (
        <div
            className={cn(
                "border-border flex items-center border-b px-4 py-3",
                collapsed ? "flex-col justify-center" : "justify-between",
            )}
        >
            <div
                className={cn(
                    "overflow-hidden whitespace-nowrap transition-[max-width] duration-150",
                    // Replié, la colonne ne lui réserve aucune hauteur.
                    collapsed ? "max-h-0 max-w-0" : "max-w-50",
                )}
            >
                <div
                    className={cn(
                        "transition-opacity",
                        collapsed
                            ? "opacity-0 duration-150"
                            : "opacity-100 delay-150 duration-200",
                    )}
                >
                    <Logo to="/books" />
                </div>
            </div>
            <div
                className={cn(
                    "flex items-center gap-1",
                    collapsed && "flex-col-reverse",
                )}
            >
                <NotificationBell mode="panel" collapsed={collapsed} />
                <Tooltip
                    content={collapsed ? "Étendre" : "Réduire"}
                    position="right"
                >
                    <Button
                        variant="icon"
                        onClick={onToggle}
                        ariaLabel={
                            collapsed
                                ? "Étendre la navigation"
                                : "Réduire la navigation"
                        }
                        aria-expanded={!collapsed}
                        icon={
                            <LuPanelsLeftBottom className="text-popover-foreground stroke-1 transition-all duration-200 ease-in-out hover:stroke-2" />
                        }
                        className="p-0"
                    />
                </Tooltip>
            </div>
        </div>
    );
}

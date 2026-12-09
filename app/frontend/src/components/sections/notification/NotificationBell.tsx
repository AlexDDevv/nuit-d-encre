import { useCallback, useRef, useState } from "react";
import { LuBell } from "react-icons/lu";
import Button from "@/components/UI/Button";
import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useUnreadNotificationCount } from "@/hooks/notification/useUnreadNotificationCount";
import { badgeLabel } from "@/lib/notification";
import { cn } from "@/lib/utils";
import { NotificationBellProps } from "@/types/types";
import NotificationPanel from "./NotificationPanel";

/**
 * Cloche des notifications et sa pastille dorée (nombre de nouvelles, « 9+ »
 * au-delà). Dans la sidebar, elle ouvre le panneau ; sur mobile, elle mène à
 * la page. Rien pour un visiteur.
 */
export default function NotificationBell({
    mode,
    collapsed = false,
}: NotificationBellProps) {
    const { user } = useAuthContext();
    const { count } = useUnreadNotificationCount();
    const [open, setOpen] = useState(false);
    const bellRef = useRef<HTMLElement>(null);
    const close = useCallback(() => setOpen(false), []);

    if (!user) return null;

    const badge = badgeLabel(count);
    const ariaLabel = !badge
        ? "Notifications"
        : count > 9
          ? "Notifications, plus de 9 nouvelles"
          : `Notifications, ${count} ${count > 1 ? "nouvelles" : "nouvelle"}`;

    const icon = (
        <span className="relative inline-flex">
            <LuBell
                aria-hidden="true"
                className={cn(
                    "size-5 stroke-[1.5]",
                    badge || open ? "text-primary" : "text-popover-foreground",
                )}
            />
            {badge && (
                <span
                    aria-hidden="true"
                    className="bg-primary text-primary-foreground font-title text-xxs absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full px-1 font-bold leading-none"
                >
                    {badge}
                </span>
            )}
        </span>
    );

    return (
        <>
            <Tooltip
                content="Notifications"
                position={collapsed ? "right" : "bottom"}
            >
                <Button
                    ref={bellRef}
                    variant="icon"
                    size="icon"
                    ariaLabel={ariaLabel}
                    icon={icon}
                    className="p-0"
                    {...(mode === "link"
                        ? { to: "/notifications" }
                        : {
                              onClick: () => setOpen((value) => !value),
                              "aria-expanded": open,
                              "aria-haspopup": "dialog" as const,
                          })}
                />
            </Tooltip>
            {open && bellRef.current && (
                <NotificationPanel anchor={bellRef.current} onClose={close} />
            )}
        </>
    );
}

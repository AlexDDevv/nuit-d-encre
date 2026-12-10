import { useState } from "react";
import { useLocation } from "react-router-dom";
import { LuFlag } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { loginHref } from "@/lib/navigation";
import { reportTitle } from "@/lib/report";
import { cn } from "@/lib/utils";
import { ReportButtonProps } from "@/types/types";
import ReportDialog from "./ReportDialog";

/**
 * « Signaler » un contenu : drapeau (bulle et nom accessible), encadré dans
 * un en-tête, ou bouton texte dans la barre de gestion d'une fiche. Absent
 * sur son propre contenu ; un visiteur est mené à la connexion, puis ramené.
 */
export default function ReportButton({
    target,
    ownerId,
    variant = "icon",
    className,
}: ReportButtonProps) {
    const { user } = useAuthContext();
    const { pathname } = useLocation();
    const [open, setOpen] = useState(false);
    if (user && ownerId && user.id === ownerId) return null;

    const label = reportTitle(target.targetType);
    const visitor = !user;
    const name = visitor ? "Connectez-vous pour signaler" : label;
    const action = visitor
        ? { to: loginHref(pathname) }
        : { onClick: () => setOpen(true) };

    const button =
        variant === "text" ? (
            <Button
                variant="text"
                size="sm"
                leftIcon={<LuFlag size={15} aria-hidden="true" />}
                className={className}
                {...action}
            >
                {visitor ? name : "Signaler la fiche"}
            </Button>
        ) : (
            <Tooltip content={name}>
                <Button
                    variant="icon"
                    size="iconLg"
                    ariaLabel={name}
                    icon={<LuFlag size={variant === "framed" ? 16 : 17} />}
                    className={cn(
                        variant === "framed" &&
                            "border-border hover:border-primary/50 rounded-lg border-2",
                        className,
                    )}
                    {...action}
                />
            </Tooltip>
        );

    return (
        <>
            {button}
            {user && (
                <ReportDialog
                    isOpen={open}
                    onClose={() => setOpen(false)}
                    target={target}
                />
            )}
        </>
    );
}

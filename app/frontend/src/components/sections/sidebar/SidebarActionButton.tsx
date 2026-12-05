import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { useLocation } from "react-router-dom";
import { FiPlus } from "react-icons/fi";
import Button from "@/components/UI/Button";
import { cn } from "@/lib/utils";
import { scribeTarget } from "@/lib/navigation";

export default function SidebarActionButton({
    collapsed,
}: {
    collapsed: boolean;
}) {
    const { pathname } = useLocation();

    const { href, noun } = scribeTarget(pathname);
    const label = `Enregistrer ${noun}`;

    return (
        <div className="border-border border-b p-4">
            <Tooltip content={collapsed ? label : null} position="right">
                <Button
                    to={href}
                    fullWidth
                    leftIcon={<FiPlus />}
                    className={cn(
                        collapsed && "rounded-md [&>span:first-child]:mr-0",
                    )}
                >
                    <span
                        className={cn(
                            "whitespace-nowrap transition-opacity",
                            collapsed
                                ? "opacity-0 duration-150"
                                : "opacity-100 delay-150 duration-200",
                        )}
                    >
                        {label}
                    </span>
                </Button>
            </Tooltip>
        </div>
    );
}

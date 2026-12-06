import { ReactNode, useState } from "react";
import { LuEye } from "react-icons/lu";
import { Pill } from "@/components/sections/profile/ProfileUI";
import Button from "@/components/UI/Button/Button";

/**
 * Bloc entier qui dévoile l'intrigue (citation mise en avant) : pastille
 * « Divulgâchage », contenu flouté et masqué aux lecteurs d'écran, bouton
 * « Révéler » posé dessus. Pour un passage dans un texte, `HiddenPassage`.
 */
export default function SpoilerBlock({
    children,
    label = "Révéler",
    notice,
}: {
    children: ReactNode;
    /** Libellé du bouton (« Révéler la citation »). */
    label?: string;
    /** Précision affichée sous le bloc tant qu'il est masqué. */
    notice?: ReactNode;
}) {
    const [revealed, setRevealed] = useState(false);
    if (revealed) return <>{children}</>;

    return (
        <div className="flex flex-col gap-4">
            <Pill tone="warning" className="self-start">
                Divulgâchage
            </Pill>
            <div className="relative">
                <div className="select-none blur-sm" aria-hidden="true">
                    {children}
                </div>
                <div className="absolute inset-0 grid place-items-center">
                    <Button
                        variant="outline"
                        size="lg"
                        leftIcon={<LuEye size={18} />}
                        className="bg-card/90"
                        onClick={() => setRevealed(true)}
                    >
                        {label}
                    </Button>
                </div>
            </div>
            {notice && (
                <p className="text-muted-foreground text-sm">{notice}</p>
            )}
        </div>
    );
}

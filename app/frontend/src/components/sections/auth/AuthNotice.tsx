import { IconType } from "react-icons";
import { LuInfo, LuMailCheck } from "react-icons/lu";
import StateNote, { StateNoteTone } from "@/components/UI/StateNote";
import { AuthNoticeProps } from "@/types/types";

/** Icônes propres aux écrans de compte (email envoyé, simple précision). */
const ICONS: Partial<Record<StateNoteTone, IconType>> = {
    info: LuMailCheck,
    warning: LuInfo,
};

/** Encadré d'état des écrans d'authentification (`StateNote` avec titre). */
export default function AuthNotice({
    state,
    title,
    children,
}: AuthNoticeProps) {
    return (
        <StateNote
            tone={state}
            title={title}
            icon={ICONS[state]}
            role={state === "error" || state === "warning" ? "alert" : "status"}
        >
            {children}
        </StateNote>
    );
}

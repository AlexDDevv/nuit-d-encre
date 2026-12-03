import { CSSProperties } from "react";
import GlassAvatar from "@/components/UI/GlassAvatar";
import { hueFor, monogram } from "@/lib/monogram";
import { ReaderAvatarProps } from "@/types/types";
import { readerAvatarFaceVariants } from "./ReaderAvatar.styles";

/**
 * Avatar d'un lecteur : sa photo, sinon ses initiales sur le fond du ton
 * choisi, cerclées de verre (GlassAvatar). Taille et corps des initiales
 * donnés par l'appelant. Décoratif sauf si `alt` est fourni.
 */
export default function ReaderAvatar({
    userName,
    avatar,
    tone = "deep",
    alt,
    ...glass
}: ReaderAvatarProps) {
    const face = avatar ? (
        <img
            src={avatar}
            alt={alt ?? ""}
            className="h-full w-full object-cover"
        />
    ) : (
        <span
            className={readerAvatarFaceVariants({ tone })}
            style={
                tone === "tinted"
                    ? ({ "--avatar-hue": hueFor(userName) } as CSSProperties)
                    : undefined
            }
            {...(alt
                ? { role: "img", "aria-label": alt }
                : { "aria-hidden": true })}
        >
            {monogram(userName)}
        </span>
    );

    return <GlassAvatar {...glass} face={face} />;
}

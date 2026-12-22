import { useMutation } from "@apollo/client";
import { LuLogOut } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import { LOGOUT_OTHER_SESSIONS } from "@/graphql/user/profile";
import { useToast } from "@/hooks/toast/useToast";

/** Fermeture des sessions ouvertes sur les autres appareils. */
export default function SessionsSection() {
    const { showToast } = useToast();
    const [logoutOthers, { loading }] = useMutation(LOGOUT_OTHER_SESSIONS, {
        onCompleted: () =>
            showToast({
                type: "success",
                title: "Autres appareils déconnectés",
                description: "Vous restez connecté sur celui-ci.",
            }),
        onError: () =>
            showToast({
                type: "error",
                title: "Erreur",
                description: "La déconnexion des autres appareils a échoué.",
            }),
    });

    return (
        <section className="border-border/70 flex flex-col gap-2 border-t-2 pt-5">
            <h3 className="text-foreground/85 font-quote text-base italic">
                Appareils connectés
            </h3>
            <p className="text-muted-foreground/80 font-body text-sm">
                Un appareil perdu ou partagé ? Fermez toutes vos sessions
                ouvertes ailleurs. Vous restez connecté ici.
            </p>
            <Button
                variant="secondary"
                onClick={() => logoutOthers()}
                loading={loading}
                leftIcon={<LuLogOut />}
                className="w-fit"
            >
                Déconnecter les autres appareils
            </Button>
        </section>
    );
}

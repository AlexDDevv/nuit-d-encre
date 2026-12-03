import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { LuLock, LuSparkles } from "react-icons/lu";
import SheetDialog from "@/components/UI/SheetDialog";
import Button from "@/components/UI/Button/Button";
import TextField from "@/components/sections/shared/fields/TextField";
import TextareaField from "@/components/sections/shared/fields/TextareaField";
import SwitchRow from "@/components/sections/shared/fields/SwitchRow";
import { useIsBelow } from "@/hooks/responsive/useMediaQuery";
import { useToast } from "@/hooks/toast/useToast";
import { useBookListMutations } from "@/hooks/bookList/useBookListMutations";
import {
    BOOK_LIST_DESCRIPTION_MAX,
    BOOK_LIST_NAME_MAX,
    bookListPath,
} from "@/lib/bookList";
import { parseGraphQLError } from "@/utils/graphql-error";
import { BookListFormDialogProps, BookListFormValues } from "@/types/types";

function defaults(list: BookListFormDialogProps["list"]): BookListFormValues {
    return {
        name: list?.name ?? "",
        description: list?.description ?? "",
        isPrivate: list?.isPrivate ?? true,
    };
}

/** Créer ou modifier une liste : nom, description, visibilité. */
export default function BookListFormDialog({
    isOpen,
    onClose,
    list,
}: BookListFormDialogProps) {
    const isEdit = !!list;
    const isSheet = useIsBelow("md");
    const navigate = useNavigate();
    const { showToast } = useToast();
    const { createList, updateList, isCreating, isUpdating } =
        useBookListMutations();
    const busy = isCreating || isUpdating;

    const { register, handleSubmit, formState, watch, setValue, reset } =
        useForm<BookListFormValues>({
            mode: "onTouched",
            defaultValues: defaults(list),
        });
    const values = watch();

    useEffect(() => {
        if (isOpen) reset(defaults(list));
    }, [isOpen, list, reset]);

    const save = async (form: BookListFormValues) => {
        const input = {
            name: form.name.trim(),
            description: form.description.trim(),
            isPrivate: form.isPrivate,
        };
        try {
            if (list) {
                const saved = await updateList(list.id, input);
                const xp = saved?.xpGained ?? 0;
                showToast(
                    xp > 0
                        ? {
                              type: "reward",
                              title: "Votre première liste partagée",
                              description: `« ${input.name} » rejoint votre profil. +${xp} XP`,
                          }
                        : { type: "success", title: "Liste modifiée" },
                );
                onClose();
            } else {
                const created = await createList(input);
                onClose();
                if (created) navigate(bookListPath(created));
            }
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "saveBookList",
            );
            showToast({ type: "error", title, description });
        }
    };

    const submit = handleSubmit(save);
    const submitLabel = busy
        ? "Enregistrement…"
        : isEdit
          ? "Enregistrer"
          : "Créer la liste";

    return (
        <SheetDialog
            isOpen={isOpen}
            onClose={onClose}
            busy={busy}
            ariaLabel={isEdit ? "Modifier la liste" : "Nouvelle liste"}
            header={
                <>
                    <h2 className="font-quote text-foreground text-xl">
                        {isEdit ? "Modifier la liste" : "Nouvelle liste"}
                    </h2>
                    {!isEdit && (
                        <p className="text-muted-foreground font-body text-sm">
                            Rangez pour vous, ou partagez vos goûts.
                        </p>
                    )}
                </>
            }
            footer={
                <>
                    <Button
                        variant="text"
                        size="md"
                        onClick={onClose}
                        disabled={busy}
                    >
                        Annuler
                    </Button>
                    <Button
                        variant="primary"
                        size="lg"
                        className={isSheet ? "h-12 flex-1" : "min-w-45 h-11"}
                        loading={busy}
                        disabled={busy}
                        onClick={submit}
                    >
                        {submitLabel}
                    </Button>
                </>
            }
        >
            <TextField
                name="name"
                label="Nom"
                register={register}
                errors={formState.errors}
                required
                placeholder="Polars nordiques à lire"
                length={values.name.length}
                rules={{
                    maxLength: {
                        value: BOOK_LIST_NAME_MAX,
                        message: `${BOOK_LIST_NAME_MAX} caractères au plus`,
                    },
                    validate: (value) =>
                        String(value).trim().length > 0 ||
                        "Donnez un nom à la liste",
                }}
            />
            <TextareaField
                name="description"
                label="Description (facultative)"
                register={register}
                errors={formState.errors}
                placeholder="Quelques mots pour présenter votre sélection"
                rows={4}
                max={BOOK_LIST_DESCRIPTION_MAX}
                length={values.description.length}
                rules={{
                    maxLength: {
                        value: BOOK_LIST_DESCRIPTION_MAX,
                        message: `${BOOK_LIST_DESCRIPTION_MAX} caractères au plus`,
                    },
                }}
            />
            <div className="border-border bg-sunken/60 rounded-lg border px-3.5">
                <SwitchRow
                    id="book-list-private-label"
                    label="Pour moi seul"
                    description={
                        values.isPrivate
                            ? "Seul vous la voyez. Désactivez pour la montrer sur votre profil et la partager par lien."
                            : "Publique : visible sur votre profil, par lien, et sur la fiche de ses livres."
                    }
                    icon={LuLock}
                    checked={values.isPrivate}
                    disabled={busy}
                    onCheckedChange={(checked) =>
                        setValue("isPrivate", checked)
                    }
                />
            </div>
            {!values.isPrivate && (
                <p className="text-muted-foreground font-body flex items-start gap-2 text-sm">
                    <LuSparkles
                        size={15}
                        className="text-reward mt-0.5 shrink-0"
                        aria-hidden="true"
                    />
                    <span>
                        Votre première liste publique d'au moins 3 livres vous
                        vaut <b className="text-reward">+20 XP</b>, une seule
                        fois.
                    </span>
                </p>
            )}
        </SheetDialog>
    );
}

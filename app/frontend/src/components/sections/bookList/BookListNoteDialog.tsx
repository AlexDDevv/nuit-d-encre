import { useForm } from "react-hook-form";
import SheetDialog from "@/components/UI/SheetDialog";
import Button from "@/components/UI/Button/Button";
import TextareaField from "@/components/sections/shared/fields/TextareaField";
import { useToast } from "@/hooks/toast/useToast";
import { useBookListMutations } from "@/hooks/bookList/useBookListMutations";
import { BOOK_LIST_NOTE_MAX } from "@/lib/bookList";
import { parseGraphQLError } from "@/utils/graphql-error";
import { BookListNoteDialogProps, BookListNoteFormValues } from "@/types/types";

/** Le mot du propriétaire sur un livre de sa liste (vide : retiré). */
export default function BookListNoteDialog({
    isOpen,
    onClose,
    item,
}: BookListNoteDialogProps) {
    const { showToast } = useToast();
    const { updateItemNote, isUpdatingItem } = useBookListMutations();
    const { register, handleSubmit, formState, watch } =
        useForm<BookListNoteFormValues>({
            mode: "onTouched",
            defaultValues: { note: item.note ?? "" },
        });
    const length = watch("note").trim().length;

    const save = async ({ note }: BookListNoteFormValues) => {
        try {
            await updateItemNote(item.id, note.trim() || null);
            onClose();
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "saveBookList",
            );
            showToast({ type: "error", title, description });
        }
    };

    return (
        <SheetDialog
            isOpen={isOpen}
            onClose={onClose}
            busy={isUpdatingItem}
            ariaLabel={`Mot sur ${item.book.title}`}
            header={
                <>
                    <p className="text-xxs tracking-caps text-gold-muted mb-1 font-mono uppercase">
                        Votre mot
                    </p>
                    <h2 className="font-quote text-foreground truncate text-xl italic">
                        {item.book.title}
                    </h2>
                </>
            }
            footer={
                <>
                    <Button
                        variant="text"
                        size="md"
                        onClick={onClose}
                        disabled={isUpdatingItem}
                    >
                        Annuler
                    </Button>
                    <Button
                        variant="primary"
                        size="lg"
                        className="h-11 flex-1 md:flex-none"
                        loading={isUpdatingItem}
                        disabled={isUpdatingItem}
                        onClick={handleSubmit(save)}
                    >
                        Enregistrer
                    </Button>
                </>
            }
        >
            <TextareaField
                name="note"
                label="Pourquoi ce livre ici"
                register={register}
                errors={formState.errors}
                placeholder="Quelques mots pour celles et ceux qui liront votre liste"
                rows={4}
                max={BOOK_LIST_NOTE_MAX}
                length={length}
                rules={{
                    validate: (value) =>
                        String(value).trim().length <= BOOK_LIST_NOTE_MAX ||
                        `${BOOK_LIST_NOTE_MAX} caractères au plus`,
                }}
            />
        </SheetDialog>
    );
}

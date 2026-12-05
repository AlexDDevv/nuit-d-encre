import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import SheetDialogActions from "@/components/UI/SheetDialogActions";
import Eyebrow from "@/components/UI/Eyebrow";
import { useForm } from "react-hook-form";
import SheetDialog from "@/components/UI/SheetDialog";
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
                    <Eyebrow className="mb-1">Votre mot</Eyebrow>
                    <TruncatedTooltip>
                        <h2 className="font-quote text-foreground truncate text-xl italic">
                            {item.book.title}
                        </h2>
                    </TruncatedTooltip>
                </>
            }
            footer={
                <SheetDialogActions
                    submitLabel="Enregistrer"
                    onSubmit={handleSubmit(save)}
                    onCancel={onClose}
                    busy={isUpdatingItem}
                />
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

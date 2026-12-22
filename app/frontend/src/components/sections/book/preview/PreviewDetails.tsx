import { countOf } from "@/lib/format";
import { ImportAuthorForm, PreviewDetailsProps } from "@/types/types";
import Button from "@/components/UI/Button/Button";
import TextField from "@/components/sections/shared/fields/TextField";
import { useForm } from "react-hook-form";
import { LuFeather } from "react-icons/lu";
import { scrollToAnchor } from "@/lib/scroll";
import { Glyph } from "./Glyph";
import { langLabel } from "./previewLabels";

const GOLD = "hsl(43 59% 81%)";

export function PreviewDetails({
    book,
    isAuthenticated,
    isImporting,
    onImport,
    loginHref,
}: PreviewDetailsProps) {
    const author = book.author?.trim();
    const knownAuthor = Boolean(book.authorId);
    // Aucun catalogue ne donne l'auteur : le lecteur le saisit avant l'import
    // (un livre a toujours un auteur réel, jamais une fiche de remplacement).
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ImportAuthorForm>({ defaultValues: { authorName: "" } });
    const submit = handleSubmit(({ authorName }) =>
        onImport(authorName.trim()),
    );
    const lang = langLabel(book.language);
    const isExcerpt = (book.description?.length ?? 0) > 200;

    const meta = [
        book.year && <span key="year">{book.year}</span>,
        lang && (
            <span key="lang" className="inline-flex items-center gap-1">
                <Glyph
                    name="globe"
                    size={12}
                    style={{ color: "hsl(43 59% 81% / 0.5)" }}
                />{" "}
                {lang}
            </span>
        ),
        book.pageCount && <span key="pages">{book.pageCount} pages</span>,
    ].filter(Boolean);

    return (
        <div className="min-w-0">
            <p
                className="font-quote mb-3 text-sm italic"
                style={{ color: "var(--color-gold-muted)" }}
            >
                {knownAuthor
                    ? "D'un auteur que vous connaissez déjà"
                    : "Une découverte hors de vos murs"}
            </p>
            <h1
                className={`text-foreground font-quote text-balance leading-[1.04] ${book.title.length > 44 ? "text-4xl" : "text-5xl"}`}
                style={{ letterSpacing: "-0.005em" }}
            >
                {book.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                {author ? (
                    <span className="text-foreground/90 font-body text-sm">
                        par <span className="font-bold">{author}</span>
                    </span>
                ) : (
                    <span className="text-muted-foreground font-body text-sm italic">
                        Auteur non précisé par la source
                    </span>
                )}
                {!author ? null : knownAuthor ? (
                    <span
                        className="font-body inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold"
                        style={{
                            background: "hsl(43 30% 25% / 0.5)",
                            color: GOLD,
                            border: "1px solid hsl(43 59% 81% / 0.3)",
                        }}
                    >
                        <Glyph name="user" size={12} /> Déjà dans la maison
                        {!!book.authorBookCount && (
                            <span className="font-normal opacity-75">
                                ·{" "}
                                {countOf(
                                    book.authorBookCount,
                                    "ouvrage",
                                    "ouvrages",
                                )}
                            </span>
                        )}
                    </span>
                ) : (
                    <span
                        className="font-body inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs"
                        style={{
                            background: "hsl(20 12% 23% / 0.6)",
                            color: "var(--color-muted-foreground)",
                            border: "1px dashed hsl(0 0% 40% / 0.5)",
                        }}
                    >
                        <Glyph name="userPlus" size={12} /> Nouvel auteur pour
                        la maison
                    </span>
                )}
            </div>

            {book.description && (
                <div className="max-w-125 relative mt-6">
                    <Glyph
                        name="quote"
                        size={22}
                        className="absolute -left-1 -top-1 opacity-40"
                        style={{ color: GOLD }}
                    />
                    <p className="text-foreground/85 font-quote pl-7 text-base italic leading-[1.6]">
                        {isExcerpt
                            ? `${book.description.substring(0, 200)}… `
                            : `${book.description} `}
                        {isExcerpt && (
                            <a
                                href="#summary"
                                onClick={scrollToAnchor}
                                className="text-primary hover:text-foreground focus-visible:ring-ring font-body rounded-sm text-sm font-bold not-italic underline decoration-dotted underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2"
                            >
                                Lire la suite
                            </a>
                        )}
                    </p>
                </div>
            )}

            {meta.length > 0 && (
                <div
                    className="font-body mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm"
                    style={{ color: "var(--color-muted-foreground)" }}
                >
                    {meta.flatMap((node, i) =>
                        i === 0
                            ? [node]
                            : [
                                  <span
                                      key={`sep-${i}`}
                                      style={{ color: "hsl(43 59% 81% / 0.4)" }}
                                  >
                                      ◆
                                  </span>,
                                  node,
                              ],
                    )}
                </div>
            )}

            <div className="mt-8">
                {isAuthenticated ? (
                    <form
                        onSubmit={
                            author
                                ? (e) => {
                                      e.preventDefault();
                                      onImport();
                                  }
                                : submit
                        }
                        className="flex max-w-md flex-col gap-5"
                        noValidate
                    >
                        {!author && (
                            <TextField
                                name="authorName"
                                label="Auteur"
                                icon={LuFeather}
                                required
                                placeholder="Prénom Nom"
                                hint="Aucun catalogue ne précise l'auteur de ce livre. « Anonyme » pour une œuvre sans auteur connu."
                                register={register}
                                errors={errors}
                                rules={{
                                    validate: (value) =>
                                        !!value.trim() || "Auteur est requis",
                                    maxLength: {
                                        value: 200,
                                        message:
                                            "Auteur doit contenir 200 caractères maximum.",
                                    },
                                }}
                            />
                        )}
                        <Button
                            type="submit"
                            variant="primary"
                            loading={isImporting}
                            ariaLabel={`Faire entrer ${book.title} dans Nuit d'Encre`}
                            leftIcon={<Glyph name="import" />}
                            className="self-start"
                        >
                            {isImporting
                                ? "Entrée en cours…"
                                : "Faire entrer dans vos rayons"}
                        </Button>
                    </form>
                ) : (
                    <div className="flex flex-col gap-3">
                        <Button
                            variant="primary"
                            to={loginHref}
                            ariaLabel="Se connecter pour importer ce livre"
                            leftIcon={<Glyph name="user" />}
                        >
                            Connectez-vous pour l'ajouter
                        </Button>
                        <p
                            className="font-body text-xs"
                            style={{ color: "var(--color-gold-muted)" }}
                        >
                            Il faut un compte pour faire entrer un ouvrage dans
                            Nuit d'Encre.
                        </p>
                    </div>
                )}
            </div>

            <p
                className="font-body mt-4 text-xs leading-relaxed"
                style={{ color: "hsl(20 12% 60%)" }}
            >
                Une fois entré, l'ouvrage rejoint le catalogue : certaines
                informations (résumé, catégorie, pages, couverture) pourront
                être complétées ensuite.
            </p>
        </div>
    );
}

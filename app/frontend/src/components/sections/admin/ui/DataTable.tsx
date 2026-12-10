import { useScrollFade } from "@/hooks/scroll/useScrollFade";
import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { LuEye, LuTrash2 } from "react-icons/lu";
import { cn } from "@/lib/utils";

export type Column<T> = {
    key: string;
    header: string;
    cell: (row: T) => ReactNode;
    primary?: boolean;
    hideOnMobile?: boolean;
    thClass?: string;
    tdClass?: string;
};

type DataTableProps<T extends { id: string }> = {
    columns: Column<T>[];
    rows: T[];
    viewLabel: string;
    viewHref: (row: T) => string;
    /** Nom de la ligne, ajouté aux actions pour qu'un lecteur d'écran les distingue. */
    rowName: (row: T) => string;
    onDelete: (row: T) => void;
};

/** Lien « voir » d'une ligne (profil, livre, auteur…). */
function ViewLink({
    label,
    href,
    name,
}: {
    label: string;
    href: string;
    name: string;
}) {
    return (
        <Link
            to={href}
            aria-label={`${label} ${name}`}
            className="font-body text-muted-foreground hover:text-primary focus-visible:ring-primary/40 inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-bold transition-colors duration-200 focus:outline-none focus-visible:ring-2"
        >
            <LuEye aria-hidden="true" /> {label}
        </Link>
    );
}

/** Bouton de suppression d'une ligne. */
export function DeleteBtn({
    onClick,
    label = "Supprimer",
}: {
    onClick: () => void;
    label?: string;
}) {
    return (
        <Tooltip content={label}>
            <button
                type="button"
                onClick={onClick}
                aria-label={label}
                className="border-border text-muted-foreground hover:border-destructive hover:bg-destructive/12 hover:text-error focus-visible:ring-destructive/50 grid h-8 w-8 place-items-center rounded-md border-2 transition-all duration-200 focus:outline-none focus-visible:ring-2"
            >
                <LuTrash2 size={15} aria-hidden="true" />
            </button>
        </Tooltip>
    );
}

/**
 * Tableau de données générique du panel admin : vrai tableau dense sur grand
 * largeur, cartes empilées quand la place manque. La bascule suit la largeur
 * du conteneur (sidebar ouverte ou non), pas celle de l'écran.
 */
export function DataTable<T extends { id: string }>({
    columns,
    rows,
    viewLabel,
    viewHref,
    rowName,
    onDelete,
}: DataTableProps<T>) {
    const primary = columns.find((c) => c.primary);
    const rest = columns.filter((c) => !c.primary && !c.hideOnMobile);
    const scrollRef = useScrollFade<HTMLDivElement>("x");

    return (
        <div className="@container">
            {/* Bureau : tableau dense */}
            <div className="border-border bg-card @4xl:block hidden overflow-hidden rounded-xl border-2">
                <div ref={scrollRef} className="scroll-fade-x overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-border bg-muted/30 border-b-2">
                                {columns.map((c) => (
                                    <th
                                        key={c.key}
                                        className={cn(
                                            "font-body text-muted-foreground tracking-label px-4 py-3 text-xs font-bold uppercase",
                                            c.thClass,
                                        )}
                                    >
                                        {c.header}
                                    </th>
                                ))}
                                <th className="font-body text-muted-foreground tracking-label px-4 py-3 text-right text-xs font-bold uppercase">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-border/45 divide-y-2">
                            {rows.map((row) => (
                                <tr
                                    key={row.id}
                                    className="hover:bg-muted/20 group transition-colors duration-150"
                                >
                                    {columns.map((c) => (
                                        <td
                                            key={c.key}
                                            className={cn(
                                                "px-4 py-3 align-middle",
                                                c.tdClass ??
                                                    "font-body text-foreground/90 text-sm",
                                            )}
                                        >
                                            {c.cell(row)}
                                        </td>
                                    ))}
                                    <td className="px-4 py-3 align-middle">
                                        <div className="flex items-center justify-end gap-1.5 opacity-75 transition-opacity duration-150 group-hover:opacity-100">
                                            <ViewLink
                                                label={viewLabel}
                                                href={viewHref(row)}
                                                name={rowName(row)}
                                            />
                                            <DeleteBtn
                                                onClick={() => onDelete(row)}
                                                label={`Supprimer ${rowName(row)}`}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Mobile : cartes empilées */}
            <div className="@4xl:hidden flex flex-col gap-3">
                {rows.map((row) => (
                    <div
                        key={row.id}
                        className="border-border bg-card rounded-xl border-2 p-4"
                    >
                        {primary && (
                            <div className="border-border/50 mb-3 border-b-2 pb-3">
                                {primary.cell(row)}
                            </div>
                        )}
                        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                            {rest.map((c) => (
                                <Fragment key={c.key}>
                                    <dt className="font-body text-muted-foreground/75 text-xs font-bold uppercase tracking-widest">
                                        {c.header}
                                    </dt>
                                    <dd className="font-body text-foreground/90 text-right text-sm">
                                        {c.cell(row)}
                                    </dd>
                                </Fragment>
                            ))}
                        </dl>
                        <div className="border-border/50 mt-4 flex items-center justify-end gap-2 border-t-2 pt-3">
                            <ViewLink
                                label={viewLabel}
                                href={viewHref(row)}
                                name={rowName(row)}
                            />
                            <DeleteBtn
                                onClick={() => onDelete(row)}
                                label={`Supprimer ${rowName(row)}`}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

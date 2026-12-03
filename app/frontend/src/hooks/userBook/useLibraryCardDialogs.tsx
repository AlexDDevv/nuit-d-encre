import { useState } from "react";
import LibraryCardDialogs from "@/components/sections/library/UI/LibraryCardDialogs";
import { BookCardLibraryProps } from "@/types/types";

/**
 * État et rendu des dialogues d'une carte de bibliothèque (retrait, favoris),
 * partagés par les vues Grille et Liste. `dialogs` est vide en lecture seule.
 */
export function useLibraryCardDialogs(card: BookCardLibraryProps) {
    const [confirming, setConfirming] = useState(false);
    const [favOpen, setFavOpen] = useState(false);

    return {
        openConfirm: () => setConfirming(true),
        openFavorites: () => setFavOpen(true),
        dialogs: card.readOnly ? null : (
            <LibraryCardDialogs
                id={card.id}
                book={card.book}
                isFavorite={card.isFavorite}
                favoriteRank={card.favoriteRank}
                noteCount={card.noteCount}
                readingNumber={card.readingNumber}
                handleDeleteUserBook={card.handleDeleteUserBook}
                isDeletingUserBook={card.isDeletingUserBook}
                confirming={confirming}
                onCloseConfirm={() => setConfirming(false)}
                favOpen={favOpen}
                onCloseFav={() => setFavOpen(false)}
            />
        ),
    };
}

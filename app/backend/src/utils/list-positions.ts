/**
 * Nouvelles positions (0…n-1) d'une liste réordonnée. `null` si l'ordre
 * demandé n'est pas exactement une permutation des éléments actuels (livre
 * manquant, étranger ou répété) : le client travaillait sur un état périmé.
 */
export function reorderedPositions(
    currentIds: string[],
    requestedIds: string[],
): Map<string, number> | null {
    if (requestedIds.length !== currentIds.length) return null;
    const current = new Set(currentIds);
    const positions = new Map<string, number>();
    for (const [index, id] of requestedIds.entries()) {
        if (!current.has(id) || positions.has(id)) return null;
        positions.set(id, index);
    }
    return positions;
}

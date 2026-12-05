/** Nombre de likes d'une citation (alias `quote`), pour trier par popularité. */
export const LIKE_COUNT_SQL = `(SELECT COUNT(*) FROM "quote_like" "ql" WHERE "ql"."quoteId" = "quote"."id")`;

import { useMemo } from "react";
import { useQuery } from "@apollo/client";
import { GET_READING_SESSIONS } from "@/graphql/user/readingSession";
import { groupSessionsByReading } from "@/lib/readingSession";
import { ReadingSession } from "@/types/types";

/** Séances d'une entrée de bibliothèque, rangées par lecture (la plus récente d'abord). */
export function useReadingSessions(userBookId?: string) {
    const { data, loading, error, refetch } = useQuery<{
        readingSessions: ReadingSession[];
    }>(GET_READING_SESSIONS, {
        variables: { filters: { userBookId } },
        skip: !userBookId,
    });

    const sessions = useMemo(
        () => data?.readingSessions ?? [],
        [data?.readingSessions],
    );
    const readings = useMemo(
        () => groupSessionsByReading(sessions),
        [sessions],
    );

    return { sessions, readings, loading, error, refetch };
}

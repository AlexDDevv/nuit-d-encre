import { Field, InputType, Int } from "type-graphql";
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsBoolean,
    IsEnum,
    IsInt,
    IsISO8601,
    IsOptional,
    Length,
    Matches,
    Max,
    MaxLength,
    Min,
    ValidateNested,
} from "class-validator";
import { IMPORT_AUTHOR_MAX_LENGTH } from "../../../../services/books/import-author";
import { ReadingStatus } from "../../../../types/types";
import { ISBN13_PATTERN } from "../../../../utils/isbn";
import { ISO_DATE_PATTERN } from "../../../../utils/paris-date";

export const LIBRARY_IMPORT_MAX_BOOKS = 2000;

/** Livre lu dans le fichier par le navigateur, revalidé ici. */
@InputType()
export class LibraryImportBookInput {
    @Field()
    @Length(1, 255)
    @Matches(/\S/)
    title!: string;

    @Field()
    @Length(1, IMPORT_AUTHOR_MAX_LENGTH)
    @Matches(/\S/)
    author!: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @Matches(ISBN13_PATTERN)
    isbn13?: string | null;

    @Field(() => ReadingStatus)
    @IsEnum(ReadingStatus)
    status!: ReadingStatus;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @Matches(ISO_DATE_PATTERN)
    @IsISO8601({ strict: true })
    finishedAt?: string | null;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @Matches(ISO_DATE_PATTERN)
    @IsISO8601({ strict: true })
    addedOn?: string | null;

    @Field(() => Int, { nullable: true })
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(5)
    rating?: number | null;

    @Field(() => Int, { nullable: true })
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(50000)
    pageCount?: number | null;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255)
    publisher?: string | null;

    @Field(() => Int, { nullable: true })
    @IsOptional()
    @IsInt()
    @Min(1000)
    @Max(9999)
    publishedYear?: number | null;
}

@InputType()
export class ImportLibraryInput {
    @Field(() => [LibraryImportBookInput])
    @ArrayMinSize(1)
    @ArrayMaxSize(LIBRARY_IMPORT_MAX_BOOKS)
    @ValidateNested({ each: true })
    books!: LibraryImportBookInput[];

    /** Reprendre les notes en étoiles (elles deviennent publiques). */
    @Field()
    @IsBoolean()
    includeRatings!: boolean;
}

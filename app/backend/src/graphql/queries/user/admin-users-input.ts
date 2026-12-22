import { IsOptional, IsString, MaxLength } from "class-validator";
import { Field, InputType } from "type-graphql";
import { PaginationInput } from "../shared/pagination-input";

@InputType()
export class AdminUsersInput extends PaginationInput {
    /** Partie du nom ou de l'email. */
    @Field(() => String, { nullable: true })
    @IsOptional()
    @IsString()
    @MaxLength(200)
    search?: string;
}

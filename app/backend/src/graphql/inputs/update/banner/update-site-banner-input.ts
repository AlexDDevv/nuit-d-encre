import { Field, InputType } from "type-graphql";
import { IsOptional, Length } from "class-validator";
import { SiteBannerFieldsInput } from "../../create/banner/create-site-banner-input";

@InputType()
export class UpdateSiteBannerInput extends SiteBannerFieldsInput {
    @Field({ nullable: true })
    @IsOptional()
    @Length(1, 120, {
        message: "Le titre doit faire entre 1 et 120 caractères.",
    })
    title?: string;
}

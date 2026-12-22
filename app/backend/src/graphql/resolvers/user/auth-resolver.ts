import { Arg, Ctx, Mutation, Query, Resolver, Authorized } from "type-graphql";
import { LogInResponse, User } from "../../../database/entities/user/user";
import { CreateUserInput } from "../../inputs/create/user/create-auth-input";
import { AppError } from "../../../middlewares/error-handler";
import {
    EMAIL_NOT_VERIFIED_CODE,
    login,
    register,
    googleAuth,
    updateProfile,
    changePassword,
    revokeOtherSessions,
    setProfileImage,
    ProfileImage,
} from "../../../services/auth-service";
import { Context, Roles } from "../../../types/types";
import { enforceRateLimit } from "../../../middlewares/rate-limiter";
import { LogUserInput } from "../../inputs/create/user/create-auth-input";
import { UpdateProfileInput } from "../../inputs/update/user/update-profile-input";
import { CloudinaryService } from "../../../services/cloudinary.service";
import { requireUser } from "../../../utils/current-user";
import { isDisposableEmail } from "../../../utils/disposable-email";
import { sendVerificationEmail } from "../../../services/account-email-service";
import { reportError } from "../../../services/monitoring/error-reporting";
import { logger } from "../../../utils/logger";

// Même plafond que le front (lib/image.ts : 8 Mo), exprimé en longueur de
// data URI : le base64 grossit de 4/3, plus l'en-tête "data:image/...".
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_IMAGE_DATA_URI_LENGTH = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 100;

// Accepte une data URI d'image base64 (ex. "data:image/png;base64,...").
const isImageDataUri = (value: string): boolean =>
    /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(value);

/**
 * AuthResolver handles all authentication-related GraphQL mutations and queries.
 */

@Resolver(User)
export class AuthResolver {
    private cloudinaryService = new CloudinaryService();

    /**
     * Mutation for user registration.
     *
     * @param data - The input data containing the user's email, password, userName and role.
     * @param context - The context object that contains cookies for session management.
     *
     * @returns A Promise that resolves to the newly created User object.
     *
     * @throws AppError If the email is already in use or if there is any other error during registration.
     */
    @Mutation(() => User)
    async register(
        @Arg("data") data: CreateUserInput, // Input object containing email and password
        @Ctx() context: Context,
    ): Promise<User> {
        enforceRateLimit("register", context.ip);

        const { email, password, userName } = data;

        if (isDisposableEmail(email)) {
            throw new AppError(
                "Disposable email addresses are not allowed",
                400,
            );
        }

        const user = await register(email, password, userName, Roles.User);

        // Un échec d'envoi n'annule pas l'inscription : le lien peut être
        // redemandé depuis la connexion.
        try {
            await sendVerificationEmail(user);
        } catch (error) {
            logger.error({ err: error }, "Email de vérification non envoyé");
            reportError(error);
        }

        return user;
    }

    /**
     * Mutation for user login.
     *
     * @param data - The input data containing the user's email and password.
     * @param context - The context object that contains cookies for session management.
     *
     * @returns A Promise that resolves to a LogInResponse object containing a message and cookie status.
     *
     * @throws AppError If there is any error during the login process, such as invalid credentials.
     */
    @Mutation(() => LogInResponse)
    async login(
        @Arg("data") data: LogUserInput, // Input object containing email and password
        @Ctx() context: Context, // Context object containing cookies
    ): Promise<LogInResponse> {
        // Outside the try: the catch below maps everything to 401, which
        // would otherwise mask the 429 rate-limit error.
        enforceRateLimit("login", context.ip);

        try {
            const { email, password, rememberMe } = data;

            // Get the cookies from the context
            const { cookies } = context;

            // Check if the cookies are available
            if (!cookies) {
                throw new AppError(
                    "Cookies context not available",
                    500,
                    "InternalServerError",
                );
            }

            const loginResponse = await login(
                email,
                password,
                cookies,
                rememberMe ?? false,
            );

            return {
                message: loginResponse.message,
                cookieSet: loginResponse.cookieSet,
            };
        } catch (error) {
            // Mot de passe correct mais adresse non vérifiée : le front
            // propose de renvoyer le lien.
            if (
                error instanceof AppError &&
                error.code === EMAIL_NOT_VERIFIED_CODE
            ) {
                throw error;
            }
            // Logger la cause réelle (identifiants invalides, indispo BDD…)
            // sans l'exposer au client : le message reste générique (401).
            logger.warn({ err: error }, "Connexion refusée");
            throw new AppError("Login failed", 401, "UnauthorizedError");
        }
    }

    /**
     * Mutation de connexion via Google (flux OAuth auth-code).
     * Échange l'authorization code, upsert l'utilisateur et pose le cookie.
     */
    @Mutation(() => LogInResponse)
    async googleAuth(
        @Arg("code") code: string,
        @Ctx() context: Context,
    ): Promise<LogInResponse> {
        // Hors du try : le catch ci-dessous mappe tout en 401, ce qui
        // masquerait sinon le 429 du rate-limit.
        enforceRateLimit("googleAuth", context.ip);

        try {
            const { cookies } = context;

            if (!cookies) {
                throw new AppError(
                    "Cookies context not available",
                    500,
                    "InternalServerError",
                );
            }

            return await googleAuth(code, cookies);
        } catch (error) {
            // Logger la cause réelle sans l'exposer (message générique 401).
            logger.warn({ err: error }, "Connexion Google refusée");
            throw new AppError("Login failed", 401, "UnauthorizedError");
        }
    }

    /**
     * Mutation for logging out the user by clearing the authentication token cookie.
     *
     * @param context - The context object that contains cookies for session management.
     *
     * @returns A string message confirming successful logout.
     */
    @Authorized()
    @Mutation(() => String)
    async logout(@Ctx() context: Context): Promise<string> {
        const { cookies } = context;

        // Remove the token cookie
        cookies.set("token", "", { maxAge: -1 });

        return "Logged out successfully";
    }

    /**
     * Query to get the currently authenticated user.
     *
     * @param context - The context object that contains cookies for session management.
     *
     * @returns A Promise that resolves to the current User object.
     *
     * @throws AppError If no user is found or if there is any error in the process.
     */
    @Authorized()
    @Query(() => User)
    async whoami(@Ctx() context: Context): Promise<User> {
        return requireUser(context);
    }

    /**
     * Query to get all users in the system.
     *
     * @returns A Promise that resolves to an array of User objects, or a string indicating an error.
     */
    @Query(() => [User])
    @Authorized(Roles.Admin)
    async getUsers(): Promise<User[]> {
        return User.find();
    }

    @Authorized()
    @Mutation(() => User)
    async updateProfile(
        @Arg("data") data: UpdateProfileInput,
        @Ctx() context: Context,
    ): Promise<User> {
        const user = await requireUser(context);

        return await updateProfile(user.id, data);
    }

    @Authorized()
    @Mutation(() => Boolean)
    async changePassword(
        @Arg("currentPassword") currentPassword: string,
        @Arg("newPassword") newPassword: string,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const user = await requireUser(context);

        return await changePassword(
            user.id,
            currentPassword,
            newPassword,
            context.cookies,
        );
    }

    /** Déconnecte tous les autres appareils ; celui qui le demande reste connecté. */
    @Authorized()
    @Mutation(() => Boolean)
    async logoutOtherSessions(@Ctx() context: Context): Promise<boolean> {
        const user = await requireUser(context);
        await revokeOtherSessions(user, context.cookies);
        return true;
    }

    @Authorized()
    @Mutation(() => User)
    async updateAvatar(
        @Arg("data") data: string,
        @Ctx() context: Context,
    ): Promise<User> {
        return this.replaceProfileImage(context, "avatar", data);
    }

    @Authorized()
    @Mutation(() => User)
    async updateBanner(
        @Arg("data") data: string,
        @Ctx() context: Context,
    ): Promise<User> {
        return this.replaceProfileImage(context, "banner", data);
    }

    @Authorized()
    @Mutation(() => User)
    async removeAvatar(@Ctx() context: Context): Promise<User> {
        return this.clearProfileImage(context, "avatar");
    }

    @Authorized()
    @Mutation(() => User)
    async removeBanner(@Ctx() context: Context): Promise<User> {
        return this.clearProfileImage(context, "banner");
    }

    /**
     * Téléverse une image (data URI) sur Cloudinary sous un public_id
     * déterministe (`users/<id>/<kind>`, écrasé à chaque envoi) puis enregistre
     * son URL.
     */
    private async replaceProfileImage(
        context: Context,
        kind: ProfileImage,
        data: string,
    ): Promise<User> {
        const user = await requireUser(context);

        if (!isImageDataUri(data))
            throw new AppError("Invalid image", 400, "ValidationError");

        if (data.length > MAX_IMAGE_DATA_URI_LENGTH)
            throw new AppError(
                "Image trop volumineuse",
                400,
                "ValidationError",
            );

        const url = await this.cloudinaryService.uploadImage(
            data,
            `users/${user.id}/${kind}`,
        );

        if (!url)
            throw new AppError(
                `Failed to upload ${kind}`,
                502,
                "InternalServerError",
            );

        return setProfileImage(user.id, kind, url);
    }

    private async clearProfileImage(
        context: Context,
        kind: ProfileImage,
    ): Promise<User> {
        const user = await requireUser(context);

        await this.cloudinaryService.deleteImage(`users/${user.id}/${kind}`);
        return setProfileImage(user.id, kind, null);
    }
}

import { User } from "../database/entities/user/user";
import { register } from "../services/auth-service";
import { Roles } from "../types/types";
import { logger } from "../utils/logger";

async function createAdmin() {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    const userName = process.env.ADMIN_USERNAME;

    // Verify environment variables
    if (!email) {
        logger.warn("ADMIN_EMAIL absente : admin non créé");
        return;
    }
    if (!password) {
        logger.warn("ADMIN_PASSWORD absente : admin non créé");
        return;
    }
    if (!userName) {
        logger.warn("ADMIN_USERNAME absente : admin non créé");
        return;
    }

    try {
        // Verify if an admin exists in database
        const result = await User.find({
            where: { email },
            select: ["id", "email", "emailVerifiedAt"], // Don't want to get hashedPassword
        });

        const existingAdmin = result[0];

        if (existingAdmin) {
            // Adresse fixée par la configuration : l'admin ne doit jamais
            // être bloqué par la vérification d'email.
            if (!existingAdmin.emailVerifiedAt) {
                await User.update(existingAdmin.id, {
                    emailVerifiedAt: new Date(),
                });
            }
            return;
        }

        // Create an Admin user if doesn't exist in database
        const user = await register(
            email,
            password,
            userName,
            Roles.Admin,
            true,
        );

        logger.info({ userName: user.userName }, "Admin créé");
    } catch (error) {
        logger.error({ err: error }, "Création de l'admin en échec");
    }
}

export { createAdmin };

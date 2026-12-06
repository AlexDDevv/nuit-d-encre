/** Taille maximale acceptée pour un avatar / une bannière (8 Mo). */
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export interface ImageLimits {
    maxWidth: number;
    maxHeight: number;
    /** Au-delà, l'image est ré-encodée même si ses dimensions conviennent. */
    maxBytes: number;
}

/**
 * Dimensions auxquelles ré-encoder une image avant l'envoi, ou `null` pour
 * l'envoyer telle quelle.
 */
export function planImageResize(
    image: { width: number; height: number; bytes: number },
    limits: ImageLimits,
): { width: number; height: number } | null {
    const scale = Math.min(
        1,
        limits.maxWidth / image.width,
        limits.maxHeight / image.height,
    );
    if (scale === 1 && image.bytes <= limits.maxBytes) return null;

    return {
        width: Math.max(1, Math.round(image.width * scale)),
        height: Math.max(1, Math.round(image.height * scale)),
    };
}

/** Bannière : pleine largeur du profil, en double densité. */
export const BANNER_LIMITS: ImageLimits = {
    maxWidth: 2400,
    maxHeight: 1200,
    maxBytes: 1024 * 1024,
};

/** Avatar : affiché à 112 px au plus, en double densité et au-delà. */
export const AVATAR_LIMITS: ImageLimits = {
    maxWidth: 512,
    maxHeight: 512,
    maxBytes: 300 * 1024,
};

const WEBP_QUALITY = 0.85;

/**
 * Prépare une image pour l'envoi : réduite et ré-encodée en WebP quand elle
 * dépasse les limites (`planImageResize`), sinon lue telle quelle. Une image
 * que le navigateur ne sait pas décoder part aussi telle quelle : le back
 * tranche.
 */
export async function prepareImageForUpload(
    file: File,
    limits: ImageLimits,
): Promise<string> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        return fileToDataUrl(file);
    }

    try {
        const plan = planImageResize(
            { width: bitmap.width, height: bitmap.height, bytes: file.size },
            limits,
        );
        if (!plan) return fileToDataUrl(file);

        const canvas = document.createElement("canvas");
        canvas.width = plan.width;
        canvas.height = plan.height;
        const context = canvas.getContext("2d");
        if (!context) return fileToDataUrl(file);
        context.drawImage(bitmap, 0, 0, plan.width, plan.height);

        // Un navigateur sans encodeur WebP rend du PNG, souvent plus lourd :
        // le JPEG est alors le bon repli pour une photo.
        const webp = canvas.toDataURL("image/webp", WEBP_QUALITY);
        return webp.startsWith("data:image/webp")
            ? webp
            : canvas.toDataURL("image/jpeg", WEBP_QUALITY);
    } finally {
        bitmap.close();
    }
}

/**
 * Lit un fichier image en data URL base64, à envoyer à une mutation qui
 * déclenche l'upload signé côté backend.
 */
export function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () =>
            reject(reader.error ?? new Error("Lecture du fichier impossible"));
        reader.readAsDataURL(file);
    });
}

import {
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

import {
    PRODUCT_IMAGE_MAX_UPLOAD_BYTES,
    PRODUCT_IMAGE_TARGET_HEIGHT,
    PRODUCT_IMAGE_TARGET_WIDTH,
} from "../utils/productImageProcessing";

const SUPPORTED_IMAGE_TYPES =
    new Set([
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/avif",
    ]);

export interface ProductImageUploadUrlResponse {
    uploadUrl: string;
    objectKey: string;
    publicUrl: string;
    contentType: string;
    expiresAt: string;
    width: number;
    height: number;
}

export interface ConfirmedProductImageResponse {
    objectKey: string;
    publicUrl: string;
    images: string[];
    contentType: string;
    fileSize: number;
    width: number;
    height: number;
}

export interface DeletedProductImageResponse {
    images: string[];
}

function productImagesPath(
    merchantId: number,
    productId: number,
    suffix: string,
): string {
    return (
        `/api/v1/merchants/${merchantId}` +
        `/products/${productId}/images${suffix}`
    );
}

function normalizeImageContentType(
    file: File,
): string {
    const normalized =
        file.type
            .split(";")[0]
            .trim()
            .toLowerCase();

    const contentType =
        normalized === "image/jpg"
            ? "image/jpeg"
            : normalized;

    if (!SUPPORTED_IMAGE_TYPES.has(contentType)) {
        throw new Error(
            `${file.name} is not a supported image. ` +
                "Use JPG, PNG, WebP or AVIF.",
        );
    }

    if (
        file.size <= 0 ||
        file.size > PRODUCT_IMAGE_MAX_UPLOAD_BYTES
    ) {
        throw new Error(
            `${file.name} must be no larger than 2 MB after optimization.`,
        );
    }

    return contentType;
}

export async function requestProductImageUploadUrl(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
    file: File,
): Promise<ProductImageUploadUrlResponse> {
    const contentType =
        normalizeImageContentType(file);

    return authenticatedRequest<ProductImageUploadUrlResponse>(
        getToken,
        productImagesPath(
            merchantId,
            productId,
            "/upload-url",
        ),
        {
            method: "POST",
            body: JSON.stringify({
                contentType,
                fileSize: file.size,
                width: PRODUCT_IMAGE_TARGET_WIDTH,
                height: PRODUCT_IMAGE_TARGET_HEIGHT,
            }),
        },
    );
}

export async function confirmProductImageUpload(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
    objectKey: string,
): Promise<ConfirmedProductImageResponse> {
    return authenticatedRequest<ConfirmedProductImageResponse>(
        getToken,
        productImagesPath(
            merchantId,
            productId,
            "/confirm",
        ),
        {
            method: "POST",
            body: JSON.stringify({
                objectKey,
            }),
        },
    );
}

export async function deleteProductImage(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
    imageUrl: string,
): Promise<DeletedProductImageResponse> {
    const query = new URLSearchParams({ imageUrl });

    return authenticatedRequest<DeletedProductImageResponse>(
        getToken,
        productImagesPath(
            merchantId,
            productId,
            `?${query.toString()}`,
        ),
        {
            method: "DELETE",
        },
    );
}

export async function uploadProductImage(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
    file: File,
): Promise<ConfirmedProductImageResponse> {
    const upload =
        await requestProductImageUploadUrl(
            getToken,
            merchantId,
            productId,
            file,
        );

    const uploadResponse =
        await fetch(upload.uploadUrl, {
            method: "PUT",
            headers: {
                /*
                 * This must exactly match the content type
                 * included in the presigned request.
                 */
                "Content-Type": upload.contentType,
            },
            body: file,
        });

    if (!uploadResponse.ok) {
        throw new Error(
            `Could not upload ${file.name}.`,
        );
    }

    return confirmProductImageUpload(
        getToken,
        merchantId,
        productId,
        upload.objectKey,
    );
}

/**
 * Upload sequentially so R2 confirmation appends the URLs
 * in the same order selected by the merchant.
 *
 * The first selected image therefore remains images[0]
 * and becomes the primary product image.
 */
export async function uploadProductImages(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
    files: readonly File[],
): Promise<ConfirmedProductImageResponse[]> {
    const results:
        ConfirmedProductImageResponse[] = [];

    for (const file of files) {
        results.push(
            await uploadProductImage(
                getToken,
                merchantId,
                productId,
                file,
            ),
        );
    }

    return results;
}

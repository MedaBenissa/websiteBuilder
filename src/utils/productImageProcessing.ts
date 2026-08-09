export const PRODUCT_IMAGE_TARGET_WIDTH = 1200;
export const PRODUCT_IMAGE_TARGET_HEIGHT = 1200;
export const PRODUCT_IMAGE_MAX_SOURCE_BYTES =
    8 * 1024 * 1024;
export const PRODUCT_IMAGE_MAX_UPLOAD_BYTES =
    2 * 1024 * 1024;

const PRODUCT_IMAGE_MIN_SOURCE_EDGE = 480;
const PRODUCT_IMAGE_MAX_SOURCE_EDGE = 6000;
const PRODUCT_IMAGE_MAX_SOURCE_PIXELS =
    24_000_000;

const SUPPORTED_SOURCE_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
]);

interface ImageDimensions {
    width: number;
    height: number;
}

function normalizedImageType(file: File): string {
    const normalized = file.type
        .split(";")[0]
        .trim()
        .toLowerCase();

    return normalized === "image/jpg"
        ? "image/jpeg"
        : normalized;
}

function readUint24LittleEndian(
    bytes: Uint8Array,
    offset: number,
): number {
    return (
        bytes[offset] |
        (bytes[offset + 1] << 8) |
        (bytes[offset + 2] << 16)
    );
}

function ascii(
    bytes: Uint8Array,
    offset: number,
    length: number,
): string {
    return String.fromCharCode(
        ...bytes.slice(offset, offset + length),
    );
}

function readPngDimensions(
    bytes: Uint8Array,
): ImageDimensions {
    const pngSignature = [
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
    ];

    if (
        bytes.length < 24 ||
        !pngSignature.every(
            (value, index) =>
                bytes[index] === value,
        )
    ) {
        throw new Error(
            "The selected PNG file is invalid.",
        );
    }

    const view = new DataView(
        bytes.buffer,
        bytes.byteOffset,
        bytes.byteLength,
    );

    return {
        width: view.getUint32(16, false),
        height: view.getUint32(20, false),
    };
}

function readJpegDimensions(
    bytes: Uint8Array,
): ImageDimensions {
    if (
        bytes.length < 4 ||
        bytes[0] !== 0xff ||
        bytes[1] !== 0xd8
    ) {
        throw new Error(
            "The selected JPG file is invalid.",
        );
    }

    const isStartOfFrame = (marker: number) =>
        [
            0xc0, 0xc1, 0xc2, 0xc3,
            0xc5, 0xc6, 0xc7,
            0xc9, 0xca, 0xcb,
            0xcd, 0xce, 0xcf,
        ].includes(marker);

    let offset = 2;

    while (offset + 3 < bytes.length) {
        while (
            offset < bytes.length &&
            bytes[offset] !== 0xff
        ) {
            offset += 1;
        }

        while (
            offset < bytes.length &&
            bytes[offset] === 0xff
        ) {
            offset += 1;
        }

        if (offset >= bytes.length) {
            break;
        }

        const marker = bytes[offset];
        offset += 1;

        if (
            marker === 0xd8 ||
            marker === 0xd9 ||
            marker === 0x01 ||
            (marker >= 0xd0 && marker <= 0xd7)
        ) {
            continue;
        }

        if (offset + 1 >= bytes.length) {
            break;
        }

        const segmentLength =
            (bytes[offset] << 8) |
            bytes[offset + 1];

        if (
            segmentLength < 2 ||
            offset + segmentLength > bytes.length
        ) {
            break;
        }

        if (isStartOfFrame(marker)) {
            if (segmentLength < 7) {
                break;
            }

            return {
                height:
                    (bytes[offset + 3] << 8) |
                    bytes[offset + 4],
                width:
                    (bytes[offset + 5] << 8) |
                    bytes[offset + 6],
            };
        }

        offset += segmentLength;
    }

    throw new Error(
        "The selected JPG dimensions could not be read.",
    );
}


function readAvifDimensions(
    bytes: Uint8Array,
): ImageDimensions {
    const view = new DataView(
        bytes.buffer,
        bytes.byteOffset,
        bytes.byteLength,
    );

    /*
     * AVIF stores display dimensions in an Image Spatial
     * Extents (ispe) box. It can be nested, so scan for
     * the box signature and validate its declared size.
     */
    for (
        let typeOffset = 4;
        typeOffset + 16 <= bytes.length;
        typeOffset += 1
    ) {
        if (
            ascii(bytes, typeOffset, 4) !==
            "ispe"
        ) {
            continue;
        }

        const boxStart = typeOffset - 4;
        const boxSize = view.getUint32(
            boxStart,
            false,
        );

        if (
            boxSize < 20 ||
            boxStart + boxSize > bytes.length
        ) {
            continue;
        }

        return {
            width: view.getUint32(
                typeOffset + 8,
                false,
            ),
            height: view.getUint32(
                typeOffset + 12,
                false,
            ),
        };
    }

    throw new Error(
        "The selected AVIF dimensions could not be read.",
    );
}

function readWebpDimensions(
    bytes: Uint8Array,
): ImageDimensions {
    if (
        bytes.length < 30 ||
        ascii(bytes, 0, 4) !== "RIFF" ||
        ascii(bytes, 8, 4) !== "WEBP"
    ) {
        throw new Error(
            "The selected WebP file is invalid.",
        );
    }

    const format = ascii(bytes, 12, 4);

    if (format === "VP8X") {
        return {
            width:
                1 +
                readUint24LittleEndian(
                    bytes,
                    24,
                ),
            height:
                1 +
                readUint24LittleEndian(
                    bytes,
                    27,
                ),
        };
    }

    if (format === "VP8L") {
        if (bytes[20] !== 0x2f) {
            throw new Error(
                "The selected WebP file is invalid.",
            );
        }

        const b1 = bytes[21];
        const b2 = bytes[22];
        const b3 = bytes[23];
        const b4 = bytes[24];

        return {
            width:
                1 +
                (((b2 & 0x3f) << 8) | b1),
            height:
                1 +
                (((b4 & 0x0f) << 10) |
                    (b3 << 2) |
                    ((b2 & 0xc0) >> 6)),
        };
    }

    if (
        format === "VP8 " &&
        bytes[23] === 0x9d &&
        bytes[24] === 0x01 &&
        bytes[25] === 0x2a
    ) {
        return {
            width:
                (bytes[26] |
                    (bytes[27] << 8)) &
                0x3fff,
            height:
                (bytes[28] |
                    (bytes[29] << 8)) &
                0x3fff,
        };
    }

    throw new Error(
        "The selected WebP dimensions could not be read.",
    );
}

async function readImageDimensions(
    file: File,
    contentType: string,
): Promise<ImageDimensions> {
    const bytes = new Uint8Array(
        await file.arrayBuffer(),
    );

    if (contentType === "image/png") {
        return readPngDimensions(bytes);
    }

    if (contentType === "image/jpeg") {
        return readJpegDimensions(bytes);
    }

    if (contentType === "image/avif") {
        return readAvifDimensions(bytes);
    }

    return readWebpDimensions(bytes);
}

function validateSourceDimensions(
    fileName: string,
    dimensions: ImageDimensions,
) {
    const { width, height } = dimensions;

    if (
        width < PRODUCT_IMAGE_MIN_SOURCE_EDGE ||
        height < PRODUCT_IMAGE_MIN_SOURCE_EDGE
    ) {
        throw new Error(
            `${fileName} is too small. ` +
                `Use an image at least ${PRODUCT_IMAGE_MIN_SOURCE_EDGE} × ` +
                `${PRODUCT_IMAGE_MIN_SOURCE_EDGE} pixels.`,
        );
    }

    if (
        width > PRODUCT_IMAGE_MAX_SOURCE_EDGE ||
        height > PRODUCT_IMAGE_MAX_SOURCE_EDGE ||
        width * height >
            PRODUCT_IMAGE_MAX_SOURCE_PIXELS
    ) {
        throw new Error(
            `${fileName} is too large. ` +
                "Use an image no larger than 6000 pixels per side or 24 megapixels.",
        );
    }
}

function canvasToBlob(
    canvas: HTMLCanvasElement,
    quality: number,
): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (blob) {
                    resolve(blob);
                    return;
                }

                reject(
                    new Error(
                        "The image could not be optimized.",
                    ),
                );
            },
            "image/webp",
            quality,
        );
    });
}

function optimizedFileName(
    originalName: string,
): string {
    const withoutExtension = originalName
        .replace(/\.[^/.]+$/, "")
        .trim();

    return `${withoutExtension || "product-image"}.webp`;
}

export async function processProductImage(
    file: File,
): Promise<File> {
    const contentType = normalizedImageType(file);

    if (!SUPPORTED_SOURCE_TYPES.has(contentType)) {
        throw new Error(
            `${file.name} is not supported. ` +
                "Use JPG, PNG, WebP or AVIF.",
        );
    }

    if (
        file.size <= 0 ||
        file.size > PRODUCT_IMAGE_MAX_SOURCE_BYTES
    ) {
        throw new Error(
            `${file.name} must be smaller than 8 MB.`,
        );
    }

    const dimensions =
        await readImageDimensions(
            file,
            contentType,
        );

    validateSourceDimensions(
        file.name,
        dimensions,
    );

    const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
    });

    try {
        const canvas =
            document.createElement("canvas");

        canvas.width = PRODUCT_IMAGE_TARGET_WIDTH;
        canvas.height = PRODUCT_IMAGE_TARGET_HEIGHT;

        const context = canvas.getContext("2d", {
            alpha: false,
        });

        if (!context) {
            throw new Error(
                "The browser could not process the selected image.",
            );
        }

        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";

        /*
         * Keep the complete product visible. Landscape and portrait
         * photos are fitted inside one consistent square canvas rather
         * than being cropped through the middle.
         */
        context.fillStyle = "#ffffff";
        context.fillRect(
            0,
            0,
            PRODUCT_IMAGE_TARGET_WIDTH,
            PRODUCT_IMAGE_TARGET_HEIGHT,
        );

        const scale = Math.min(
            PRODUCT_IMAGE_TARGET_WIDTH /
                bitmap.width,
            PRODUCT_IMAGE_TARGET_HEIGHT /
                bitmap.height,
        );

        const drawWidth =
            bitmap.width * scale;
        const drawHeight =
            bitmap.height * scale;
        const drawX =
            (PRODUCT_IMAGE_TARGET_WIDTH -
                drawWidth) /
            2;
        const drawY =
            (PRODUCT_IMAGE_TARGET_HEIGHT -
                drawHeight) /
            2;

        context.drawImage(
            bitmap,
            drawX,
            drawY,
            drawWidth,
            drawHeight,
        );

        let optimizedBlob: Blob | null = null;

        for (const quality of [
            0.86, 0.78, 0.68, 0.58,
        ]) {
            const candidate =
                await canvasToBlob(
                    canvas,
                    quality,
                );

            optimizedBlob = candidate;

            if (
                candidate.size <=
                PRODUCT_IMAGE_MAX_UPLOAD_BYTES
            ) {
                break;
            }
        }

        if (
            !optimizedBlob ||
            optimizedBlob.size >
                PRODUCT_IMAGE_MAX_UPLOAD_BYTES
        ) {
            throw new Error(
                `${file.name} could not be reduced below 2 MB.`,
            );
        }

        return new File(
            [optimizedBlob],
            optimizedFileName(file.name),
            {
                type: "image/webp",
                lastModified: Date.now(),
            },
        );
    } finally {
        bitmap.close();
    }
}

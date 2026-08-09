import type {
    StorefrontProduct,
} from "../services/storefrontApi";

export function isActiveStorefrontProduct(
    product: StorefrontProduct,
): boolean {
    return (
        product.status
            .trim()
            .toLowerCase() === "active"
    );
}

export function isProductAvailable(
    product: StorefrontProduct,
): boolean {
    return (
        isActiveStorefrontProduct(product) &&
        product.inStock &&
        product.stockQuantity > 0
    );
}

export function productMaximumQuantity(
    product: StorefrontProduct,
): number {
    if (!isProductAvailable(product)) {
        return 0;
    }

    return Math.max(
        0,
        Math.min(
            99,
            product.stockQuantity,
        ),
    );
}

export function colorMaximumQuantity(
    product: StorefrontProduct,
    colorHex: string | null,
): number {
    const productMaximum = productMaximumQuantity(product);
    if (product.colors.length === 0) {
        return colorHex === null ? productMaximum : 0;
    }

    const color = product.colors.find(
        (candidate) => candidate.hex === colorHex,
    );

    return color
        ? Math.min(productMaximum, color.stockQuantity)
        : 0;
}

export function variantForColor(
    product: StorefrontProduct,
    colorHex: string | null,
) {
    return colorHex === null
        ? null
        : product.colors.find((color) => color.hex === colorHex) ?? null;
}

export function productPriceForColor(
    product: StorefrontProduct,
    colorHex: string | null,
): number {
    return variantForColor(product, colorHex)?.price ?? product.price;
}

export function productStartingPrice(product: StorefrontProduct): number {
    if (product.colors.length === 0) return product.price;
    return Math.min(...product.colors.map((color) => color.price));
}

export function productAvailabilityLabel(
    product: StorefrontProduct,
    locale: "en" | "ar" = "en",
): string {
    if (!isProductAvailable(product)) {
        return locale === "ar" ? "غير متوفر" : "Out of stock";
    }

    if (product.productType === "Digital") {
        if (product.stockQuantity <= 5) {
            if (locale === "ar") {
                if (product.stockQuantity === 1) return "متبقي كود واحد فقط";
                if (product.stockQuantity === 2) return "متبقي كودان فقط";
                return `متبقي ${product.stockQuantity} أكواد فقط`;
            }
            return `Only ${product.stockQuantity} code${product.stockQuantity === 1 ? "" : "s"} left`;
        }
        return locale === "ar" ? "تسليم رقمي" : "Digital delivery";
    }

    if (product.stockQuantity <= 5) {
        return locale === "ar"
            ? `متبقي ${product.stockQuantity} فقط`
            : `Only ${product.stockQuantity} left`;
    }

    return locale === "ar" ? "متوفر" : "In stock";
}

export function getPrimaryProductImage(
    product: StorefrontProduct,
): string | null {
    return product.images[0] ?? null;
}

export function getProductGallery(
    product: StorefrontProduct,
): string[] {
    return product.images.slice(0, product.productType === "Digital" ? 2 : 10);
}

import {
    CART_MAX_AGE_MS,
    CART_MAX_QUANTITY_PER_ITEM,
    CART_MAX_UNIQUE_ITEMS,
    CART_STORAGE_VERSION,
    type StoredCart,
    type StoredCartItem,
} from "./cartTypes";

const CART_STORAGE_PREFIX =
    "storefront-cart";

function canUseLocalStorage(): boolean {
    return (
        typeof window !== "undefined" &&
        typeof window.localStorage !==
            "undefined"
    );
}

export function normalizeMerchantSlug(
    merchantSlug: string,
): string {
    return merchantSlug
        .trim()
        .toLowerCase();
}

export function createCartStorageKey(
    merchantSlug: string,
): string {
    return (
        `${CART_STORAGE_PREFIX}:` +
        encodeURIComponent(
            normalizeMerchantSlug(
                merchantSlug,
            ),
        )
    );
}

function normalizePositiveInteger(
    value: unknown,
): number | null {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value)
    ) {
        return null;
    }

    const normalized =
        Math.floor(value);

    return normalized > 0
        ? normalized
        : null;
}

export function normalizeStoredCartItems(
    value: unknown,
): StoredCartItem[] {
    if (!Array.isArray(value)) {
        return [];
    }

    const quantitiesByProduct = new Map<string, StoredCartItem>();

    for (const candidate of value) {
        if (
            typeof candidate !== "object" ||
            candidate === null ||
            Array.isArray(candidate)
        ) {
            continue;
        }

        const record = candidate as Record<
            string,
            unknown
        >;

        const productId =
            normalizePositiveInteger(
                record.productId,
            );

        const quantity =
            normalizePositiveInteger(
                record.quantity,
            );

        const colorHex = typeof record.colorHex === "string" && /^#[0-9a-f]{6}$/i.test(record.colorHex.trim())
            ? record.colorHex.trim().toUpperCase() : null;
        if (
            productId === null ||
            quantity === null
        ) {
            continue;
        }

        const key = `${productId}:${colorHex ?? ""}`;
        if (!quantitiesByProduct.has(key) &&
            quantitiesByProduct.size >=
                CART_MAX_UNIQUE_ITEMS
        ) {
            continue;
        }

        const existing = quantitiesByProduct.get(key)?.quantity ?? 0;
        quantitiesByProduct.set(key, { productId, colorHex, quantity: Math.min(
                CART_MAX_QUANTITY_PER_ITEM,
                existing + quantity,
            ) });
    }

    return Array.from(
        quantitiesByProduct,
        ([, item]) => item,
    );
}

function parseStoredCart(
    rawValue: string,
    merchantSlug: string,
): StoredCartItem[] | null {
    let parsed: unknown;

    try {
        parsed = JSON.parse(rawValue);
    } catch {
        return null;
    }

    if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
    ) {
        return null;
    }

    const record = parsed as Record<
        string,
        unknown
    >;

    if (
        record.version !==
        CART_STORAGE_VERSION
    ) {
        return null;
    }

    if (
        typeof record.merchantSlug !==
            "string" ||
        normalizeMerchantSlug(
            record.merchantSlug,
        ) !==
            normalizeMerchantSlug(
                merchantSlug,
            )
    ) {
        return null;
    }

    if (
        typeof record.updatedAt !==
        "string"
    ) {
        return null;
    }

    const updatedAt = Date.parse(
        record.updatedAt,
    );

    if (
        !Number.isFinite(updatedAt) ||
        Date.now() - updatedAt >
            CART_MAX_AGE_MS
    ) {
        return null;
    }

    return normalizeStoredCartItems(
        record.items,
    );
}

export function readStoredCart(
    storageKey: string,
    merchantSlug: string,
): StoredCartItem[] {
    if (!canUseLocalStorage()) {
        return [];
    }

    try {
        const rawValue =
            window.localStorage.getItem(
                storageKey,
            );

        if (!rawValue) {
            return [];
        }

        const parsed = parseStoredCart(
            rawValue,
            merchantSlug,
        );

        if (parsed === null) {
            window.localStorage.removeItem(
                storageKey,
            );

            return [];
        }

        return parsed;
    } catch {
        /*
         * Browsers can deny storage access in strict privacy
         * modes. The cart still works in React memory.
         */
        return [];
    }
}

export function writeStoredCart(
    storageKey: string,
    merchantSlug: string,
    items: readonly StoredCartItem[],
): void {
    if (!canUseLocalStorage()) {
        return;
    }

    const normalizedItems =
        normalizeStoredCartItems(items);

    try {
        if (normalizedItems.length === 0) {
            window.localStorage.removeItem(
                storageKey,
            );

            return;
        }

        const cart: StoredCart = {
            version: CART_STORAGE_VERSION,
            merchantSlug:
                normalizeMerchantSlug(
                    merchantSlug,
                ),
            updatedAt:
                new Date().toISOString(),
            items: normalizedItems,
        };

        window.localStorage.setItem(
            storageKey,
            JSON.stringify(cart),
        );
    } catch {
        /*
         * Storage quota or browser privacy settings should not
         * break the in-memory cart experience.
         */
    }
}

export function clearStoredCart(
    storageKey: string,
): void {
    if (!canUseLocalStorage()) {
        return;
    }

    try {
        window.localStorage.removeItem(
            storageKey,
        );
    } catch {
        // Nothing else is required.
    }
}

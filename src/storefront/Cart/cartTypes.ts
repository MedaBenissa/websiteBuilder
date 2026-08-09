export const CART_STORAGE_VERSION = 2;

export const CART_MAX_UNIQUE_ITEMS = 100;

export const CART_MAX_QUANTITY_PER_ITEM = 99;

export const CART_MAX_AGE_MS =
    30 * 24 * 60 * 60 * 1000;

export interface StoredCartItem {
    productId: number;
    colorHex: string | null;
    quantity: number;
}

export interface StoredCart {
    version: typeof CART_STORAGE_VERSION;
    merchantSlug: string;
    updatedAt: string;
    items: StoredCartItem[];
}

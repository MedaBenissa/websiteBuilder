import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import type {
    StorefrontProduct,
} from "../../services/storefrontApi";

import type {
    StorefrontCartItem,
    StorefrontMode,
} from "../storefrontTypes";

import {
    colorMaximumQuantity,
    isProductAvailable,
    productPriceForColor,
    productMaximumQuantity,
} from "../storefrontProduct";

import {
    CART_MAX_QUANTITY_PER_ITEM,
    CART_MAX_UNIQUE_ITEMS,
    type StoredCartItem,
} from "./cartTypes";

import {
    clearStoredCart,
    createCartStorageKey,
    normalizeMerchantSlug,
    readStoredCart,
    writeStoredCart,
} from "./cartStorage";

interface UseStorefrontCartOptions {
    merchantSlug: string;
    mode: StorefrontMode;
    products: StorefrontProduct[];
}

interface StorefrontCartState {
    identity: string;
    items: StoredCartItem[];
}

export interface StorefrontCartController {
    cartItems: StorefrontCartItem[];
    cartCount: number;
    cartSubtotal: number;
    addToCart: (
        product: StorefrontProduct,
        quantity?: number,
        colorHex?: string | null,
    ) => void;
    updateCartQuantity: (
        productId: number,
        quantity: number,
        colorHex?: string | null,
    ) => void;
    removeFromCart: (
        productId: number,
        colorHex?: string | null,
    ) => void;
    clearCart: () => void;
}

function sameStoredItems(
    left: readonly StoredCartItem[],
    right: readonly StoredCartItem[],
): boolean {
    return (
        left.length === right.length &&
        left.every(
            (item, index) =>
                item.productId ===
                    right[index]?.productId &&
                item.colorHex === right[index]?.colorHex &&
                item.quantity ===
                    right[index]?.quantity,
        )
    );
}

function createInitialState(
    identity: string,
    persist: boolean,
    storageKey: string,
    merchantSlug: string,
): StorefrontCartState {
    return {
        identity,
        items: persist
            ? readStoredCart(
                  storageKey,
                  merchantSlug,
              )
            : [],
    };
}

export function useStorefrontCart({
    merchantSlug,
    mode,
    products,
}: UseStorefrontCartOptions): StorefrontCartController {
    /*
     * Editor/setup/preview carts remain temporary. Only the
     * real public storefront persists a guest cart.
     */
    const persist = mode === "public";

    const normalizedMerchantSlug =
        normalizeMerchantSlug(
            merchantSlug,
        );

    const storageKey = useMemo(
        () =>
            createCartStorageKey(
                normalizedMerchantSlug,
            ),
        [normalizedMerchantSlug],
    );

    const identity = persist
        ? `persistent:${storageKey}`
        : `memory:${mode}:${normalizedMerchantSlug}`;

    const [state, setState] =
        useState<StorefrontCartState>(() =>
            createInitialState(
                identity,
                persist,
                storageKey,
                normalizedMerchantSlug,
            ),
        );

    useEffect(() => {
        setState((current) => {
            if (
                current.identity === identity
            ) {
                return current;
            }

            return createInitialState(
                identity,
                persist,
                storageKey,
                normalizedMerchantSlug,
            );
        });
    }, [
        identity,
        normalizedMerchantSlug,
        persist,
        storageKey,
    ]);

    const storedItems =
        state.identity === identity
            ? state.items
            : [];

    const productById = useMemo(
        () =>
            new Map(
                products.map((product) => [
                    product.id,
                    product,
                ]),
            ),
        [products],
    );

    const updateStoredItems = useCallback(
        (
            updater: (
                current: StoredCartItem[],
            ) => StoredCartItem[],
        ) => {
            setState((current) => {
                const currentItems =
                    current.identity === identity
                        ? current.items
                        : persist
                          ? readStoredCart(
                                storageKey,
                                normalizedMerchantSlug,
                            )
                          : [];

                const updatedItems =
                    updater(currentItems);

                return {
                    identity,
                    items: updatedItems,
                };
            });
        },
        [
            identity,
            normalizedMerchantSlug,
            persist,
            storageKey,
        ],
    );

    /*
     * Reconcile local data against the current server product
     * response. Missing, inactive and unavailable products are
     * removed, and quantities are clamped to current stock.
     */
    useEffect(() => {
        updateStoredItems((current) => {
            const reservedQuantityByProduct = new Map<
                number,
                number
            >();
            const reconciled =
                current.flatMap((item) => {
                    const product =
                        productById.get(
                            item.productId,
                        );

                    if (
                        !product ||
                        !isProductAvailable(
                            product,
                        )
                    ) {
                        return [];
                    }

                    const maximum = colorMaximumQuantity(
                        product,
                        item.colorHex,
                    );
                    const productMaximum = productMaximumQuantity(
                        product,
                    );

                    if (maximum <= 0) {
                        return [];
                    }

                    const hasSelectedColor =
                        product.colors.length === 0
                            ? item.colorHex === null
                            : item.colorHex !== null &&
                              product.colors.some(
                                  (color) =>
                                      color.hex ===
                                      item.colorHex,
                              );

                    if (!hasSelectedColor) {
                        return [];
                    }

                    const remaining = Math.max(
                        0,
                        productMaximum -
                            (reservedQuantityByProduct.get(
                                item.productId,
                            ) ?? 0),
                    );
                    const quantity = Math.min(
                        item.quantity,
                        maximum,
                        remaining,
                        CART_MAX_QUANTITY_PER_ITEM,
                    );

                    if (quantity <= 0) {
                        return [];
                    }

                    reservedQuantityByProduct.set(
                        item.productId,
                        (reservedQuantityByProduct.get(
                            item.productId,
                        ) ?? 0) + quantity,
                    );

                    return [{
                        productId:
                            item.productId,
                        colorHex: item.colorHex,
                        quantity,
                    }];
                });

            return sameStoredItems(
                current,
                reconciled,
            )
                ? current
                : reconciled;
        });
    }, [
        productById,
        updateStoredItems,
    ]);

    useEffect(() => {
        if (
            !persist ||
            state.identity !== identity
        ) {
            return;
        }

        writeStoredCart(
            storageKey,
            normalizedMerchantSlug,
            state.items,
        );
    }, [
        identity,
        normalizedMerchantSlug,
        persist,
        state,
        storageKey,
    ]);

    /* Synchronize the same store's cart across browser tabs. */
    useEffect(() => {
        if (
            !persist ||
            typeof window === "undefined"
        ) {
            return;
        }

        function synchronizeCart(
            event: StorageEvent,
        ) {
            if (event.key !== storageKey) {
                return;
            }

            setState({
                identity,
                items: readStoredCart(
                    storageKey,
                    normalizedMerchantSlug,
                ),
            });
        }

        window.addEventListener(
            "storage",
            synchronizeCart,
        );

        return () => {
            window.removeEventListener(
                "storage",
                synchronizeCart,
            );
        };
    }, [
        identity,
        normalizedMerchantSlug,
        persist,
        storageKey,
    ]);

    const cartItems = useMemo(
        () =>
            storedItems.flatMap((item) => {
                const product =
                    productById.get(
                        item.productId,
                    );

                if (!product) {
                    return [];
                }

                return [{
                    product,
                    colorHex: item.colorHex,
                    colorName: item.colorHex ? product.colors.find((color) => color.hex === item.colorHex)?.name ?? null : null,
                    colorImageUrl: item.colorHex ? product.colors.find((color) => color.hex === item.colorHex)?.imageUrls[0] ?? null : null,
                    quantity: item.quantity,
                }];
            }),
        [productById, storedItems],
    );

    const cartCount = useMemo(
        () =>
            cartItems.reduce(
                (total, item) =>
                    total + item.quantity,
                0,
            ),
        [cartItems],
    );

    const cartSubtotal = useMemo(
        () =>
            cartItems.reduce(
                (total, item) =>
                    total +
                    productPriceForColor(item.product, item.colorHex) *
                        item.quantity,
                0,
            ),
        [cartItems],
    );

    const addToCart = useCallback(
        (
            product: StorefrontProduct,
            quantity = 1,
            colorHex: string | null = null,
        ) => {
            const latestProduct =
                productById.get(product.id);

            if (
                !latestProduct ||
                !isProductAvailable(
                    latestProduct,
                )
            ) {
                return;
            }

            const normalizedColor = colorHex?.toUpperCase() ?? null;
            const maximum = colorMaximumQuantity(
                latestProduct,
                normalizedColor,
            );
            const productMaximum = productMaximumQuantity(
                latestProduct,
            );

            const requestedQuantity =
                Number.isFinite(quantity)
                    ? Math.floor(quantity)
                    : 1;

            const quantityToAdd = Math.max(
                1,
                Math.min(
                    maximum,
                    CART_MAX_QUANTITY_PER_ITEM,
                    requestedQuantity,
                ),
            );

            if (latestProduct.colors.length > 0 && !latestProduct.colors.some((color) => color.hex === normalizedColor)) return;
            if (latestProduct.colors.length === 0 && normalizedColor !== null) return;
            updateStoredItems((current) => {
                const quantityForProduct = current
                    .filter((item) => item.productId === latestProduct.id)
                    .reduce((total, item) => total + item.quantity, 0);
                const existingColorQuantity = current
                    .filter(
                        (item) =>
                            item.productId === latestProduct.id &&
                            item.colorHex === normalizedColor,
                    )
                    .reduce((total, item) => total + item.quantity, 0);
                const allowedToAdd = Math.max(0, Math.min(
                    maximum - existingColorQuantity,
                    productMaximum - quantityForProduct,
                ));
                if (allowedToAdd === 0) return current;
                const existing =
                    current.find(
                        (item) =>
                            item.productId ===
                            latestProduct.id && item.colorHex === normalizedColor,
                    );

                if (!existing) {
                    if (
                        current.length >=
                        CART_MAX_UNIQUE_ITEMS
                    ) {
                        return current;
                    }

                    return [
                        ...current,
                        {
                            productId:
                                latestProduct.id,
                            colorHex: normalizedColor,
                            quantity: Math.min(quantityToAdd, allowedToAdd),
                        },
                    ];
                }

                return current.map((item) =>
                    item.productId ===
                    latestProduct.id && item.colorHex === normalizedColor
                        ? {
                              ...item,
                              quantity: Math.min(
                                  maximum,
                                  CART_MAX_QUANTITY_PER_ITEM,
                                  item.quantity + Math.min(quantityToAdd, allowedToAdd),
                              ),
                          }
                        : item,
                );
            });
        },
        [productById, updateStoredItems],
    );

    const updateCartQuantity = useCallback(
        (
            productId: number,
            quantity: number,
            colorHex: string | null = null,
        ) => {
            if (
                !Number.isFinite(quantity) ||
                quantity <= 0
            ) {
                updateStoredItems((current) =>
                    current.filter(
                        (item) =>
                            item.productId !==
                            productId || item.colorHex !== colorHex,
                    ),
                );

                return;
            }

            const product =
                productById.get(productId);

            if (
                !product ||
                !isProductAvailable(product)
            ) {
                updateStoredItems((current) =>
                    current.filter(
                        (item) =>
                    item.productId !==
                            productId || item.colorHex !== colorHex,
                    ),
                );

                return;
            }

            const maximum = colorMaximumQuantity(
                product,
                colorHex,
            );
            const productMaximum = productMaximumQuantity(
                product,
            );

            updateStoredItems((current) => {
                const quantityForOtherColors = current
                    .filter(
                        (item) =>
                            item.productId === productId &&
                            item.colorHex !== colorHex,
                    )
                    .reduce(
                        (total, item) =>
                            total + item.quantity,
                        0,
                    );
                const maximumForThisColor = Math.max(
                    0,
                    Math.min(
                        maximum,
                        productMaximum - quantityForOtherColors,
                    ),
                );

                if (maximumForThisColor <= 0) {
                    return current.filter(
                        (item) =>
                            item.productId !== productId ||
                            item.colorHex !== colorHex,
                    );
                }

                return current.map((item) =>
                    item.productId === productId && item.colorHex === colorHex
                        ? {
                              ...item,
                              quantity: Math.max(
                                  1,
                                  Math.min(
                                      maximumForThisColor,
                                      CART_MAX_QUANTITY_PER_ITEM,
                                      Math.floor(
                                          quantity,
                                      ),
                                  ),
                              ),
                          }
                        : item,
                );
            });
        },
        [productById, updateStoredItems],
    );

    const removeFromCart = useCallback(
        (productId: number, colorHex: string | null = null) => {
            updateStoredItems((current) =>
                current.filter(
                    (item) =>
                        item.productId !==
                        productId || item.colorHex !== colorHex,
                ),
            );
        },
        [updateStoredItems],
    );

    const clearCart = useCallback(() => {
        if (persist) {
            clearStoredCart(storageKey);
        }

        setState({
            identity,
            items: [],
        });
    }, [identity, persist, storageKey]);

    return {
        cartItems,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
    };
}

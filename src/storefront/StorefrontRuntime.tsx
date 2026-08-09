import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import type {
    StorefrontProduct,
} from "../services/storefrontApi";

import {
    useI18n,
} from "../i18n/I18nProvider";

import type {
    StorefrontMode,
    StorefrontRuntimeValue,
} from "./storefrontTypes";

import {
    colorMaximumQuantity,
    isActiveStorefrontProduct,
    isProductAvailable,
    productMaximumQuantity,
} from "./storefrontProduct";

import {
    useStorefrontCart,
} from "./Cart/useStorefrontCart";

import StorefrontToastViewport, {
    type StorefrontToast,
    type StorefrontToastKind,
} from "./StorefrontToastViewport";

const demoProducts: Array<
    Omit<StorefrontProduct, "productType" | "colors">
> = [
    {
        id: -1,
        status: "Active",
        slug: "preview-runner",
        name: "Everyday Runner",
        description:
            "Lightweight comfort with a clean modern profile.",
        price: 129,
        currency: "EUR",
        images: [
            "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1000&q=85",
        ],
        stockQuantity: 12,
        inStock: true,
        featured: true,
    },
    {
        id: -2,
        status: "Active",
        slug: "preview-watch",
        name: "Form Watch",
        description:
            "A quietly refined daily watch with a minimal dial.",
        price: 189,
        currency: "EUR",
        images: [
            "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=85",
        ],
        stockQuantity: 4,
        inStock: true,
        featured: true,
    },
    {
        id: -3,
        status: "Active",
        slug: "preview-headphones",
        name: "Studio Headphones",
        description:
            "Balanced sound, soft cushions and wireless freedom.",
        price: 149,
        currency: "EUR",
        images: [
            "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=1000&q=85",
        ],
        stockQuantity: 9,
        inStock: true,
        featured: true,
    },
    {
        id: -4,
        status: "Active",
        slug: "preview-backpack",
        name: "City Backpack",
        description:
            "A structured carry-all for work, travel and weekends.",
        price: 98,
        currency: "EUR",
        images: [
            "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=1000&q=85",
        ],
        stockQuantity: 7,
        inStock: true,
        featured: false,
    },
    {
        id: -5,
        status: "Active",
        slug: "preview-serum",
        name: "Daily Renewal Serum",
        description:
            "A lightweight daily formula for hydrated, luminous skin.",
        price: 42,
        currency: "EUR",
        images: [
            "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=85",
        ],
        stockQuantity: 14,
        inStock: true,
        featured: true,
    },
    {
        id: -6,
        status: "Active",
        slug: "preview-sunglasses",
        name: "Frame 02 Sunglasses",
        description:
            "Sculpted frames with UV protection and an easy fit.",
        price: 119,
        currency: "EUR",
        images: [
            "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1000&q=85",
        ],
        stockQuantity: 0,
        inStock: false,
        featured: false,
    },
    {
        id: -7,
        status: "Active",
        slug: "preview-shirt",
        name: "Relaxed Cotton Shirt",
        description:
            "A soft structured layer designed for year-round wear.",
        price: 79,
        currency: "EUR",
        images: [
            "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1000&q=85",
        ],
        stockQuantity: 11,
        inStock: true,
        featured: false,
    },
    {
        id: -8,
        status: "Active",
        slug: "preview-camera",
        name: "Pocket Camera",
        description:
            "A compact creative companion for everyday moments.",
        price: 249,
        currency: "EUR",
        images: [
            "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1000&q=85",
            "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=1000&q=85",
        ],
        stockQuantity: 5,
        inStock: true,
        featured: true,
    },
];

const StorefrontRuntimeContext =
    createContext<StorefrontRuntimeValue | null>(
        null,
    );

interface StorefrontRuntimeProviderProps {
    merchantName: string;
    merchantSlug: string;
    merchantPhone?: string;
    mode: StorefrontMode;
    currency?: string;
    products?: StorefrontProduct[];
    overlayRoot?: HTMLElement | null;
    children: ReactNode;
    onNavigate?: (path: string) => void;
}

export function StorefrontRuntimeProvider({
    merchantName,
    merchantSlug,
    merchantPhone = "",
    mode,
    currency,
    products = [],
    overlayRoot = null,
    children,
    onNavigate,
}: StorefrontRuntimeProviderProps) {
    const {
        locale,
    } = useI18n();

    const resolvedCurrency =
        currency?.trim().toUpperCase() ||
        products[0]?.currency?.trim().toUpperCase() ||
        "LYD";

    const runtimeProducts = useMemo(() => {
        const activeProducts =
            products.filter(
                isActiveStorefrontProduct,
            );

        if (activeProducts.length > 0) {
            return activeProducts;
        }

        /*
         * Demo products are editor/preview-only. A published
         * storefront must never display fictional inventory.
         */
        return mode === "public"
            ? []
            : demoProducts.map((product): StorefrontProduct => ({
                  ...product,
                  currency: resolvedCurrency,
                  productType: "Physical",
                  colors: [],
              }));
    }, [mode, products, resolvedCurrency]);

    const {
        cartItems,
        cartCount,
        cartSubtotal,
        addToCart: addToCartRaw,
        updateCartQuantity:
            updateCartQuantityRaw,
        removeFromCart: removeFromCartRaw,
        clearCart,
    } = useStorefrontCart({
        merchantSlug,
        mode,
        products: runtimeProducts,
    });

    const notificationsEnabled =
        mode === "public" ||
        overlayRoot !== null;

    const [toasts, setToasts] =
        useState<StorefrontToast[]>([]);

    const toastTimeouts = useRef(
        new Map<
            string,
            ReturnType<typeof setTimeout>
        >(),
    );

    const dismissToast = useCallback(
        (toastId: string) => {
            const timeout =
                toastTimeouts.current.get(
                    toastId,
                );

            if (timeout) {
                clearTimeout(timeout);
                toastTimeouts.current.delete(
                    toastId,
                );
            }

            setToasts((current) =>
                current.filter(
                    (toast) =>
                        toast.id !== toastId,
                ),
            );
        },
        [],
    );

    const pushToast = useCallback(
        (
            kind: StorefrontToastKind,
            title: string,
            message?: string,
        ) => {
            /*
             * Cart notifications are customer-facing storefront UI.
             * Never display them over the merchant platform/editor.
             */
            if (!notificationsEnabled) {
                return;
            }

            const toastId =
                typeof globalThis.crypto
                    ?.randomUUID === "function"
                    ? globalThis.crypto.randomUUID()
                    : `toast-${Date.now()}-${Math.random()}`;

            const toast: StorefrontToast = {
                id: toastId,
                kind,
                title,
                message,
            };

            setToasts((current) =>
                [...current, toast].slice(-3),
            );

            const timeout = setTimeout(
                () => dismissToast(toastId),
                kind === "warning"
                    ? 4_500
                    : 3_500,
            );

            toastTimeouts.current.set(
                toastId,
                timeout,
            );
        },
        [
            dismissToast,
            notificationsEnabled,
        ],
    );

    useEffect(() => {
        return () => {
            for (
                const timeout of
                toastTimeouts.current.values()
            ) {
                clearTimeout(timeout);
            }

            toastTimeouts.current.clear();
        };
    }, []);

    const addToCart = useCallback(
        (
            product: StorefrontProduct,
            quantity = 1,
            colorHex: string | null = null,
        ) => {
            const latestProduct =
                runtimeProducts.find(
                    (candidate) =>
                        candidate.id === product.id,
                );

            if (
                !latestProduct ||
                !isProductAvailable(
                    latestProduct,
                )
            ) {
                pushToast(
                    "warning",
                    "Product unavailable",
                    `${product.name} is currently out of stock.`,
                );
                return;
            }

            const resolvedColorHex = colorHex?.toUpperCase() ?? latestProduct.colors[0]?.hex ?? null;
            const maximum = colorMaximumQuantity(
                latestProduct,
                resolvedColorHex,
            );
            const productMaximum = productMaximumQuantity(
                latestProduct,
            );

            const currentQuantity = cartItems
                .filter((item) => item.product.id === latestProduct.id)
                .reduce((total, item) => total + item.quantity, 0);
            const currentColorQuantity = cartItems
                .filter(
                    (item) =>
                        item.product.id === latestProduct.id &&
                        item.colorHex === resolvedColorHex,
                )
                .reduce((total, item) => total + item.quantity, 0);

            if (
                currentQuantity >= productMaximum ||
                currentColorQuantity >= maximum
            ) {
                pushToast(
                    "warning",
                    "Maximum stock reached",
                    `All available units of this color are already in your cart.`,
                );
                return;
            }

            const requestedQuantity =
                Number.isFinite(quantity)
                    ? Math.max(
                          1,
                          Math.floor(quantity),
                      )
                    : 1;

            const addedQuantity = Math.min(
                requestedQuantity,
                maximum - currentColorQuantity,
                productMaximum - currentQuantity,
            );

            addToCartRaw(
                latestProduct,
                requestedQuantity,
                resolvedColorHex,
            );

            const nextQuantity =
                currentQuantity +
                addedQuantity;

            if (
                nextQuantity >= productMaximum ||
                currentColorQuantity + addedQuantity >= maximum
            ) {
                pushToast(
                    "warning",
                    "Maximum stock reached",
                    `${addedQuantity} × ${latestProduct.name} added. You now have the maximum available quantity (${maximum}) in your cart.`,
                );
                return;
            }

            pushToast(
                "success",
                "Added to cart",
                `${addedQuantity} × ${latestProduct.name} added to your cart.`,
            );
        },
        [
            addToCartRaw,
            cartItems,
            pushToast,
            runtimeProducts,
        ],
    );

    const updateCartQuantity = useCallback(
        (
            productId: number,
            quantity: number,
            colorHex: string | null = null,
        ) => {
            const cartItem =
                cartItems.find(
                    (item) =>
                        item.product.id ===
                        productId && item.colorHex === colorHex,
                );

            if (!cartItem) {
                return;
            }

            if (
                !Number.isFinite(quantity) ||
                quantity <= 0
            ) {
                updateCartQuantityRaw(
                    productId,
                    quantity,
                    colorHex,
                );
                return;
            }

            const maximum = colorMaximumQuantity(
                cartItem.product,
                colorHex,
            );

            const requestedQuantity =
                Math.floor(quantity);

            updateCartQuantityRaw(
                productId,
                requestedQuantity,
                colorHex,
            );

            if (
                requestedQuantity >= maximum &&
                cartItem.quantity < maximum
            ) {
                pushToast(
                    "warning",
                    "Maximum stock reached",
                    `You now have the maximum available quantity of ${cartItem.product.name} (${maximum}) in your cart.`,
                );
            }
        },
        [
            cartItems,
            pushToast,
            updateCartQuantityRaw,
        ],
    );

    const removeFromCart = useCallback(
        (productId: number, colorHex: string | null = null) => {
            const cartItem =
                cartItems.find(
                    (item) =>
                        item.product.id ===
                        productId && item.colorHex === colorHex,
                );

            removeFromCartRaw(productId, colorHex);

            if (cartItem) {
                pushToast(
                    "info",
                    "Removed from cart",
                    `${cartItem.product.name} was removed from your cart.`,
                );
            }
        },
        [
            cartItems,
            pushToast,
            removeFromCartRaw,
        ],
    );

    const value = useMemo<StorefrontRuntimeValue>(
        () => ({
            merchantName,
            merchantSlug,
            merchantPhone,
            mode,
            locale,
            overlayRoot,
            products: runtimeProducts,
            currency: resolvedCurrency,
            cartItems,
            cartCount,
            cartSubtotal,
            addToCart,
            updateCartQuantity,
            removeFromCart,
            clearCart,
            navigateTo: (path: string) => {
                if (onNavigate) {
                    onNavigate(path);
                    return;
                }

                if (mode !== "editor") {
                    window.location.assign(path);
                }
            },
        }),
        [
            addToCart,
            cartCount,
            cartItems,
            cartSubtotal,
            clearCart,
            merchantName,
            merchantSlug,
            merchantPhone,
            mode,
            locale,
            onNavigate,
            overlayRoot,
            removeFromCart,
            resolvedCurrency,
            runtimeProducts,
            updateCartQuantity,
        ],
    );

    return (
        <StorefrontRuntimeContext.Provider
            value={value}
        >
            {children}

            {notificationsEnabled && (
                <StorefrontToastViewport
                    toasts={toasts}
                    overlayRoot={overlayRoot}
                    onDismiss={dismissToast}
                />
            )}
        </StorefrontRuntimeContext.Provider>
    );
}

export function useStorefrontRuntime(): StorefrontRuntimeValue {
    const value = useContext(
        StorefrontRuntimeContext,
    ) as StorefrontRuntimeValue | null;

    if (!value) {
        throw new Error(
            "Storefront components must be rendered inside StorefrontRuntimeProvider.",
        );
    }

    return value;
}

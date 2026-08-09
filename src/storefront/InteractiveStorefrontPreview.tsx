import {
    CreditCard,
    FileText,
    Home,
    Info,
    Mail,
    Monitor,
    PackageSearch,
    ShoppingBag,
    Smartphone,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import type {
    StorefrontProduct,
} from "../services/storefrontApi";

import StorefrontRenderer
    from "./StorefrontRenderer";

import {
    normalizeThemeSettings,
    themeToCssVariables,
} from "./storefrontTheme";

import type {
    StorefrontPreviewPage,
    StorefrontSiteContent,
} from "./storefrontTypes";

export type StorefrontPreviewViewport =
    | "desktop"
    | "mobile";

interface InteractiveStorefrontPreviewProps {
    site: StorefrontSiteContent;
    merchantName: string;
    merchantSlug: string;
    currency?: string;
    products?: StorefrontProduct[];
    currentPage: StorefrontPreviewPage;
    viewport: StorefrontPreviewViewport;
    onPageChange: (
        page: StorefrontPreviewPage,
    ) => void;
    onViewportChange: (
        viewport: StorefrontPreviewViewport,
    ) => void;
    mode?: "setup" | "editor" | "preview";
    selectedTarget?: string | null;
    onSelectTarget?: (target: string) => void;
    actions?: ReactNode;
}

const pageOptions: Array<{
    value: StorefrontPreviewPage;
    label: string;
    icon: typeof Home;
}> = [
    {
        value: "home",
        label: "Home",
        icon: Home,
    },
    {
        value: "about",
        label: "About",
        icon: Info,
    },
    {
        value: "contact",
        label: "Contact",
        icon: Mail,
    },
    {
        value: "products",
        label: "Products",
        icon: ShoppingBag,
    },
    {
        value: "product",
        label: "Product",
        icon: PackageSearch,
    },
    {
        value: "cart",
        label: "Cart",
        icon: ShoppingBag,
    },
    {
        value: "checkout",
        label: "Checkout",
        icon: CreditCard,
    },
    {
        value: "success",
        label: "Success",
        icon: FileText,
    },
];

function pathToPage(
    path: string,
): StorefrontPreviewPage | null {
    const normalized = path
        .replace(/^https?:\/\/[^/]+/i, "")
        .split("?")[0]
        .replace(/\/$/, "") || "/";

    if (
        normalized === "/" ||
        normalized.endsWith("/home")
    ) {
        return "home";
    }

    if (normalized.endsWith("/about")) {
        return "about";
    }

    if (normalized.endsWith("/contact")) {
        return "contact";
    }

    if (
        normalized.endsWith(
            "/checkout/success",
        )
    ) {
        return "success";
    }

    if (normalized.endsWith("/cart")) {
        return "cart";
    }

    if (normalized.endsWith("/checkout")) {
        return "checkout";
    }

    const productMatch = normalized.match(
        /\/products\/[^/]+$/,
    );

    if (productMatch) {
        return "product";
    }

    if (normalized.endsWith("/products")) {
        return "products";
    }

    return null;
}

export default function InteractiveStorefrontPreview({
    site,
    merchantName,
    merchantSlug,
    currency,
    products,
    currentPage,
    viewport,
    onPageChange,
    onViewportChange,
    mode = "setup",
    selectedTarget,
    onSelectTarget,
    actions,
}: InteractiveStorefrontPreviewProps) {
    const scrollRef =
        useRef<HTMLDivElement | null>(null);

    const [overlayRoot, setOverlayRoot] =
        useState<HTMLDivElement | null>(null);
    const [selectedProductSlug, setSelectedProductSlug] =
        useState<string | null>(
            products?.[0]?.slug ?? null,
        );

    const overlayTheme = useMemo(
        () =>
            normalizeThemeSettings(
                site.themeSettings,
                site.themePreset,
            ),
        [
            site.themePreset,
            site.themeSettings,
        ],
    );

    useEffect(() => {
        if (
            products?.length &&
            !products.some(
                (product) =>
                    product.slug === selectedProductSlug,
            )
        ) {
            setSelectedProductSlug(
                products[0].slug,
            );
        }
    }, [products, selectedProductSlug]);

    useEffect(() => {
        scrollRef.current?.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }, [currentPage]);

    function handleNavigate(path: string) {
        if (
            path.startsWith("mailto:") ||
            path.startsWith("tel:")
        ) {
            return;
        }

        const productMatch = path.match(
            /\/products\/([^/?#]+)/,
        );

        if (productMatch) {
            setSelectedProductSlug(
                decodeURIComponent(
                    productMatch[1],
                ),
            );
        }

        const page = pathToPage(path);

        if (page) {
            onPageChange(page);
        }
    }

    return (
        <section className="store-preview-shell">
            <header className="store-preview-toolbar">
                <div>
                    <strong>
                        Interactive storefront preview
                    </strong>
                    <span>
                        Browse every page and test the customer journey
                    </span>
                </div>

                <nav
                    className="store-preview-pages"
                    aria-label="Preview pages"
                >
                    {pageOptions.map((option) => {
                        const Icon = option.icon;

                        return (
                            <button
                                type="button"
                                key={option.value}
                                className={
                                    option.value ===
                                    currentPage
                                        ? "is-active"
                                        : ""
                                }
                                aria-pressed={
                                    option.value ===
                                    currentPage
                                }
                                onClick={() =>
                                    onPageChange(
                                        option.value,
                                    )
                                }
                                title={option.label}
                            >
                                <Icon size={14} />
                                <span>
                                    {option.label}
                                </span>
                            </button>
                        );
                    })}
                </nav>

                <div className="store-preview-toolbar__actions">
                    {actions}

                    <div className="store-preview-viewport">
                        <button
                            type="button"
                            className={
                                viewport === "desktop"
                                    ? "is-active"
                                    : ""
                            }
                            onClick={() =>
                                onViewportChange(
                                    "desktop",
                                )
                            }
                            aria-label="Desktop preview"
                            aria-pressed={viewport === "desktop"}
                            title="Desktop preview"
                        >
                            <Monitor size={16} />
                        </button>
                        <button
                            type="button"
                            className={
                                viewport === "mobile"
                                    ? "is-active"
                                    : ""
                            }
                            onClick={() =>
                                onViewportChange(
                                    "mobile",
                                )
                            }
                            aria-label="Mobile preview"
                            aria-pressed={viewport === "mobile"}
                            title="Mobile preview"
                        >
                            <Smartphone size={15} />
                        </button>
                    </div>
                </div>
            </header>

            <div className="store-preview-stage">
                <div
                    className={[
                        "store-preview-browser",
                        viewport === "mobile"
                            ? "store-preview-browser--mobile"
                            : "store-preview-browser--desktop",
                    ].join(" ")}
                >
                    <div className="store-preview-browser__chrome">
                        <div>
                            <span />
                            <span />
                            <span />
                        </div>
                        <p>
                            /store/{merchantSlug}
                            {currentPage === "home"
                                ? ""
                                : `/${currentPage}`}
                        </p>
                    </div>

                    <div
                        ref={scrollRef}
                        className="store-preview-browser__content"
                    >
                        <StorefrontRenderer
                            site={site}
                            currentPage={currentPage}
                            merchantName={merchantName}
                            merchantSlug={merchantSlug}
                            mode={mode}
                            currency={currency}
                            products={products}
                            selectedProductSlug={selectedProductSlug}
                            onNavigate={handleNavigate}
                            overlayRoot={overlayRoot}
                            selectedTarget={selectedTarget}
                            onSelectTarget={onSelectTarget}
                        />
                    </div>

                    <div
                        ref={setOverlayRoot}
                        className={[
                            "store-preview-browser__overlay-root",
                            "sf-storefront",
                            `sf-storefront--${overlayTheme.mode}`,
                            `sf-storefront--${mode}`,
                        ].join(" ")}
                        style={themeToCssVariables(
                            overlayTheme,
                        )}
                    />
                </div>
            </div>
        </section>
    );
}

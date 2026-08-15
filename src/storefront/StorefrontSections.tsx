import {
    ArrowRight,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock3,
    CreditCard,
    Headphones,
    Heart,
    Languages,
    Menu,
    Minus,
    PackageCheck,
    Plus,
    Search,
    ShoppingBag,
    Sparkles,
    Star,
    Truck,
    X,
} from "lucide-react";

import {
    useMemo,
    useState,
    type CSSProperties,
    type FormEvent,
} from "react";

import {
    createPortal,
} from "react-dom";

import type {
    StorefrontProduct,
} from "../services/storefrontApi";

import {
    useI18n,
} from "../i18n/I18nProvider";

import {
    useStorefrontRuntime,
} from "./StorefrontRuntime";

import {
    formatStorefrontMoney,
} from "./storefrontMoney";

import {
    colorMaximumQuantity,
    getPrimaryProductImage,
    isProductAvailable,
    productAvailabilityLabel,
    productMaximumQuantity,
    productPriceForColor,
    productStartingPrice,
} from "./storefrontProduct";

import type {
    StorefrontComponentProps,
} from "./storefrontTypes";

type PropsOf<
    Key extends keyof StorefrontComponentProps,
> = StorefrontComponentProps[Key];

function safeNavigate(
    callback: (path: string) => void,
    path: string,
) {
    if (path.trim()) {
        callback(path);
    }
}

function normalizeImageUrl(
    value: unknown,
): string | null {
    if (typeof value !== "string") {
        return null;
    }

    const normalized = value.trim();

    return normalized.length > 0
        ? normalized
        : null;
}

export function AnnouncementBarSection(
    _props: PropsOf<"AnnouncementBar">,
) {
    return null;
}

export function HeaderSection({
    logoText,
    logoUrl,
    showSearch,
    showAccount: _showAccount,
    sticky,
    navStyle,
    navigation,
}: PropsOf<"Header">) {
    const {
        locale,
        toggleLocale,
    } = useI18n();

    const {
        cartCount,
        cartItems,
        cartSubtotal,
        updateCartQuantity,
        removeFromCart,
        navigateTo,
        products,
        merchantName,
        overlayRoot,
    } = useStorefrontRuntime();

    const [mobileOpen, setMobileOpen] =
        useState(false);
    const [searchOpen, setSearchOpen] =
        useState(false);
    const [cartOpen, setCartOpen] =
        useState(false);
    const [query, setQuery] =
        useState("");

    const normalizedLogoUrl =
        normalizeImageUrl(logoUrl);

    const matches = useMemo(
        () => {
            const normalized =
                query.trim().toLowerCase();

            if (!normalized) {
                return products.slice(0, 4);
            }

            return products
                .filter((product) =>
                    [
                        product.name,
                        product.description ?? "",
                    ].some((value) =>
                        value
                            .toLowerCase()
                            .includes(normalized),
                    ),
                )
                .slice(0, 5);
        },
        [products, query],
    );

    const navItems: ReadonlyArray<
        readonly [string, string]
    > =
        navigation && navigation.length > 0
            ? navigation.map((item) =>
                [item.label, item.path] as const,
            )
            : [
                ["Products", "/products"],
                ["About", "/about"],
                ["Contact", "/contact"],
            ] as const;

    function closeAllDrawers() {
        setMobileOpen(false);
        setSearchOpen(false);
        setCartOpen(false);
    }

    const drawerUi = (
        <>
            <div
                className={[
                    "sf-drawer-backdrop",
                    mobileOpen ||
                    searchOpen ||
                    cartOpen
                        ? "is-open"
                        : "",
                ].join(" ")}
                onClick={closeAllDrawers}
            />

            <aside
                className={[
                    "sf-drawer sf-drawer--left",
                    mobileOpen ? "is-open" : "",
                ].join(" ")}
                aria-hidden={!mobileOpen}
            >
                <div className="sf-drawer__header">
                    <span>Menu</span>
                    <button
                        type="button"
                        className="sf-icon-button"
                        onClick={() =>
                            setMobileOpen(false)
                        }
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="sf-mobile-nav">
                    {navItems.map(
                        (
                            [label, path],
                            index,
                        ) => (
                            <button
                                type="button"
                                key={label}
                                onClick={() => {
                                    setMobileOpen(false);
                                    safeNavigate(
                                        navigateTo,
                                        path,
                                    );
                                }}
                            >
                                <span>
                                    0{index + 1}
                                </span>
                                {label}
                                <ArrowRight size={18} />
                            </button>
                        ),
                    )}
                </div>
            </aside>

            <aside
                className={[
                    "sf-drawer sf-drawer--right sf-search-drawer",
                    searchOpen ? "is-open" : "",
                ].join(" ")}
                aria-hidden={!searchOpen}
            >
                <div className="sf-drawer__header">
                    <span>Search the store</span>
                    <button
                        type="button"
                        className="sf-icon-button"
                        onClick={() =>
                            setSearchOpen(false)
                        }
                    >
                        <X size={19} />
                    </button>
                </div>

                <label className="sf-search-field">
                    <Search size={18} />
                    <input
                        value={query}
                        onChange={(event) =>
                            setQuery(
                                event.target.value,
                            )
                        }
                        placeholder="Search products"
                        autoFocus={searchOpen}
                    />
                </label>

                <div className="sf-search-results">
                    <p className="sf-drawer__eyebrow">
                        {query
                            ? `${matches.length} results`
                            : "Popular now"}
                    </p>

                    {matches.map((product) => {
                        const productImage =
                            normalizeImageUrl(
                                getPrimaryProductImage(
                                    product,
                                ),
                            );

                        return (
                            <button
                                type="button"
                                key={product.id}
                                className="sf-search-result"
                                onClick={() => {
                                    setSearchOpen(false);
                                    safeNavigate(
                                        navigateTo,
                                        `/products/${product.slug}`,
                                    );
                                }}
                            >
                                {productImage && (
                                    <img
                                        src={productImage}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                    />
                                )}
                                <span>
                                    <strong>
                                        {product.name}
                                    </strong>
                                    <small>
                                        {formatStorefrontMoney(
                                            productStartingPrice(product),
                                            product.currency,
                                        )}
                                    </small>
                                </span>
                                <ArrowRight size={16} />
                            </button>
                        );
                    })}
                </div>
            </aside>

            <aside
                className={[
                    "sf-drawer sf-drawer--right sf-cart-drawer",
                    cartOpen ? "is-open" : "",
                ].join(" ")}
                aria-hidden={!cartOpen}
            >
                <div className="sf-drawer__header">
                    <span>Your cart</span>
                    <button
                        type="button"
                        className="sf-icon-button"
                        onClick={() =>
                            setCartOpen(false)
                        }
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="sf-cart-drawer__body">
                    {cartItems.length === 0 ? (
                        <div className="sf-cart-drawer__empty">
                            <div className="sf-cart-drawer__icon">
                                <ShoppingBag size={24} />
                            </div>
                            <h3>Your cart is empty</h3>
                            <p>
                                Add products to your cart and
                                they will stay here as you browse.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="sf-cart-drawer__items">
                                {cartItems.map((item) => {
                                    const productImage =
                                        normalizeImageUrl(
                                            item.colorImageUrl ??
                                                getPrimaryProductImage(
                                                    item.product,
                                                ),
                                        );
                                    const quantityForProduct = cartItems
                                        .filter(
                                            (cartItem) =>
                                                cartItem.product.id ===
                                                item.product.id,
                                        )
                                        .reduce(
                                            (total, cartItem) =>
                                                total +
                                                cartItem.quantity,
                                            0,
                                        );
                                    const colorMaximum =
                                        colorMaximumQuantity(
                                            item.product,
                                            item.colorHex,
                                        );

                                    return (
                                        <article
                                            key={`${item.product.id}:${item.colorHex ?? "default"}`}
                                            className="sf-cart-drawer__item"
                                        >
                                            <div className="sf-cart-drawer__thumb">
                                                {productImage ? (
                                                    <img
                                                        src={productImage}
                                                        alt=""
                                                        loading="lazy"
                                                        decoding="async"
                                                    />
                                                ) : (
                                                    <ShoppingBag size={18} />
                                                )}
                                            </div>
                                        <div className="sf-cart-drawer__details">
                                            <strong>
                                                {item.product.name}
                                            </strong>
                                            {item.colorName ? (
                                                <small>
                                                    {locale === "ar"
                                                        ? `اللون: ${item.colorName}`
                                                        : `Color: ${item.colorName}`}
                                                </small>
                                            ) : null}
                                            <span>
                                                {formatStorefrontMoney(
                                                    productPriceForColor(item.product, item.colorHex) *
                                                        item.quantity,
                                                    item.product.currency,
                                                )}
                                            </span>

                                            <div className="sf-cart-drawer__controls">
                                                <div className="sf-quantity-control sf-quantity-control--compact">
                                                    <button
                                                        type="button"
                                                        aria-label={`Decrease ${item.product.name} quantity`}
                                                        onClick={() =>
                                                            updateCartQuantity(
                                                                item.product.id,
                                                                item.quantity -
                                                                    1,
                                                                item.colorHex,
                                                            )
                                                        }
                                                    >
                                                        <Minus
                                                            size={12}
                                                        />
                                                    </button>
                                                    <span>
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        aria-label={`Increase ${item.product.name} quantity`}
                                                        disabled={
                                                            quantityForProduct >=
                                                            productMaximumQuantity(
                                                                item.product,
                                                            ) ||
                                                            item.quantity >= colorMaximum
                                                        }
                                                        onClick={() =>
                                                            updateCartQuantity(
                                                                item.product.id,
                                                                item.quantity +
                                                                    1,
                                                                item.colorHex,
                                                            )
                                                        }
                                                    >
                                                        <Plus
                                                            size={12}
                                                        />
                                                    </button>
                                                </div>

                                                <button
                                                    type="button"
                                                    className="sf-cart-drawer__remove"
                                                    onClick={() =>
                                                        removeFromCart(
                                                            item.product.id,
                                                            item.colorHex,
                                                        )
                                                    }
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                        </article>
                                    );
                                })}
                            </div>

                            <div className="sf-cart-drawer__summary">
                                <span>Subtotal</span>
                                <strong>
                                    {formatStorefrontMoney(
                                        cartSubtotal,
                                        cartItems[0]?.product.currency ?? "EUR",
                                    )}
                                </strong>
                            </div>
                        </>
                    )}

                    <button
                        type="button"
                        className="sf-button sf-button--primary sf-button--wide"
                        disabled={cartItems.length === 0}
                        onClick={() => {
                            setCartOpen(false);
                            safeNavigate(
                                navigateTo,
                                "/cart",
                            );
                        }}
                    >
                        View cart
                        <ArrowRight size={17} />
                    </button>
                </div>
            </aside>
        </>
    );

    return (
        <>
            <header
                className={[
                    "sf-header",
                    sticky
                        ? "sf-header--sticky"
                        : "",
                ].join(" ")}
            >
                <div className="sf-header__inner sf-container">
                    <button
                        type="button"
                        className="sf-header__menu"
                        aria-label="Open navigation"
                        onClick={() =>
                            setMobileOpen(true)
                        }
                    >
                        <Menu size={20} />
                    </button>

                    <button
                        type="button"
                        className="sf-logo"
                        onClick={() =>
                            safeNavigate(
                                navigateTo,
                                "/",
                            )
                        }
                    >
                        <span className="sf-logo__mark">
                            {normalizedLogoUrl ? (
                                <img
                                    src={normalizedLogoUrl}
                                    alt=""
                                    className="sf-logo__image"
                                />
                            ) : (
                                (logoText || merchantName)
                                    .slice(0, 1)
                                    .toUpperCase()
                            )}
                        </span>
                        <span>
                            {logoText || merchantName}
                        </span>
                    </button>

                    <nav
                        className={[
                            "sf-header__nav",
                            navStyle === "pill"
                                ? "sf-header__nav--pill"
                                : "",
                        ].join(" ")}
                    >
                        {navItems.map(
                            ([label, path]) => (
                                <button
                                    type="button"
                                    key={label}
                                    onClick={() =>
                                        safeNavigate(
                                            navigateTo,
                                            path,
                                        )
                                    }
                                >
                                    {label}
                                </button>
                            ),
                        )}
                    </nav>

                    <div className="sf-header__actions">
                        <button
                            type="button"
                            className="sf-language-switcher"
                            onClick={toggleLocale}
                            aria-label={
                                locale === "ar"
                                    ? "التبديل إلى الإنجليزية"
                                    : "Switch to Arabic"
                            }
                            title={
                                locale === "ar"
                                    ? "التبديل إلى الإنجليزية"
                                    : "Switch to Arabic"
                            }
                            data-no-translate
                        >
                            <Languages size={17} />
                            <span>
                                {locale === "ar"
                                    ? "EN"
                                    : "العربية"}
                            </span>
                        </button>

                        {showSearch && (
                            <button
                                type="button"
                                className="sf-icon-button"
                                aria-label="Search products"
                                onClick={() =>
                                    setSearchOpen(true)
                                }
                            >
                                <Search size={19} />
                            </button>
                        )}

                        <button
                            type="button"
                            className="sf-cart-button"
                            aria-label={`Open cart, ${cartCount} ${
                                cartCount === 1
                                    ? "item"
                                    : "items"
                            }`}
                            onClick={() =>
                                setCartOpen(true)
                            }
                        >
                            <ShoppingBag
                                size={18}
                                aria-hidden="true"
                            />
                            <span>Cart</span>
                            <strong aria-hidden="true">
                                {cartCount > 99
                                    ? "99+"
                                    : cartCount}
                            </strong>
                        </button>
                    </div>
                </div>
            </header>

            {overlayRoot
                ? createPortal(
                    drawerUi,
                    overlayRoot,
                )
                : drawerUi}
        </>
    );
}

export function HeroSection({
    eyebrow,
    title,
    description,
    primaryButtonText,
    primaryButtonLink,
    secondaryButtonText,
    secondaryButtonLink,
    imageUrl,
    imageAlt,
    badgeText,
    variant,
}: PropsOf<"Hero">) {
    const {
        navigateTo,
    } = useStorefrontRuntime();

    const normalizedImageUrl =
        normalizeImageUrl(imageUrl);

    return (
        <section
            className={[
                "sf-hero",
                `sf-hero--${variant}`,
            ].join(" ")}
        >
            <div className="sf-hero__ambient sf-hero__ambient--one" />
            <div className="sf-hero__ambient sf-hero__ambient--two" />

            <div className="sf-container sf-hero__inner">
                <div className="sf-hero__content">
                    <p className="sf-eyebrow">
                        <span />
                        {eyebrow}
                    </p>

                    <h1>{title}</h1>
                    <p className="sf-hero__description">
                        {description}
                    </p>

                    <div className="sf-hero__actions">
                        <button
                            type="button"
                            className="sf-button sf-button--primary"
                            onClick={() =>
                                safeNavigate(
                                    navigateTo,
                                    primaryButtonLink,
                                )
                            }
                        >
                            {primaryButtonText}
                            <ArrowRight size={17} />
                        </button>

                        {secondaryButtonText && (
                            <button
                                type="button"
                                className="sf-button sf-button--ghost"
                                onClick={() =>
                                    safeNavigate(
                                        navigateTo,
                                        secondaryButtonLink,
                                    )
                                }
                            >
                                {secondaryButtonText}
                            </button>
                        )}
                    </div>

                    <div className="sf-hero__trust">
                        <span>
                            <Check size={13} />
                            Secure checkout
                        </span>
                        <span>
                            <Check size={13} />
                            Tracked delivery
                        </span>
                        <span>
                            <Check size={13} />
                            Easy returns
                        </span>
                    </div>
                </div>

                <div className="sf-hero__visual">
                    <div className="sf-hero__image-shell">
                        {normalizedImageUrl && (
                            <img
                                src={normalizedImageUrl}
                                alt={imageAlt}
                            />
                        )}
                        <div className="sf-hero__image-shade" />
                    </div>

                    {badgeText && (
                        <div className="sf-hero__badge">
                            <span>
                                <Sparkles size={15} />
                            </span>
                            <div>
                                <small>Featured</small>
                                <strong>{badgeText}</strong>
                            </div>
                        </div>
                    )}

                    <div className="sf-hero__floating-card">
                        <span className="sf-hero__floating-icon">
                            <Star size={16} />
                        </span>
                        <div>
                            <strong>4.9/5</strong>
                            <small>
                                Customer experience
                            </small>
                        </div>
                    </div>
                </div>
            </div>

            <div className="sf-hero__ticker" aria-hidden="true">
                <span>NEW ARRIVALS</span>
                <i />
                <span>CURATED QUALITY</span>
                <i />
                <span>DESIGNED FOR EVERYDAY</span>
                <i />
                <span>NEW ARRIVALS</span>
            </div>
        </section>
    );
}

export function CategoryShowcaseSection({
    title,
    description,
    firstTitle,
    firstImageUrl,
    firstLink,
    secondTitle,
    secondImageUrl,
    secondLink,
    thirdTitle,
    thirdImageUrl,
    thirdLink,
}: PropsOf<"CategoryShowcase">) {
    const {
        navigateTo,
    } = useStorefrontRuntime();

    const categories = [
        {
            title: firstTitle,
            imageUrl: firstImageUrl,
            link: firstLink,
            label: "01",
        },
        {
            title: secondTitle,
            imageUrl: secondImageUrl,
            link: secondLink,
            label: "02",
        },
        {
            title: thirdTitle,
            imageUrl: thirdImageUrl,
            link: thirdLink,
            label: "03",
        },
    ];

    return (
        <section className="sf-section sf-category-section">
            <div className="sf-container">
                <div className="sf-section-heading sf-section-heading--split">
                    <div>
                        <p className="sf-eyebrow">
                            <span />
                            Find your direction
                        </p>
                        <h2>{title}</h2>
                    </div>
                    <p>{description}</p>
                </div>

                <div className="sf-category-grid">
                    {categories.map(
                        (category, index) => {
                            const categoryImage =
                                normalizeImageUrl(
                                    category.imageUrl,
                                );

                            return (
                                <button
                                    type="button"
                                    className={[
                                        "sf-category-card",
                                        index === 0
                                            ? "sf-category-card--wide"
                                            : "",
                                    ].join(" ")}
                                    key={category.label}
                                    onClick={() =>
                                        safeNavigate(
                                            navigateTo,
                                            category.link,
                                        )
                                    }
                                >
                                    {categoryImage && (
                                        <img
                                            src={categoryImage}
                                            alt={category.title}
                                        />
                                    )}
                                    <div className="sf-category-card__overlay" />
                                    <span className="sf-category-card__number">
                                        {category.label}
                                    </span>
                                    <div className="sf-category-card__content">
                                        <small>Explore</small>
                                        <strong>
                                            {category.title}
                                        </strong>
                                        <span>
                                            Shop collection
                                            <ArrowRight size={16} />
                                        </span>
                                    </div>
                                </button>
                            );
                        },
                    )}
                </div>
            </div>
        </section>
    );
}

function ProductCard({
    product,
    showQuickAdd,
    cardStyle,
}: {
    product: StorefrontProduct;
    showQuickAdd: boolean;
    cardStyle:
        | "floating"
        | "minimal"
        | "editorial";
}) {
    const {
        addToCart,
        navigateTo,
    } = useStorefrontRuntime();
    const { locale } = useI18n();

    const [liked, setLiked] =
        useState(false);
    const [added, setAdded] =
        useState(false);

    const available =
        isProductAvailable(product);

    const primaryImage =
        normalizeImageUrl(
            getPrimaryProductImage(product),
        );

    function handleAdd() {
        if (!available) {
            return;
        }

        addToCart(product);
        setAdded(true);

        window.setTimeout(
            () => setAdded(false),
            1300,
        );
    }
    return (
        <article
            className={[
                "sf-product-card",
                `sf-product-card--${cardStyle}`,
            ].join(" ")}
        >
            <div
                className="sf-product-card__media"
                role="button"
                tabIndex={0}
                onClick={() =>
                    safeNavigate(
                        navigateTo,
                        `/products/${product.slug}`,
                    )
                }
                onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                        safeNavigate(
                            navigateTo,
                            `/products/${product.slug}`,
                        );
                    }
                }}
            >
                {primaryImage ? (
                    <img
                        className="sf-product-card__image sf-product-card__image--primary"
                        src={primaryImage}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                    />
                ) : (
                    <div className="sf-product-card__placeholder">
                        <PackageCheck size={28} />
                    </div>
                )}

                {!available && (
                    <span className="sf-product-card__sold-out">
                        Sold out
                    </span>
                )}
<div className="sf-product-card__topline">
                    {product.featured && (
                        <span className="sf-product-badge">
                            Featured
                        </span>
                    )}

                    <button
                        type="button"
                        className={[
                            "sf-product-like",
                            liked ? "is-active" : "",
                        ].join(" ")}
                        aria-label="Save product"
                        onClick={(event) => {
                            event.stopPropagation();
                            setLiked(
                                (current) => !current,
                            );
                        }}
                    >
                        <Heart
                            size={17}
                            fill={
                                liked
                                    ? "currentColor"
                                    : "none"
                            }
                        />
                    </button>
                </div>

                <span className="sf-product-card__view">
                    View product
                    <ArrowRight size={14} />
                </span>
            </div>

            <div className="sf-product-card__body">
                <div className="sf-product-card__meta">
                    <span>
                        {product.featured
                            ? "Featured"
                            : "Product"}
                    </span>
                    <span>
                        {productAvailabilityLabel(
                            product,
                            locale,
                        )}
                    </span>
                </div>

                <button
                    type="button"
                    className="sf-product-card__title"
                    onClick={() =>
                        safeNavigate(
                            navigateTo,
                            `/products/${product.slug}`,
                        )
                    }
                >
                    {product.name}
                </button>

                <div className="sf-product-card__bottom">
                    <div className="sf-product-price">
                        <strong>
                            {formatStorefrontMoney(
                                productStartingPrice(product),
                                product.currency,
                            )}
                        </strong>
                    </div>

                    {showQuickAdd && (
                        <button
                            type="button"
                            className={[
                                "sf-quick-add",
                                added ? "is-added" : "",
                            ].join(" ")}
                            disabled={!available}
                            onClick={handleAdd}
                        >
                            {added ? (
                                <>
                                    <Check size={15} />
                                    Added
                                </>
                            ) : (
                                <>
                                    <ShoppingBag
                                        size={15}
                                    />
                                    Add
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}

export function ProductCollectionSection({
    eyebrow,
    title,
    description,
    source,
    limit,
    columns,
    showFilters,
    showQuickAdd,
    cardStyle,
}: PropsOf<"ProductCollection">) {
    const {
        products,
        navigateTo,
        mode,
    } = useStorefrontRuntime();

    const [filter, setFilter] =
        useState("");

    const sourceProducts = useMemo(() => {
        if (source === "Featured") {
            const featured = products.filter(
                (product) => product.featured,
            );

            return featured.length > 0
                ? featured
                : products;
        }

        if (source === "Newest") {
            return [...products].reverse();
        }

        return products;
    }, [products, source]);

    const categories = useMemo(() => [
        "",
        ...Array.from(new Set(
            sourceProducts
                .map((product) => product.categoryName?.trim() ?? "")
                .filter(Boolean),
        )).sort((first, second) => first.localeCompare(second)),
    ], [sourceProducts]);

    const displayed =
        sourceProducts.filter((product) =>
            filter === "" || product.categoryName === filter,
        ).slice(
            0,
            Math.max(1, limit),
        );

    return (
        <section className="sf-section sf-products-section">
            <div className="sf-container">
                <div className="sf-section-heading sf-section-heading--products">
                    <div>
                        <p className="sf-eyebrow">
                            <span />
                            {eyebrow}
                        </p>
                        <h2>{title}</h2>
                        <p>{description}</p>
                    </div>

                    <button
                        type="button"
                        className="sf-text-link"
                        onClick={() =>
                            safeNavigate(
                                navigateTo,
                                "/products",
                            )
                        }
                    >
                        View all products
                        <ArrowRight size={16} />
                    </button>
                </div>

                {showFilters &&
                    categories.length > 1 && (
                    <div className="sf-filter-row">
                        {categories.map(
                            (category) => (
                                <button
                                    type="button"
                                    key={category}
                                    className={
                                        filter ===
                                        category
                                            ? "is-active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setFilter(
                                            category,
                                        )
                                    }
                                >
                                    {category || "All"}
                                </button>
                            ),
                        )}
                    </div>
                )}

                {displayed.length > 0 ? (
                    <div
                        className="sf-product-grid"
                        style={{
                            "--sf-product-columns":
                                columns,
                        } as CSSProperties}
                    >
                        {displayed.map(
                            (product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    showQuickAdd={
                                        showQuickAdd
                                    }
                                    cardStyle={cardStyle}
                                />
                            ),
                        )}
                    </div>
                ) : (
                    <div className="sf-empty-products">
                        <PackageCheck size={28} />
                        <h3>
                            {mode === "public"
                                ? "Products are coming soon"
                                : "Add active products to see them here"}
                        </h3>
                        <p>
                            The collection is connected to
                            the merchant’s live product
                            catalogue.
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}

export function EditorialBannerSection({
    eyebrow,
    title,
    description,
    buttonText,
    buttonLink,
    imageUrl,
    imageAlt,
    imagePosition,
}: PropsOf<"EditorialBanner">) {
    const {
        navigateTo,
    } = useStorefrontRuntime();

    const normalizedImageUrl =
        normalizeImageUrl(imageUrl);

    return (
        <section className="sf-section sf-editorial-section">
            <div
                className={[
                    "sf-container sf-editorial",
                    imagePosition === "left"
                        ? "sf-editorial--image-left"
                        : "",
                ].join(" ")}
            >
                <div className="sf-editorial__content">
                    <p className="sf-eyebrow">
                        <span />
                        {eyebrow}
                    </p>
                    <h2>{title}</h2>
                    <p>{description}</p>
                    <button
                        type="button"
                        className="sf-button sf-button--primary"
                        onClick={() =>
                            safeNavigate(
                                navigateTo,
                                buttonLink,
                            )
                        }
                    >
                        {buttonText}
                        <ArrowRight size={17} />
                    </button>
                </div>

                <div className="sf-editorial__media">
                    {normalizedImageUrl && (
                        <img
                            src={normalizedImageUrl}
                            alt={imageAlt}
                        />
                    )}
                    <div className="sf-editorial__label">
                        <span>Selected story</span>
                        <strong>Read the journal</strong>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function BrandStorySection({
    eyebrow,
    title,
    description,
    statOneValue,
    statOneLabel,
    statTwoValue,
    statTwoLabel,
    imageUrl,
    imageAlt,
}: PropsOf<"BrandStory">) {
    const normalizedImageUrl =
        normalizeImageUrl(imageUrl);

    return (
        <section className="sf-section sf-story-section">
            <div className="sf-container sf-story">
                <div className="sf-story__media">
                    {normalizedImageUrl && (
                        <img
                            src={normalizedImageUrl}
                            alt={imageAlt}
                        />
                    )}
                    <span className="sf-story__stamp">
                        <Sparkles size={17} />
                        Made with intention
                    </span>
                </div>

                <div className="sf-story__content">
                    <p className="sf-eyebrow">
                        <span />
                        {eyebrow}
                    </p>
                    <h2>{title}</h2>
                    <p>{description}</p>

                    <div className="sf-story__stats">
                        <div>
                            <strong>
                                {statOneValue}
                            </strong>
                            <span>{statOneLabel}</span>
                        </div>
                        <div>
                            <strong>
                                {statTwoValue}
                            </strong>
                            <span>{statTwoLabel}</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function StoreBenefitsSection({
    title,
    secureCheckoutText,
    deliveryText,
    supportText,
    returnsText,
}: PropsOf<"StoreBenefits">) {
    const benefits = [
        {
            icon: CreditCard,
            title: secureCheckoutText,
            description:
                "Encrypted payment and protected customer details.",
        },
        {
            icon: Truck,
            title: deliveryText,
            description:
                "Clear updates from dispatch through arrival.",
        },
        {
            icon: Headphones,
            title: supportText,
            description:
                "Helpful answers from people who know the store.",
        },
        {
            icon: Clock3,
            title: returnsText,
            description:
                "A clear process when something is not quite right.",
        },
    ];

    return (
        <section className="sf-section sf-benefits-section">
            <div className="sf-container">
                <div className="sf-benefits__header">
                    <p className="sf-eyebrow">
                        <span />
                        Why shop here
                    </p>
                    <h2>{title}</h2>
                </div>

                <div className="sf-benefits-grid">
                    {benefits.map(
                        (benefit, index) => {
                            const Icon = benefit.icon;

                            return (
                                <article
                                    key={benefit.title}
                                    className="sf-benefit-card"
                                >
                                    <span className="sf-benefit-card__number">
                                        0{index + 1}
                                    </span>
                                    <div className="sf-benefit-card__icon">
                                        <Icon size={21} />
                                    </div>
                                    <h3>{benefit.title}</h3>
                                    <p>
                                        {benefit.description}
                                    </p>
                                </article>
                            );
                        },
                    )}
                </div>
            </div>
        </section>
    );
}

export function TestimonialsSection({
    eyebrow,
    title,
    quoteOne,
    authorOne,
    quoteTwo,
    authorTwo,
    quoteThree,
    authorThree,
}: PropsOf<"Testimonials">) {
    const testimonials = [
        {
            quote: quoteOne,
            author: authorOne,
        },
        {
            quote: quoteTwo,
            author: authorTwo,
        },
        {
            quote: quoteThree,
            author: authorThree,
        },
    ];

    const [active, setActive] =
        useState(0);

    function previous() {
        setActive(
            (current) =>
                (current - 1 +
                    testimonials.length) %
                testimonials.length,
        );
    }

    function next() {
        setActive(
            (current) =>
                (current + 1) %
                testimonials.length,
        );
    }

    return (
        <section className="sf-section sf-testimonials-section">
            <div className="sf-container sf-testimonials">
                <div className="sf-testimonials__intro">
                    <p className="sf-eyebrow">
                        <span />
                        {eyebrow}
                    </p>
                    <h2>{title}</h2>

                    <div className="sf-testimonials__controls">
                        <button
                            type="button"
                            onClick={previous}
                            aria-label="Previous testimonial"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <button
                            type="button"
                            onClick={next}
                            aria-label="Next testimonial"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                </div>

                <div className="sf-testimonial-card">
                    <div className="sf-testimonial-card__stars">
                        {[1, 2, 3, 4, 5].map(
                            (star) => (
                                <Star
                                    key={star}
                                    size={17}
                                    fill="currentColor"
                                />
                            ),
                        )}
                    </div>
                    <blockquote>
                        “{testimonials[active].quote}”
                    </blockquote>
                    <div className="sf-testimonial-card__author">
                        <span>
                            {testimonials[active].author
                                .slice(0, 1)
                                .toUpperCase()}
                        </span>
                        <div>
                            <strong>
                                {testimonials[active].author}
                            </strong>
                            <small>
                                Shared after purchase
                            </small>
                        </div>
                    </div>

                    <div className="sf-testimonial-card__dots">
                        {testimonials.map(
                            (_, index) => (
                                <button
                                    type="button"
                                    key={index}
                                    className={
                                        active === index
                                            ? "is-active"
                                            : ""
                                    }
                                    aria-label={`Show testimonial ${index + 1}`}
                                    onClick={() =>
                                        setActive(index)
                                    }
                                />
                            ),
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

export function NewsletterSection({
    eyebrow,
    title,
    description,
    buttonText,
    placeholder,
}: PropsOf<"Newsletter">) {
    const [email, setEmail] =
        useState("");
    const [submitted, setSubmitted] =
        useState(false);

    function submit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (!email.trim()) {
            return;
        }

        setSubmitted(true);
    }

    return (
        <section className="sf-section sf-newsletter-section">
            <div className="sf-container">
                <div className="sf-newsletter">
                    <div className="sf-newsletter__orb sf-newsletter__orb--one" />
                    <div className="sf-newsletter__orb sf-newsletter__orb--two" />

                    <div className="sf-newsletter__content">
                        <p className="sf-eyebrow">
                            <span />
                            {eyebrow}
                        </p>
                        <h2>{title}</h2>
                        <p>{description}</p>
                    </div>

                    {submitted ? (
                        <div className="sf-newsletter__success">
                            <span>
                                <Check size={21} />
                            </span>
                            <div>
                                <strong>
                                    You are on the list
                                </strong>
                                <small>
                                    Thank you. Watch your inbox.
                                </small>
                            </div>
                        </div>
                    ) : (
                        <form
                            className="sf-newsletter__form"
                            onSubmit={submit}
                        >
                            <input
                                type="email"
                                value={email}
                                onChange={(event) =>
                                    setEmail(
                                        event.target.value,
                                    )
                                }
                                placeholder={placeholder}
                                aria-label="Email address"
                                required
                            />
                            <button
                                type="submit"
                                className="sf-button sf-button--primary"
                            >
                                {buttonText}
                                <ArrowRight size={17} />
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </section>
    );
}

export function FooterSection({
    description,
    showSocialLinks: _showSocialLinks,
    copyrightText,
    contactEmail,
    phoneNumber,
    address,
    socialLinks: _socialLinks,
}: PropsOf<"Footer">) {
    const {
        merchantName,
        navigateTo,
    } = useStorefrontRuntime();

    const columns = [
        {
            title: "Explore",
            links: [
                ["Products", "/products"],
                ["About", "/about"],
                ["Contact", "/contact"],
            ],
        },
    ] as const;

    return (
        <footer className="sf-footer">
            <div className="sf-container sf-footer__grid">
                <div className="sf-footer__brand">
                    <div className="sf-logo sf-logo--footer">
                        <span className="sf-logo__mark">
                            {merchantName
                                .slice(0, 1)
                                .toUpperCase()}
                        </span>
                        <span>{merchantName}</span>
                    </div>
                    <p>{description}</p>

                    {(contactEmail || phoneNumber || address) && (
                        <div className="sf-footer__contact">
                            {contactEmail && <span>{contactEmail}</span>}
                            {phoneNumber && <span>{phoneNumber}</span>}
                            {address && <span>{address}</span>}
                        </div>
                    )}
                </div>

                {columns.map((column) => (
                    <div
                        key={column.title}
                        className="sf-footer__column"
                    >
                        <h3>{column.title}</h3>
                        {column.links.map(
                            (
                                [label, path]: readonly [string, string],
                            ) => (
                                <button
                                    type="button"
                                    key={label}
                                    onClick={() =>
                                        safeNavigate(
                                            navigateTo,
                                            path,
                                        )
                                    }
                                >
                                    {label}
                                </button>
                            ),
                        )}
                    </div>
                ))}
            </div>

            <div className="sf-container sf-footer__bottom">
                <span>{copyrightText}</span>
                <span>{merchantName}</span>
            </div>
        </footer>
    );
}

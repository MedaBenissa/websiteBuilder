import {
    ArrowLeft,
    ArrowRight,
    Banknote,
    Check,
    CheckCircle2,
    ChevronRight,
    Copy,
    CreditCard,
    Eye,
    EyeOff,
    ImageUp,
    LoaderCircle,
    Landmark,
    MessageCircle,
    LockKeyhole,
    Minus,
    PackageCheck,
    Plus,
    Printer,
    Search,
    ShieldCheck,
    ShoppingBag,
    SlidersHorizontal,
    Sparkles,
    Truck,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
    type FormEvent,
} from "react";

import {
    createPublicStorefrontOrder,
    getLastPublicOrder,
    getPublicOrderAccess,
    requestPublicDigitalDeliveryOtp,
    storeLastPublicOrder,
    submitPublicOrderPaymentProof,
    verifyPublicDigitalDeliveryOtp,
    type PublicOrder,
    type PublicDigitalDelivery,
    type PublicPaymentMethod,
} from "../services/publicOrderApi";

import {
    getPublicPaymentOptions,
    type PublicPaymentOptions,
} from "../services/publicPaymentApi";

import {
    getPublicShippingOptions,
    getPublicShippingQuote,
    shippingAreaValue,
    type PublicShippingOptions,
    type PublicShippingQuote,
} from "../services/publicShippingApi";

import {
    ApiError,
} from "../services/apiClient";

import {
    getPublicEzonePayStatus,
} from "../services/ezonePayApi";

import {
    useStorefrontRuntime,
} from "./StorefrontRuntime";

import {
    formatStorefrontMoney,
} from "./storefrontMoney";

import {
    printOrderReceipt,
} from "../utils/orderReceipt";

import {
    colorMaximumQuantity,
    getPrimaryProductImage,
    getProductGallery,
    isProductAvailable,
    productAvailabilityLabel,
    productMaximumQuantity,
    productPriceForColor,
    productStartingPrice,
} from "./storefrontProduct";

import type {
    StorefrontCatalogSettings,
    StorefrontContactSettings,
    StorefrontProductPageSettings,
} from "./storefrontTypes";

function normalizeWhatsAppPhone(value: string): string | null {
    const westernDigits = value
        .replace(/[٠-٩]/g, (digit) =>
            String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)),
        )
        .replace(/[۰-۹]/g, (digit) =>
            String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)),
        );

    let digits = westernDigits.replace(/\D/g, "");

    if (digits.startsWith("00")) {
        digits = digits.slice(2);
    }

    if (digits.startsWith("0")) {
        digits = `218${digits.slice(1)}`;
    } else if (/^9\d{8}$/.test(digits)) {
        // Libyan mobile numbers are often saved without the local leading 0
        // or the international +218 prefix, for example 912345678.
        digits = `218${digits}`;
    }

    if (!/^2189\d{8}$/.test(digits) && !/^\d{8,15}$/.test(digits)) {
        return null;
    }

    return digits;
}


function isBankTransferPaymentMethod(value: unknown): boolean {
    if (typeof value !== "string") {
        return false;
    }

    return value
        .trim()
        .replace(/[\s_-]+/g, "")
        .toLowerCase() === "banktransfer";
}

function paymentProofFileError(file: File | null): string | null {
    if (!file) return null;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
        return "Only JPG and PNG payment proof images are supported";
    }
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
        return "Payment proof image cannot exceed 5 MB";
    }
    return null;
}

function isEzonePayPaymentMethod(value: unknown): boolean {
    if (typeof value !== "string") {
        return false;
    }

    return value
        .trim()
        .replace(/[\s_-]+/g, "")
        .toLowerCase() === "ezonepay";
}

function arabicMoney(amount: number, currency: string): string {
    const normalized = currency.trim().toUpperCase() || "LYD";

    if (normalized === "LYD") {
        return `${amount.toFixed(2)} د.ل`;
    }

    return `${amount.toFixed(2)} ${normalized}`;
}

function absoluteReceiptUrl(value: string | null): string | null {
    if (!value || typeof window === "undefined") {
        return null;
    }

    try {
        return new URL(value, window.location.origin).toString();
    } catch {
        return null;
    }
}

function arabicWhatsAppOrderMessage(order: PublicOrder): string {
    const receiptUrl = absoluteReceiptUrl(order.receiptUrl);
    const orderNumber = String(order.id).padStart(6, "0");
    const bankTransfer =
        isBankTransferPaymentMethod(order.paymentMethod) ||
        order.paymentStatus === "AwaitingReview";
    const ezonePay = isEzonePayPaymentMethod(order.paymentMethod);
    const paymentMethod = bankTransfer
        ? "تحويل مصرفي"
        : ezonePay
          ? "الدفع بالبطاقة"
          : "الدفع نقدًا عند الاستلام";

    const lines = [
        "السلام عليكم،",
        "",
        "تم إنشاء طلب جديد من متجركم.",
        "",
        `رقم الطلب: #${orderNumber}`,
        `اسم العميل: ${order.customerName}`,
        `رقم الهاتف: ${order.customerPhone ?? "غير متوفر"}`,
        `طريقة الدفع: ${paymentMethod}`,
        "",
        `قيمة المنتجات: ${arabicMoney(order.subtotal, order.currency)}`,
        `رسوم التوصيل نقدًا عند الاستلام: ${arabicMoney(order.cashDueOnDelivery, order.currency)}`,
        `الإجمالي: ${arabicMoney(order.totalAmount, order.currency)}`,
        "",
        bankTransfer
            ? "سيتم تحويل قيمة المنتجات فقط، وتُدفع رسوم التوصيل نقدًا عند الاستلام."
            : ezonePay
              ? "تم دفع قيمة المنتجات بالبطاقة، وتُدفع رسوم التوصيل نقدًا عند الاستلام."
              : "سيتم دفع قيمة المنتجات ورسوم التوصيل نقدًا عند الاستلام.",
    ];

    if (receiptUrl) {
        lines.push("", "رابط إيصال الطلب:", receiptUrl);
    }

    return lines.join("\n");
}

interface DarbAssabilPublicErrorBody {
    code?: string;
    message?: string;
}

function publicShippingQuoteError(
    exception: unknown,
    text: (
        english: string,
        arabic: string,
    ) => string,
): string {
    if (!(exception instanceof ApiError)) {
        return text(
            "Delivery price could not be calculated. Try again.",
            "تعذر احتساب سعر التوصيل. حاول مرة أخرى.",
        );
    }

    const body =
        exception.responseBody as
            | DarbAssabilPublicErrorBody
            | undefined;
    const code = body?.code ?? "";

    if (
        code === "DARB_ASSABIL_PICKUP_DETAILS_REQUIRED" ||
        code === "DARB_ASSABIL_SHIPPING_NOT_CONFIGURED" ||
        code === "DARB_ASSABIL_CHECKOUT_UNAVAILABLE"
    ) {
        return text(
            "Delivery is not fully configured for this store.",
            "خدمة التوصيل غير مكتملة الإعداد لهذا المتجر.",
        );
    }

    if (
        code === "DARB_ASSABIL_CREDENTIALS_REJECTED" ||
        code === "DARB_ASSABIL_UNAVAILABLE" ||
        code === "DARB_ASSABIL_RATE_LIMITED"
    ) {
        return text(
            "The delivery provider is temporarily unavailable.",
            "شركة التوصيل غير متاحة مؤقتًا.",
        );
    }

    if (
        code === "DARB_ASSABIL_REQUEST_FAILED" &&
        body?.message
    ) {
        return body.message;
    }

    return text(
        "Delivery price could not be calculated. Try again.",
        "تعذر احتساب سعر التوصيل. حاول مرة أخرى.",
    );
}

export function ProductsPageView({
    settings,
}: {
    settings: StorefrontCatalogSettings;
}) {
    const {
        products,
        currency,
        addToCart,
        navigateTo,
        locale,
    } = useStorefrontRuntime();

    const text = (english: string, arabic: string) =>
        locale === "ar" ? arabic : english;

    const [query, setQuery] = useState("");
    const [category, setCategory] =
        useState("");
    const [sort, setSort] =
        useState(settings.defaultSort);
    const [filtersOpen, setFiltersOpen] =
        useState(false);
    const [inStockOnly, setInStockOnly] =
        useState(false);

    const categories = useMemo(() => [
        "",
        ...Array.from(new Set(
            products
                .map((product) => product.categoryName?.trim() ?? "")
                .filter(Boolean),
        )).sort((first, second) => first.localeCompare(second)),
    ], [products]);

    const filteredProducts = useMemo(() => {
        const normalized =
            query.trim().toLowerCase();

        const result = products.filter(
            (product) => {
                const matchesQuery =
                    !normalized ||
                    product.name
                        .toLowerCase()
                        .includes(normalized) ||
                    (product.description ?? "")
                        .toLowerCase()
                        .includes(normalized);

                const matchesCategory =
                    category === "" || product.categoryName === category;

                const matchesAvailability =
                    !inStockOnly ||
                    isProductAvailable(product);

                return (
                    matchesQuery &&
                    matchesCategory &&
                    matchesAvailability
                );
            },
        );

        return [...result].sort((a, b) => {
            if (sort === "price-asc") {
                return a.price - b.price;
            }

            if (sort === "price-desc") {
                return b.price - a.price;
            }

            if (sort === "name") {
                return a.name.localeCompare(b.name);
            }

            return b.id - a.id;
        });
    }, [
        category,
        inStockOnly,
        products,
        query,
        sort,
    ]);

    const activeFilterCount =
        Number(category !== "") + Number(inStockOnly);

    const clearFilters = () => {
        setCategory("");
        setInStockOnly(false);
    };

    useEffect(() => {
        if (!filtersOpen) {
            return;
        }

        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setFiltersOpen(false);
            }
        };

        window.addEventListener("keydown", closeOnEscape);

        return () =>
            window.removeEventListener("keydown", closeOnEscape);
    }, [filtersOpen]);

    return (
        <main className="sf-system-page">
            <section className="sf-catalog-hero sf-container">
                <div>
                    <p className="sf-eyebrow">
                        <span />
                        The collection
                    </p>
                    <h1>{settings.heading}</h1>
                    <p>{settings.description}</p>
                </div>

                <div className="sf-catalog-search">
                    <Search size={18} />
                    <input
                        value={query}
                        onChange={(event) =>
                            setQuery(
                                event.target.value,
                            )
                        }
                        placeholder="Search products"
                        aria-label="Search products"
                    />
                </div>
            </section>

            <section className="sf-container sf-catalog-layout">
                <button
                    type="button"
                    className={[
                        "sf-catalog-filter-backdrop",
                        filtersOpen
                            ? "sf-catalog-filter-backdrop--open"
                            : "",
                    ].join(" ")}
                    aria-label={text("Close filters", "إغلاق عوامل التصفية")}
                    onClick={() => setFiltersOpen(false)}
                />

                <aside
                    className={[
                        "sf-catalog-filters",
                        filtersOpen
                            ? "sf-catalog-filters--open"
                            : "",
                    ].join(" ")}
                    aria-label={text("Product filters", "عوامل تصفية المنتجات")}
                >
                    <div className="sf-catalog-filters__title">
                        <div>
                            <strong>{text("Filters", "التصفية")}</strong>
                            <small>
                                {activeFilterCount > 0
                                    ? text(
                                          `${activeFilterCount} active`,
                                          `${activeFilterCount} مفعّلة`,
                                      )
                                    : text(
                                          "Narrow your results",
                                          "حدّد نتائجك",
                                      )}
                            </small>
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                setFiltersOpen(false)
                            }
                        >
                            {text("Close", "إغلاق")}
                        </button>
                    </div>

                    {settings.showCategoryFilters &&
                        categories.length > 1 && (
                        <div className="sf-filter-group">
                            <h3>{text("Category", "الفئة")}</h3>
                            {categories.map((item) => (
                                <button
                                    type="button"
                                    key={item}
                                    className={
                                        item === category
                                            ? "is-active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setCategory(item)
                                    }
                                >
                                <span>{item || text("All", "الكل")}</span>
                                    {item === category && (
                                        <Check size={14} />
                                    )}
                                </button>
                            ))}
                        </div>
                    )}

                    {settings.showAvailabilityFilter && (
                        <div className="sf-filter-group">
                            <h3>{text("Availability", "التوفر")}</h3>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={inStockOnly}
                                    onChange={(event) =>
                                        setInStockOnly(
                                            event.target.checked,
                                        )
                                    }
                                />
                                {text("In stock only", "المتوفر فقط")}
                            </label>
                        </div>
                    )}

                    {settings.showPriceFilter && (
                        <div className="sf-filter-group">
                            <h3>{text("Price", "السعر")}</h3>
                            <div className="sf-price-preview">
                                <span>
                                    {formatStorefrontMoney(
                                        0,
                                        currency,
                                    )}
                                </span>
                                <span>
                                    {formatStorefrontMoney(
                                        500,
                                        currency,
                                    )}+
                                </span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="500"
                                defaultValue="500"
                                aria-label="Maximum price"
                            />
                        </div>
                    )}

                    <div className="sf-catalog-filter-actions">
                        <button
                            type="button"
                            className="sf-catalog-filter-actions__clear"
                            disabled={activeFilterCount === 0}
                            onClick={clearFilters}
                        >
                            {text("Clear filters", "مسح التصفية")}
                        </button>
                        <button
                            type="button"
                            className="sf-catalog-filter-actions__apply"
                            onClick={() => setFiltersOpen(false)}
                        >
                            {text(
                                `Show ${filteredProducts.length} products`,
                                `عرض ${filteredProducts.length} منتجات`,
                            )}
                        </button>
                    </div>
                </aside>

                <div className="sf-catalog-results">
                    <div className="sf-catalog-toolbar">
                        <div>
                            <strong>
                                {filteredProducts.length}
                            </strong>{" "}
                            {text("products", "منتجات")}
                        </div>

                        <div className="sf-catalog-toolbar__actions">
                            <button
                                type="button"
                                className="sf-filter-toggle"
                                onClick={() =>
                                    setFiltersOpen(true)
                                }
                                aria-expanded={filtersOpen}
                            >
                                <SlidersHorizontal
                                    size={16}
                                />
                                {text("Filters", "التصفية")}
                                {activeFilterCount > 0 && (
                                    <span className="sf-filter-toggle__count">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </button>

                            <select
                                value={sort}
                                onChange={(event) =>
                                    setSort(
                                        event.target
                                            .value as typeof sort,
                                    )
                                }
                                aria-label="Sort products"
                            >
                                <option value="newest">
                                    {text("Newest", "الأحدث")}
                                </option>
                                <option value="price-asc">
                                    {text("Price: low to high", "السعر: من الأقل للأعلى")}
                                </option>
                                <option value="price-desc">
                                    {text("Price: high to low", "السعر: من الأعلى للأقل")}
                                </option>
                                <option value="name">
                                    {text("Name", "الاسم")}
                                </option>
                            </select>
                        </div>
                    </div>

                    <div
                        className="sf-catalog-grid"
                        style={{
                            "--sf-catalog-columns":
                                settings.columns,
                        } as CSSProperties}
                    >
                        {filteredProducts.map(
                            (product) => {
                                const productImage =
                                    getPrimaryProductImage(
                                        product,
                                    )?.trim() || null;

                                return (
                                <article
                                    key={product.id}
                                    className={[
                                        "sf-catalog-card",
                                        isProductAvailable(product)
                                            ? ""
                                            : "is-sold-out",
                                    ].join(" ")}
                                >
                                    <button
                                        type="button"
                                        className="sf-catalog-card__image"
                                        onClick={() =>
                                            navigateTo(
                                                `/products/${product.slug}`,
                                            )
                                        }
                                    >
                                        {productImage ? (
                                            <img
                                                src={productImage}
                                                alt={
                                                    product.name
                                                }
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        ) : (
                                            <span>
                                                Product image
                                            </span>
                                        )}
                                        {product.featured && (
                                            <span className="sf-catalog-card__badge">
                                                Featured
                                            </span>
                                        )}
                                        {!isProductAvailable(product) && (
                                            <span className="sf-catalog-card__availability">
                                                Out of stock
                                            </span>
                                        )}
                                    </button>

                                    <div className="sf-catalog-card__body">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                navigateTo(
                                                    `/products/${product.slug}`,
                                                )
                                            }
                                        >
                                            <span>
                                                {product.productType === "Digital"
                                                    ? "Digital product"
                                                    : product.featured
                                                      ? "Featured"
                                                      : "Product"}
                                            </span>
                                            <strong>
                                                {product.name}
                                            </strong>
                                        </button>

                                        <div>
                                            <span>
                                                {formatStorefrontMoney(
                                                    productStartingPrice(product),
                                                    product.currency ||
                                                        currency,
                                                )}
                                            </span>

                                            {settings.showQuickAdd && (
                                                <button
                                                    type="button"
                                                    disabled={
                                                        !isProductAvailable(
                                                            product,
                                                        )
                                                    }
                                                    onClick={() =>
                                                        addToCart(
                                                            product,
                                                        )
                                                    }
                                                >
                                                    <Plus size={15} />
                                                    {isProductAvailable(product)
                                                        ? "Add"
                                                        : "Sold out"}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </article>
                                );
                            },
                        )}
                    </div>

                    {filteredProducts.length === 0 && (
                        <div className="sf-empty-state">
                            <Search size={26} />
                            <h2>No matching products</h2>
                            <p>
                                Try a different search or
                                availability filter.
                            </p>
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}

export function ProductDetailsPageView({
    settings,
    productSlug,
}: {
    settings: StorefrontProductPageSettings;
    productSlug?: string | null;
}) {
    const {
        products,
        addToCart,
        navigateTo,
        locale,
    } = useStorefrontRuntime();

    const text = (english: string, arabic: string) =>
        locale === "ar" ? arabic : english;

    const product = productSlug
        ? products.find(
              (candidate) =>
                  candidate.slug === productSlug,
          )
        : products[0];
    const primaryImage =
        product
            ? getPrimaryProductImage(
                  product,
              )?.trim() || null
            : null;
    const firstColorImage =
        product?.colors.find(
            (color) => color.stockQuantity > 0,
        )?.imageUrls[0] ?? product?.colors[0]?.imageUrls[0] ?? null;
    const initialColorHex =
        product?.colors.find(
            (color) => color.stockQuantity > 0,
        )?.hex ?? product?.colors[0]?.hex ?? null;

    const [quantity, setQuantity] =
        useState(1);

    const [activeImage, setActiveImage] =
        useState(primaryImage);
    const [selectedColorHex, setSelectedColorHex] = useState<string | null>(null);

    useEffect(() => {
        setActiveImage(firstColorImage ?? primaryImage);
        setQuantity(1);
        setSelectedColorHex(initialColorHex);
    }, [firstColorImage, initialColorHex, product?.id, primaryImage]);

    if (!product) {
        return (
            <div className="sf-empty-state sf-container">
                <ShoppingBag size={28} />
                <h1>Product unavailable</h1>
                <button
                    type="button"
                    className="sf-button sf-button--primary"
                    onClick={() =>
                        navigateTo("/products")
                    }
                >
                    Browse products
                </button>
            </div>
        );
    }

    const selectedColor = product.colors.find(
        (color) => color.hex === selectedColorHex,
    ) ?? null;
    const maximumQuantity =
        colorMaximumQuantity(product, selectedColorHex);
    const available =
        isProductAvailable(product) && maximumQuantity > 0;

    const images = selectedColor?.imageUrls.length
        ? selectedColor.imageUrls
        : getProductGallery(product);
    const relatedProducts = [...products]
        .filter((candidate) => candidate.id !== product.id)
        .sort(
            (left, right) =>
                Number(isProductAvailable(right)) -
                Number(isProductAvailable(left)),
        )
        .slice(0, 4);

    return (
        <main className="sf-system-page">
            <section className="sf-container sf-product-detail">
                {settings.showBreadcrumbs && (
                    <div className="sf-breadcrumbs">
                        <button
                            type="button"
                            onClick={() =>
                                navigateTo("/products")
                            }
                        >
                            Products
                        </button>
                        <ChevronRight size={13} />
                        <span>{product.name}</span>
                    </div>
                )}

                <div className="sf-product-detail__grid">
                    <div
                        className={[
                            "sf-product-gallery",
                            settings.galleryLayout ===
                            "stacked"
                                ? "sf-product-gallery--stacked"
                                : "",
                        ].join(" ")}
                    >
                        <div className="sf-product-gallery__main">
                            {activeImage ? (
                                <img
                                    src={activeImage}
                                    alt={product.name}
                                    loading="eager"
                                    decoding="async"
                                />
                            ) : (
                                <span>Product image</span>
                            )}
                        </div>

                        <div className="sf-product-gallery__thumbs">
                            {images.map((image) => (
                                <button
                                    type="button"
                                    key={image}
                                    className={
                                        image === activeImage
                                            ? "is-active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setActiveImage(image)
                                    }
                                >
                                    <img
                                        src={image}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="sf-product-info">
                        <p className="sf-eyebrow">
                            <span />
                            {product.productType === "Digital"
                                ? text("Digital product", "منتج رقمي")
                                : product.featured
                                  ? text("Featured product", "منتج مميز")
                                  : text("Product", "منتج")}
                        </p>
                        <h1>{product.name}</h1>
                        <div className="sf-product-info__price">
                            {formatStorefrontMoney(
                                productPriceForColor(product, selectedColorHex),
                                product.currency,
                            )}
                        </div>

                        <p className="sf-product-info__description">
                            {product.description ??
                                "A carefully selected product made for everyday use."}
                        </p>

                        {product.colors.length > 0 && (
                            <fieldset className="mt-5">
                                <legend className="text-sm font-semibold text-current">{text("Color", "اللون")}</legend>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {product.colors.map((color) => (
                                        <button key={color.hex} type="button" onClick={() => {
                                            setSelectedColorHex(color.hex);
                                            setQuantity(1);
                                            if (color.imageUrls[0]) setActiveImage(color.imageUrls[0]);
                                        }} aria-pressed={selectedColorHex === color.hex} aria-disabled={color.stockQuantity <= 0} title={color.name}
                                            className={["flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition", selectedColorHex === color.hex ? "border-[#D98A16] bg-[#D98A16]/15" : color.stockQuantity <= 0 ? "border-slate-700 bg-slate-900/30 text-slate-400" : "border-slate-600 hover:border-slate-400"].join(" ")}>
                                            {color.imageUrls[0] ? (
                                                <img
                                                    src={color.imageUrls[0]}
                                                    alt=""
                                                    className="h-5 w-5 rounded-full object-cover"
                                                    loading="lazy"
                                                />
                                            ) : null}
                                            {color.name} {color.stockQuantity <= 0 ? `(${text("Out of stock", "غير متوفر")})` : null}
                                        </button>
                                    ))}
                                </div>
                            </fieldset>
                        )}

                        {settings.showStockStatus && (
                            <div className="sf-stock-status">
                                <span />
                                {product.colors.length > 0 && selectedColor
                                    ? selectedColor.stockQuantity <= 0
                                        ? text("Out of stock", "غير متوفر")
                                        : selectedColor.stockQuantity <= 5
                                          ? text(`Only ${selectedColor.stockQuantity} left`, `متبقي ${selectedColor.stockQuantity} فقط`)
                                          : text("In stock", "متوفر")
                                    : productAvailabilityLabel(product, locale)}
                            </div>
                        )}

                        <div className="sf-product-purchase">
                            <div className="sf-quantity">
                                <button
                                    type="button"
                                    aria-label="Decrease quantity"
                                    onClick={() =>
                                        setQuantity((current) =>
                                            Math.max(
                                                1,
                                                current - 1,
                                            ),
                                        )
                                    }
                                >
                                    <Minus size={16} />
                                </button>
                                <span>{quantity}</span>
                                <button
                                    type="button"
                                    aria-label="Increase quantity"
                                    disabled={
                                        !available ||
                                        quantity >=
                                            maximumQuantity
                                    }
                                    onClick={() =>
                                        setQuantity(
                                            (current) =>
                                                Math.min(
                                                    maximumQuantity,
                                                    current + 1,
                                                ),
                                        )
                                    }
                                >
                                    <Plus size={16} />
                                </button>
                            </div>

                            <button
                                type="button"
                                className="sf-button sf-button--primary sf-product-add"
                                disabled={!available}
                                onClick={() =>
                                    addToCart(
                                        product,
                                        quantity,
                                        selectedColorHex,
                                    )
                                }
                            >
                                <ShoppingBag size={18} />
                                {available
                                    ? "Add to cart"
                                    : "Out of stock"}
                            </button>
                        </div>

                        {settings.showBenefits && (
                            <div className="sf-product-promises">
                                {product.productType === "Digital" ? (
                                    <>
                                        <div>
                                            <LockKeyhole size={18} />
                                            {text("Delivered after payment", "يتم التسليم بعد الدفع")}
                                        </div>
                                        <div>
                                            <ShieldCheck size={18} />
                                            {text("Secure checkout", "دفع آمن")}
                                        </div>
                                        <div>
                                            <PackageCheck size={18} />
                                            {text("Code-based delivery", "التسليم عبر كود")}
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div>
                                            <Truck size={18} />
                                            Tracked delivery
                                        </div>
                                        <div>
                                            <ShieldCheck size={18} />
                                            {text("Secure checkout", "دفع آمن")}
                                        </div>
                                        <div>
                                            <PackageCheck size={18} />
                                            Easy returns
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {settings.showRelatedProducts && (
                <section className="sf-container sf-related-preview">
                    <div className="sf-related-preview__heading">
                        <div>
                            <p className="sf-eyebrow">
                                <span />
                                {text("You may also like", "قد يعجبك أيضًا")}
                            </p>
                            <h2>{text("Complete the collection", "أكمل مجموعتك")}</h2>
                        </div>
                        <button
                            type="button"
                            className="sf-text-link"
                            onClick={() =>
                                navigateTo("/products")
                            }
                        >
                            {text("View all products", "عرض كل المنتجات")}
                            <ArrowRight size={15} />
                        </button>
                    </div>

                    {relatedProducts.length > 0 && (
                        <div
                            className="sf-catalog-grid sf-related-preview__grid"
                            style={{ "--sf-catalog-columns": 4 } as CSSProperties}
                        >
                            {relatedProducts.map((relatedProduct) => {
                                const relatedImage = getPrimaryProductImage(relatedProduct)?.trim() || null;
                                const relatedAvailable = isProductAvailable(relatedProduct);

                                return (
                                    <article
                                        key={relatedProduct.id}
                                        className={["sf-catalog-card", relatedAvailable ? "" : "is-sold-out"].join(" ")}
                                    >
                                        <button
                                            type="button"
                                            className="sf-catalog-card__image"
                                            onClick={() => navigateTo(`/products/${relatedProduct.slug}`)}
                                        >
                                            {relatedImage ? (
                                                <img src={relatedImage} alt={relatedProduct.name} loading="lazy" decoding="async" />
                                            ) : (
                                                <span>{text("Product image", "صورة المنتج")}</span>
                                            )}
                                            {!relatedAvailable && (
                                                <span className="sf-catalog-card__availability">
                                                    {text("Out of stock", "غير متوفر")}
                                                </span>
                                            )}
                                        </button>
                                        <div className="sf-catalog-card__body">
                                            <button type="button" onClick={() => navigateTo(`/products/${relatedProduct.slug}`)}>
                                                <span>{relatedProduct.productType === "Digital" ? text("Digital product", "منتج رقمي") : text("Product", "منتج")}</span>
                                                <strong>{relatedProduct.name}</strong>
                                            </button>
                                            <div>
                                                <span>{formatStorefrontMoney(productStartingPrice(relatedProduct), relatedProduct.currency || product.currency)}</span>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            )}
        </main>
    );
}

export function CartPageView() {
    const {
        cartItems,
        cartSubtotal,
        currency,
        locale,
        mode,
        updateCartQuantity,
        removeFromCart,
        navigateTo,
    } = useStorefrontRuntime();

    const text = (english: string, arabic: string) =>
        locale === "ar" ? arabic : english;

    return (
        <main className="sf-system-page sf-cart-page">
            <section className="sf-container sf-cart-page__header">
                <div>
                    <p className="sf-eyebrow">
                        <span />
                        Your selection
                    </p>
                    <h1>Your cart</h1>
                    <p>
                        Review quantities before continuing to
                        secure checkout.
                    </p>
                </div>

                <button
                    type="button"
                    className="sf-text-link"
                    onClick={() => navigateTo("/products")}
                >
                    Continue shopping
                    <ArrowRight size={16} />
                </button>
            </section>

            {cartItems.length === 0 ? (
                <section className="sf-container sf-cart-page__empty">
                    <ShoppingBag size={32} />
                    <h2>Your cart is empty</h2>
                    <p>
                        Browse the collection and add something
                        you love.
                    </p>
                    <button
                        type="button"
                        className="sf-button sf-button--primary"
                        onClick={() => navigateTo("/products")}
                    >
                        Explore products
                        <ArrowRight size={17} />
                    </button>
                </section>
            ) : (
                <section className="sf-container sf-cart-page__layout">
                    <div className="sf-cart-page__items">
                        {cartItems.map((item) => {
                            const maximum =
                                productMaximumQuantity(
                                    item.product,
                                );
                            const colorMaximum =
                                colorMaximumQuantity(
                                    item.product,
                                    item.colorHex,
                                );
                            const quantityForProduct = cartItems
                                .filter(
                                    (cartItem) =>
                                        cartItem.product.id ===
                                        item.product.id,
                                )
                                .reduce(
                                    (total, cartItem) =>
                                        total + cartItem.quantity,
                                    0,
                                );
                            const productImage =
                                (item.colorImageUrl ??
                                    getPrimaryProductImage(
                                        item.product,
                                    ))?.trim() || null;

                            return (
                                <article
                                    key={`${item.product.id}:${item.colorHex ?? "default"}`}
                                    className="sf-cart-line"
                                >
                                    <button
                                        type="button"
                                        className="sf-cart-line__image"
                                        onClick={() =>
                                            navigateTo(
                                                `/products/${item.product.slug}`,
                                            )
                                        }
                                    >
                                        {productImage ? (
                                            <img
                                                src={productImage}
                                                alt={
                                                    item.product.name
                                                }
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        ) : (
                                            <ShoppingBag
                                                size={24}
                                            />
                                        )}
                                    </button>

                                    <div className="sf-cart-line__content">
                                        <span>
                                            {item.product.productType === "Digital"
                                                ? text("Digital product", "منتج رقمي")
                                                : item.product.featured
                                                  ? "Featured"
                                                  : "Product"}
                                        </span>
                                        <strong>
                                            {item.product.name}
                                        </strong>
                                        {item.colorName ? (
                                            <small>
                                                {text(
                                                    `Color: ${item.colorName}`,
                                                    `اللون: ${item.colorName}`,
                                                )}
                                            </small>
                                        ) : null}
                                        <small>
                                            {formatStorefrontMoney(
                                                productPriceForColor(item.product, item.colorHex),
                                                item.product.currency ||
                                                    currency,
                                            )}
                                        </small>

                                        <div className="sf-cart-line__actions">
                                            <div className="sf-quantity-control">
                                                <button
                                                    type="button"
                                                    aria-label="Decrease quantity"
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
                                                        size={14}
                                                    />
                                                </button>
                                                <span>
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    aria-label="Increase quantity"
                                                    disabled={
                                                        quantityForProduct >= maximum ||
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
                                                        size={14}
                                                    />
                                                </button>
                                            </div>

                                            <button
                                                type="button"
                                                className="sf-cart-line__remove"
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

                                    <div className="sf-cart-line__footer">
                                        <span>
                                            {text("Line total", "إجمالي المنتج")}
                                        </span>
                                        <strong>
                                            {formatStorefrontMoney(
                                                productPriceForColor(item.product, item.colorHex) *
                                                    item.quantity,
                                                item.product.currency ||
                                                    currency,
                                            )}
                                        </strong>
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    <aside className="sf-cart-summary">
                        <p className="sf-eyebrow">
                            <span />
                            Order summary
                        </p>
                        <div>
                            <span>Subtotal</span>
                            <strong>
                                {formatStorefrontMoney(
                                    cartSubtotal,
                                    currency,
                                )}
                            </strong>
                        </div>
                        <div>
                            <span>Delivery</span>
                            <span>
                                Calculated at checkout
                            </span>
                        </div>
                        <div className="sf-cart-summary__total">
                            <span>Estimated total</span>
                            <strong>
                                {formatStorefrontMoney(
                                    cartSubtotal,
                                    currency,
                                )}
                            </strong>
                        </div>
                        <button
                            type="button"
                            className="sf-button sf-button--primary sf-button--wide"
                            onClick={() =>
                                navigateTo("/checkout")
                            }
                        >
                            Continue to checkout
                            <ArrowRight size={17} />
                        </button>
                        <p>
                            {mode === "public"
                                ? "Prices, stock and delivery are verified by the backend during checkout."
                                : "Preview cart. No order or payment is created in the editor."}
                        </p>
                    </aside>
                </section>
            )}
        </main>
    );
}

export function ContactDetailsView({
    settings,
}: {
    settings: StorefrontContactSettings;
}) {
    const [submitted, setSubmitted] =
        useState(false);

    return (
        <section className="sf-section sf-contact-section">
            <div className="sf-container sf-contact-grid">
                <div className="sf-contact-card">
                    <p className="sf-eyebrow">
                        <span />
                        Contact details
                    </p>
                    <h2>We would be happy to help.</h2>
                    <p>
                        Reach out using the details below or
                        send a message through the form.
                    </p>

                    <dl>
                        <div>
                            <dt>Email</dt>
                            <dd>{settings.email}</dd>
                        </div>
                        <div>
                            <dt>Phone</dt>
                            <dd>
                                {settings.phone ||
                                    "Add your phone number"}
                            </dd>
                        </div>
                        <div>
                            <dt>Address</dt>
                            <dd>
                                {settings.address ||
                                    "Add your business address"}
                            </dd>
                        </div>
                        <div>
                            <dt>Hours</dt>
                            <dd>
                                {settings.openingHours}
                            </dd>
                        </div>
                    </dl>
                </div>

                {settings.showContactForm && (
                    <form
                        className="sf-contact-form"
                        onSubmit={(event) => {
                            event.preventDefault();
                            setSubmitted(true);
                        }}
                    >
                        {submitted ? (
                            <div className="sf-contact-success">
                                <Check size={26} />
                                <h3>Message prepared</h3>
                                <p>
                                    In the live store this will
                                    be sent securely to the
                                    merchant.
                                </p>
                                <button
                                    type="button"
                                    className="sf-button sf-button--ghost"
                                    onClick={() =>
                                        setSubmitted(false)
                                    }
                                >
                                    Send another
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="sf-form-row">
                                    <label>
                                        Name
                                        <input
                                            required
                                            placeholder="Your name"
                                        />
                                    </label>
                                    <label>
                                        Email
                                        <input
                                            required
                                            type="email"
                                            placeholder="you@example.com"
                                        />
                                    </label>
                                </div>
                                <label>
                                    Subject
                                    <input
                                        required
                                        placeholder="How can we help?"
                                    />
                                </label>
                                <label>
                                    Message
                                    <textarea
                                        required
                                        rows={6}
                                        placeholder="Tell us what you need help with"
                                    />
                                </label>
                                <button
                                    type="submit"
                                    className="sf-button sf-button--primary"
                                >
                                    Send message
                                    <ArrowRight size={16} />
                                </button>
                            </>
                        )}
                    </form>
                )}
            </div>
        </section>
    );
}

function normalizeLibyanPhone(value: string): string {
    let digits = value.replace(/\D/g, "");

    if (digits.startsWith("218")) {
        digits = digits.slice(3);
    }
    if (digits.startsWith("0")) {
        digits = digits.slice(1);
    }

    return digits.slice(0, 10);
}

function libyanPhoneForRequest(value: string): string | null {
    const localNumber = normalizeLibyanPhone(value);
    return localNumber ? `+218${localNumber}` : null;
}

export function CheckoutPageView() {
    const {
        merchantSlug,
        cartItems,
        cartSubtotal,
        currency,
        locale,
        clearCart,
        navigateTo,
        mode,
    } = useStorefrontRuntime();

    const [customerFirstName, setCustomerFirstName] = useState("");
    const [customerLastName, setCustomerLastName] = useState("");
    const [customerEmail, setCustomerEmail] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [notes, setNotes] = useState("");
    const [shippingOptions, setShippingOptions] =
        useState<PublicShippingOptions | null>(null);
    const [shippingLoading, setShippingLoading] =
        useState(mode === "public");
    const [shippingError, setShippingError] =
        useState<string | null>(null);
    const [destinationCity, setDestinationCity] =
        useState("");
    const [destinationAreaValue, setDestinationAreaValue] =
        useState("");
    const [destinationAddress, setDestinationAddress] =
        useState("");
    const [destinationGoogleMapsUrl, setDestinationGoogleMapsUrl] =
        useState("");
    const [shippingQuote, setShippingQuote] =
        useState<PublicShippingQuote | null>(null);
    const [quoteLoading, setQuoteLoading] = useState(false);
    const [quoteError, setQuoteError] =
        useState<string | null>(null);

    const [paymentOptions, setPaymentOptions] =
        useState<PublicPaymentOptions | null>(null);
    const [paymentLoading, setPaymentLoading] =
        useState(mode === "public");
    const [paymentError, setPaymentError] =
        useState<string | null>(null);
    const [paymentMethod, setPaymentMethod] =
        useState<PublicPaymentMethod>("Cash");
    const [bankDetailsCopied, setBankDetailsCopied] =
        useState(false);
    // Legacy state remains harmless for bookmarked pre-proof checkout forms;
    // new orders always use the post-order receipt step instead.
    const [bankTransferProof, setBankTransferProof] = useState<File | null>(null);
    const [bankTransferProofError, setBankTransferProofError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [redirecting, setRedirecting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const checkoutSubmissionInFlight = useRef(false);
    const checkoutIdempotencyKey = useRef<string | null>(null);

    const text = (english: string, arabic: string) =>
        locale === "ar" ? arabic : english;

    const physicalCartItems = useMemo(
        () => cartItems.filter((item) => item.product.productType !== "Digital"),
        [cartItems],
    );
    const containsDigitalProducts = useMemo(
        () => cartItems.some((item) => item.product.productType === "Digital"),
        [cartItems],
    );
    const hasPhysicalProducts = physicalCartItems.length > 0;

    useEffect(() => {
        let cancelled = false;

        if (mode !== "public") {
            setShippingLoading(false);
            setShippingOptions(null);
            setShippingError(null);
            return () => {
                cancelled = true;
            };
        }

        setShippingLoading(true);
        setShippingError(null);

        void getPublicShippingOptions(merchantSlug)
            .then((options) => {
                if (!cancelled) {
                    setShippingOptions(options);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setShippingOptions(null);
                    setShippingError(
                        text(
                            "Delivery locations could not be loaded. Refresh the page and try again.",
                            "تعذر تحميل مناطق التوصيل. حدّث الصفحة وحاول مرة أخرى.",
                        ),
                    );
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setShippingLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [merchantSlug, mode, locale]);

    useEffect(() => {
        let cancelled = false;

        if (mode !== "public") {
            setPaymentLoading(false);
            setPaymentOptions({
                cashEnabled: true,
                bankTransferEnabled: true,
                bankName: "Demo bank",
                accountHolderName: "Demo merchant",
                accountNumber: "000000000",
                iban: null,
                transferInstructions: null,
                ezonePayEnabled: false,
                ezonePayMethods: [],
                currency,
            });
            return () => {
                cancelled = true;
            };
        }

        setPaymentLoading(true);
        setPaymentError(null);

        void getPublicPaymentOptions(merchantSlug)
            .then((options) => {
                if (cancelled) {
                    return;
                }
                setPaymentOptions(options);
                setPaymentMethod(
                    containsDigitalProducts
                        ? options.bankTransferEnabled
                            ? "BankTransfer"
                            : "EzonePay"
                        : options.cashEnabled
                          ? "Cash"
                          : options.bankTransferEnabled
                            ? "BankTransfer"
                            : "EzonePay",
                );
            })
            .catch(() => {
                if (!cancelled) {
                    setPaymentOptions(null);
                    setPaymentError(
                        text(
                            "Payment methods could not be loaded. Refresh the page and try again.",
                            "تعذر تحميل طرق الدفع. حدّث الصفحة وحاول مرة أخرى.",
                        ),
                    );
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setPaymentLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [currency, merchantSlug, mode, locale, containsDigitalProducts]);

    const deliveryEnabled = hasPhysicalProducts && shippingOptions?.enabled === true;

    const selectedCityOption = useMemo(
        () =>
            shippingOptions?.cities.find(
                (option) => option.city === destinationCity,
            ) ?? null,
        [destinationCity, shippingOptions],
    );

    const selectedAreaOption = useMemo(
        () =>
            selectedCityOption?.areas.find(
                (option) =>
                    shippingAreaValue(option) ===
                    destinationAreaValue,
            ) ?? null,
        [destinationAreaValue, selectedCityOption],
    );

    useEffect(() => {
        let cancelled = false;
        let requestNumber = 0;

        if (
            mode !== "public" ||
            !deliveryEnabled ||
            !destinationCity ||
            !selectedAreaOption ||
            cartItems.length === 0
        ) {
            setShippingQuote(null);
            setQuoteLoading(false);
            setQuoteError(null);
            return () => {
                cancelled = true;
            };
        }

        setShippingQuote(null);
        setQuoteError(null);
        setQuoteLoading(true);

        const timeout = window.setTimeout(() => {
            requestNumber += 1;
            const currentRequest = requestNumber;

            void getPublicShippingQuote(merchantSlug, {
                destinationBranchId:
                    selectedAreaOption.branchId,
                destinationCity,
                destinationArea: selectedAreaOption.area,
                destinationAddress: null,
                items: physicalCartItems.map((item) => ({
                    productId: item.product.id,
                    quantity: item.quantity,
                })),
            })
                .then((quote) => {
                    if (
                        !cancelled &&
                        currentRequest === requestNumber
                    ) {
                        setShippingQuote(quote);
                    }
                })
                .catch((exception: unknown) => {
                    if (
                        !cancelled &&
                        currentRequest === requestNumber
                    ) {
                        setQuoteError(
                            publicShippingQuoteError(
                                exception,
                                text,
                            ),
                        );
                    }
                })
                .finally(() => {
                    if (
                        !cancelled &&
                        currentRequest === requestNumber
                    ) {
                        setQuoteLoading(false);
                    }
                });
        }, 350);

        return () => {
            cancelled = true;
            window.clearTimeout(timeout);
        };
    }, [
        physicalCartItems,
        deliveryEnabled,
        destinationCity,
        merchantSlug,
        mode,
        selectedAreaOption,
        locale,
    ]);

    const customerShippingAmount =
        shippingQuote?.customerShippingAmount ?? 0;
    const checkoutTotal =
        cartSubtotal + customerShippingAmount;

    async function copyBankDetails() {
        if (!paymentOptions?.bankTransferEnabled) {
            return;
        }

        const lines = [
            `${text("Bank", "المصرف")}: ${paymentOptions.bankName}`,
            `${text("Account holder", "اسم صاحب الحساب")}: ${paymentOptions.accountHolderName}`,
            paymentOptions.accountNumber
                ? `${text("Account number", "رقم الحساب")}: ${paymentOptions.accountNumber}`
                : null,
            paymentOptions.iban
                ? `IBAN: ${paymentOptions.iban}`
                : null,
            `${text("Amount", "المبلغ")}: ${formatStorefrontMoney(
                cartSubtotal,
                paymentOptions.currency || currency,
            )}`,
            `${text("Delivery due in cash" , "رسوم التوصيل نقدًا عند الاستلام")}: ${formatStorefrontMoney(
                customerShippingAmount,
                paymentOptions.currency || currency,
            )}`,
            `${text("Customer", "العميل")}: ${`${customerFirstName.trim()} ${customerLastName.trim()}`.trim() || text("Store customer", "عميل المتجر")}`,
            containsDigitalProducts
                ? text(
                    "Payment note: After transferring, upload the successful transfer receipt to this order for merchant approval.",
                    "ملاحظة الدفع: بعد التحويل، ارفع إيصال التحويل الناجح إلى هذا الطلب ليتمكن التاجر من مراجعته واعتماده.",
                )
                : text(
                    "Payment note: After transferring, send the payment receipt to the merchant through WhatsApp.",
                    "ملاحظة الدفع: بعد التحويل، أرسل إيصال الدفع إلى التاجر عبر واتساب.",
                ),
        ].filter((line): line is string => Boolean(line));

        const value = lines.join("\n");

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(value);
            } else {
                const textarea = document.createElement("textarea");
                textarea.value = value;
                textarea.style.position = "fixed";
                textarea.style.opacity = "0";
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand("copy");
                textarea.remove();
            }
            setBankDetailsCopied(true);
            window.setTimeout(() => setBankDetailsCopied(false), 2_000);
        } catch {
            setError(
                text(
                    "Bank details could not be copied. Select and copy them manually.",
                    "تعذر نسخ بيانات الحساب. حدّدها وانسخها يدويًا.",
                ),
            );
        }
    }

    async function submitOrder(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (mode !== "public") {
            navigateTo("/checkout/success");
            return;
        }
        if (submitting || checkoutSubmissionInFlight.current) {
            return;
        }
        if (!customerFirstName.trim() || !customerLastName.trim()) {
            setError(
                text(
                    "First name and last name are required.",
                    "الاسم الأول واسم العائلة مطلوبان.",
                ),
            );
            return;
        }
        if (!paymentOptions || paymentLoading || paymentError) {
            setError(
                text(
                    "Wait for payment methods to load before placing the order.",
                    "انتظر حتى يتم تحميل طرق الدفع قبل تأكيد الطلب.",
                ),
            );
            return;
        }
        if (containsDigitalProducts && paymentMethod === "Cash") {
            setError(
                text(
                    "Cash on delivery is not available when the cart contains a digital product.",
                    "الدفع عند الاستلام غير متاح عندما تحتوي السلة على منتج رقمي.",
                ),
            );
            return;
        }
        if (
            containsDigitalProducts &&
            !paymentOptions.bankTransferEnabled &&
            !paymentOptions.ezonePayEnabled
        ) {
            setError(
                text(
                    "This store has not enabled a payment method that can be used for digital products.",
                    "لم يفعّل هذا المتجر طريقة دفع يمكن استخدامها للمنتجات الرقمية.",
                ),
            );
            return;
        }
        if (
            (paymentMethod === "Cash" &&
                !paymentOptions.cashEnabled) ||
            (paymentMethod === "BankTransfer" &&
                !paymentOptions.bankTransferEnabled) ||
            (paymentMethod === "EzonePay" &&
                !paymentOptions.ezonePayEnabled)
        ) {
            setError(
                text(
                    "The selected payment method is not available.",
                    "طريقة الدفع المختارة غير متاحة.",
                ),
            );
            return;
        }
        if (!libyanPhoneForRequest(customerPhone)) {
            setError(
                text(
                    "Enter a valid Libyan phone number.",
                    "أدخل رقم هاتف ليبي صحيحًا.",
                ),
            );
            return;
        }

        if (deliveryEnabled) {
            if (!destinationCity || !selectedAreaOption) {
                setError(
                    text(
                        "Select a delivery city and area.",
                        "اختر مدينة ومنطقة التوصيل.",
                    ),
                );
                return;
            }
            if (!shippingQuote || quoteLoading || quoteError) {
                setError(
                    text(
                        "Wait for the delivery price to be calculated before placing the order.",
                        "انتظر حتى يتم احتساب سعر التوصيل قبل تأكيد الطلب.",
                    ),
                );
                return;
            }
        }

        if (paymentMethod === "BankTransfer" && bankTransferProof !== null) {
            const proofError = paymentProofFileError(bankTransferProof);
            if (proofError) {
                setError(text(
                    proofError,
                    proofError === "Payment proof image cannot exceed 5 MB"
                        ? "يجب ألا يتجاوز حجم صورة إثبات الدفع 5 ميجابايت."
                        : "يُسمح فقط بصور إثبات الدفع بصيغة JPG أو PNG.",
                ));
                return;
            }
        }

        const requestIdempotencyKey = checkoutIdempotencyKey.current ?? crypto.randomUUID();
        checkoutIdempotencyKey.current = requestIdempotencyKey;
        checkoutSubmissionInFlight.current = true;
        setSubmitting(true);
        setError(null);

        try {
            const order = await createPublicStorefrontOrder(
                merchantSlug,
                {
                    customerName: `${customerFirstName.trim()} ${customerLastName.trim()}`,
                    customerEmail: customerEmail.trim(),
                    customerPhone:
                        libyanPhoneForRequest(customerPhone),
                    destinationBranchId: deliveryEnabled
                        ? selectedAreaOption?.branchId ?? null
                        : null,
                    destinationCity: deliveryEnabled
                        ? destinationCity
                        : null,
                    destinationArea: deliveryEnabled
                        ? selectedAreaOption?.area ?? null
                        : null,
                    destinationAddress: deliveryEnabled
                        ? destinationAddress.trim() || null
                        : null,
                    destinationGoogleMapsUrl: deliveryEnabled
                        ? destinationGoogleMapsUrl.trim() || null
                        : null,
                    notes: notes.trim() || null,
                    paymentMethod,
                    items: cartItems.map((item) => ({
                        productId: item.product.id,
                        quantity: item.quantity,
                        colorHex: item.colorHex,
                    })),
                },
                requestIdempotencyKey,
            );

            storeLastPublicOrder(merchantSlug, order);

            if (paymentMethod === "EzonePay") {
                if (!order.paymentRedirectUrl || !order.paymentStatusToken) {
                    throw new Error(
                        text(
                            "A secure card payment page could not be opened.",
                            "تعذر فتح صفحة الدفع الآمنة بالبطاقة.",
                        ),
                    );
                }
                setRedirecting(true);
                window.setTimeout(() => {
                    clearCart();
                    window.location.assign(order.paymentRedirectUrl!);
                }, 0);
                return;
            }

            const accessFragment = order.orderAccessToken
                ? `#${new URLSearchParams({ access: order.orderAccessToken }).toString()}`
                : "";
            const orderSuccessUrl = `/store/${encodeURIComponent(
                merchantSlug,
            )}/checkout/success?orderId=${order.id}${accessFragment}`;
            setRedirecting(true);
            window.setTimeout(() => {
                clearCart();
                window.location.assign(orderSuccessUrl);
            }, 0);
        } catch (exception) {
            // A definitive client/provider response starts a new checkout
            // attempt. Keep the key for transport/server failures so retrying
            // can recover the already-created order instead of duplicating it.
            if (exception instanceof ApiError && exception.status > 0 && exception.status < 500) {
                checkoutIdempotencyKey.current = null;
            }
            setError(
                exception instanceof Error
                    ? exception.message
                    : text(
                          "The order could not be created.",
                          "تعذر إنشاء الطلب.",
                      ),
            );
        } finally {
            checkoutSubmissionInFlight.current = false;
            setSubmitting(false);
        }
    }

    if (redirecting) {
        return (
            <main className="sf-checkout-page">
                <section className="sf-container sf-cart-page__empty" role="status" aria-live="polite">
                    <LoaderCircle size={30} className="sf-spin" />
                    <h2>{text("Preparing your order", "جارٍ تجهيز طلبك")}</h2>
                    <p>{text("Please wait while we take you to the next step.", "يرجى الانتظار بينما ننتقل بك إلى الخطوة التالية.")}</p>
                </section>
            </main>
        );
    }

    if (cartItems.length === 0) {
        return (
            <main className="sf-checkout-page">
                <section className="sf-container sf-cart-page__empty">
                    <ShoppingBag size={32} />
                    <h2>{text("Your cart is empty", "سلتك فارغة")}</h2>
                    <p>
                        {text(
                            "Add at least one product before starting checkout.",
                            "أضف منتجًا واحدًا على الأقل قبل بدء الدفع.",
                        )}
                    </p>
                    <button
                        type="button"
                        className="sf-button sf-button--primary"
                        onClick={() => navigateTo("/products")}
                    >
                        {text("Browse products", "تصفح المنتجات")}
                        <ArrowRight size={17} />
                    </button>
                </section>
            </main>
        );
    }

    const paymentStep = deliveryEnabled ? 3 : 2;
    const noteStep = deliveryEnabled ? 4 : 3;

    return (
        <main className="sf-checkout-page">
            <div className="sf-container sf-checkout-grid">
                <form
                    className="sf-checkout-form"
                    onSubmit={submitOrder}
                >
                    <button
                        type="button"
                        className="sf-back-link"
                        onClick={() => navigateTo("/cart")}
                    >
                        <ArrowLeft size={15} />
                        {text("Return to cart", "العودة إلى السلة")}
                    </button>

                    <p className="sf-eyebrow">
                        <span />
                        {text("Secure checkout", "دفع آمن")}
                    </p>
                    <h1>{text("Place your order", "إتمام الطلب")}</h1>
                    <p className="sf-checkout-intro">
                        {mode === "public"
                            ? text(
                                  "Enter your details, choose a payment method and review the final delivery price.",
                                  "أدخل بياناتك واختر طريقة الدفع وراجع سعر التوصيل النهائي.",
                              )
                            : text(
                                  "This preview uses the real cart but does not create an order.",
                                  "تستخدم هذه المعاينة السلة الحقيقية لكنها لا تنشئ طلبًا.",
                              )}
                    </p>

                <aside className="sf-order-summary sf-order-summary--mobile">
                    <div className="sf-order-summary__title">
                        <ShoppingBag size={18} />
                        {text("Order summary", "ملخص الطلب")}
                    </div>
                    <div className="sf-order-items">
                        {cartItems.map((item) => {
                            const image =
                                (item.colorImageUrl ??
                                    getPrimaryProductImage(
                                        item.product,
                                    ))?.trim() || null;
                            return (
                                <div
                                    key={`${item.product.id}:${item.colorHex ?? "default"}`}
                                    className="sf-order-item"
                                >
                                    <div>
                                        {image ? (
                                            <img
                                                src={image}
                                                alt=""
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        ) : (
                                            <ShoppingBag size={20} />
                                        )}
                                    </div>
                                    <span>
                                        <strong>
                                            {item.product.name}
                                        </strong>
                                        {item.colorName ? (
                                            <small>
                                                {text(
                                                    `Color: ${item.colorName}`,
                                                    `اللون: ${item.colorName}`,
                                                )}
                                            </small>
                                        ) : null}
                                        {text(
                                            "Quantity",
                                            "الكمية",
                                        )}{" "}
                                        {item.quantity}
                                    </span>
                                    <strong>
                                        {formatStorefrontMoney(
                                            productPriceForColor(item.product, item.colorHex) *
                                                item.quantity,
                                            item.product.currency ||
                                                currency,
                                        )}
                                    </strong>
                                </div>
                            );
                        })}
                    </div>
                    <dl className="sf-order-summary__totals">
                        <div>
                            <dt>{text("Subtotal", "المجموع الفرعي")}</dt>
                            <dd>
                                {formatStorefrontMoney(
                                    cartSubtotal,
                                    currency,
                                )}
                            </dd>
                        </div>
                        {hasPhysicalProducts && (
                            <div>
                                <dt>{text("Delivery", "التوصيل")}</dt>
                                <dd>
                                    {quoteLoading
                                        ? text(
                                              "Calculating...",
                                              "جارٍ الاحتساب...",
                                          )
                                        : deliveryEnabled
                                          ? shippingQuote
                                              ? formatStorefrontMoney(
                                                    customerShippingAmount,
                                                    shippingQuote.currency ||
                                                        currency,
                                                )
                                              : text(
                                                    "Select city and area",
                                                    "اختر المدينة والمنطقة",
                                                )
                                          : formatStorefrontMoney(
                                                0,
                                                currency,
                                            )}
                                </dd>
                            </div>
                        )}
                        <div className="sf-order-summary__total">
                            <dt>{text("Order total", "إجمالي الطلب")}</dt>
                            <dd>
                                {formatStorefrontMoney(
                                    checkoutTotal,
                                    shippingQuote?.currency ||
                                        paymentOptions?.currency ||
                                        currency,
                                )}
                            </dd>
                        </div>
                    </dl>

                    <section
                        className={`sf-payment-breakdown ${
                            paymentMethod === "Cash"
                                ? "sf-payment-breakdown--cash"
                                : "sf-payment-breakdown--split"
                        }`}
                        aria-label={text(
                            "Payment breakdown",
                            "تفاصيل الدفع",
                        )}
                    >
                        <div className="sf-payment-breakdown__heading">
                            <strong>
                                {paymentMethod === "Cash"
                                    ? text(
                                          "Pay everything on delivery",
                                          "ادفع كامل المبلغ عند الاستلام",
                                      )
                                    : hasPhysicalProducts
                                      ? text(
                                            "Payment split",
                                            "تقسيم الدفع",
                                        )
                                      : text(
                                            "Digital payment",
                                            "الدفع الرقمي",
                                        )}
                            </strong>
                            <span>
                                {paymentMethod === "Cash"
                                    ? text(
                                          "Products and delivery are paid in cash to the courier.",
                                          "تُدفع قيمة المنتجات والتوصيل نقدًا للمندوب.",
                                      )
                                    : hasPhysicalProducts
                                      ? text(
                                            "Pay for products now. Pay the delivery fee in cash when the order arrives.",
                                            "ادفع قيمة المنتجات الآن، والتوصيل نقدًا عند الاستلام.",
                                        )
                                      : text(
                                            "Pay for the digital products now. Your codes are delivered after payment is confirmed.",
                                            "ادفع قيمة المنتجات الرقمية الآن. يتم تسليم الأكواد بعد تأكيد الدفع.",
                                        )}
                            </span>
                        </div>

                        {paymentMethod === "Cash" ? (
                            <div className="sf-payment-breakdown__row sf-payment-breakdown__row--primary">
                                <span>
                                    <strong>
                                        {text(
                                            "Cash to courier",
                                            "نقدًا للمندوب",
                                        )}
                                    </strong>
                                    <small>
                                        {text(
                                            "Products + delivery",
                                            "المنتجات + التوصيل",
                                        )}
                                    </small>
                                </span>
                                <strong className="sf-payment-breakdown__amount">
                                    {formatStorefrontMoney(
                                        checkoutTotal,
                                        shippingQuote?.currency ||
                                            paymentOptions?.currency ||
                                            currency,
                                    )}
                                </strong>
                            </div>
                        ) : (
                            <div className="sf-payment-breakdown__rows">
                                <div className="sf-payment-breakdown__row sf-payment-breakdown__row--primary">
                                    <span>
                                        <strong>
                                            {text(
                                                "Products",
                                                "المنتجات",
                                            )}
                                        </strong>
                                        <small>
                                            {paymentMethod === "EzonePay"
                                                ? text(
                                                      "Pay now by card",
                                                      "الدفع الآن بالبطاقة",
                                                  )
                                                : text(
                                                      "Pay now by bank transfer",
                                                      "الدفع الآن عبر التحويل المصرفي",
                                                  )}
                                        </small>
                                    </span>
                                    <strong className="sf-payment-breakdown__amount">
                                        {formatStorefrontMoney(
                                            cartSubtotal,
                                            shippingQuote?.currency ||
                                                paymentOptions?.currency ||
                                                currency,
                                        )}
                                    </strong>
                                </div>
                                {hasPhysicalProducts && (
                                    <div className="sf-payment-breakdown__row">
                                        <span>
                                            <strong>
                                                {text(
                                                    "Delivery",
                                                    "التوصيل",
                                                )}
                                            </strong>
                                            <small>
                                                {text(
                                                    "Pay in cash on delivery",
                                                    "الدفع نقدًا عند الاستلام",
                                                )}
                                            </small>
                                        </span>
                                        <strong className="sf-payment-breakdown__amount">
                                            {formatStorefrontMoney(
                                                customerShippingAmount,
                                                shippingQuote?.currency ||
                                                    paymentOptions?.currency ||
                                                    currency,
                                            )}
                                        </strong>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>
                </aside>

                    <div className="sf-checkout-block">
                        <div className="sf-checkout-block__heading">
                            <span>1</span>
                            {text("Customer details", "بيانات العميل")}
                        </div>
                        <div className="sf-form-row">
                            <label>
                                {text("First name", "الاسم الأول")}
                                <input
                                    required
                                    value={customerFirstName}
                                    onChange={(event) =>
                                        setCustomerFirstName(
                                            event.target.value,
                                        )
                                    }
                                    maxLength={80}
                                    autoComplete="given-name"
                                />
                            </label>
                            <label>
                                {text("Last name", "اسم العائلة")}
                                <input
                                    required
                                    value={customerLastName}
                                    onChange={(event) =>
                                        setCustomerLastName(
                                            event.target.value,
                                        )
                                    }
                                    maxLength={80}
                                    autoComplete="family-name"
                                />
                            </label>
                        </div>
                        <div className="sf-form-row">
                            <label>
                                {text("Email", "البريد الإلكتروني")}
                                <input
                                    required
                                    type="email"
                                    value={customerEmail}
                                    onChange={(event) =>
                                        setCustomerEmail(
                                            event.target.value,
                                        )
                                    }
                                    maxLength={254}
                                    autoComplete="email"
                                />
                            </label>
                            <label>
                                {text("Phone number", "رقم الهاتف")}
                                <div className="sf-phone-field" dir="ltr">
                                    <span className="sf-phone-prefix">+218</span>
                                    <input
                                        required
                                        type="tel"
                                        inputMode="numeric"
                                        value={customerPhone}
                                        onChange={(event) =>
                                            setCustomerPhone(
                                                normalizeLibyanPhone(
                                                    event.target.value,
                                                ),
                                            )
                                        }
                                        placeholder="91 234 5678"
                                        maxLength={10}
                                        autoComplete="tel-national"
                                        aria-label={text(
                                            "Libyan phone number without country code",
                                            "رقم الهاتف الليبي بدون رمز الدولة",
                                        )}
                                    />
                                </div>
                            </label>
                        </div>
                    </div>

                    {deliveryEnabled && (
                        <div className="sf-checkout-block">
                            <div className="sf-checkout-block__heading">
                                <span>2</span>
                                {text(
                                    "Delivery destination",
                                    "وجهة التوصيل",
                                )}
                            </div>
                            <div className="sf-form-row">
                                <label>
                                    {text("City", "المدينة")}
                                    <select
                                        required
                                        value={destinationCity}
                                        onChange={(event) => {
                                            setDestinationCity(
                                                event.target.value,
                                            );
                                            setDestinationAreaValue(
                                                "",
                                            );
                                        }}
                                    >
                                        <option value="">
                                            {text(
                                                "Select city",
                                                "اختر المدينة",
                                            )}
                                        </option>
                                        {shippingOptions?.cities.map(
                                            (option) => (
                                                <option
                                                    key={option.city}
                                                    value={option.city}
                                                >
                                                    {option.city}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </label>
                                <label>
                                    {text("Area", "المنطقة")}
                                    <select
                                        required
                                        disabled={!selectedCityOption}
                                        value={destinationAreaValue}
                                        onChange={(event) =>
                                            setDestinationAreaValue(
                                                event.target.value,
                                            )
                                        }
                                    >
                                        <option value="">
                                            {selectedCityOption
                                                ? text(
                                                      "Select area",
                                                      "اختر المنطقة",
                                                  )
                                                : text(
                                                      "Select a city first",
                                                      "اختر المدينة أولاً",
                                                  )}
                                        </option>
                                        {selectedCityOption?.areas.map(
                                            (option) => (
                                                <option
                                                    key={shippingAreaValue(
                                                        option,
                                                    )}
                                                    value={shippingAreaValue(
                                                        option,
                                                    )}
                                                >
                                                    {option.area}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </label>
                            </div>
                            <label>
                                {text(
                                    "Detailed address or nearby landmark",
                                    "العنوان التفصيلي أو معلم قريب",
                                )}
                                <textarea
                                    value={destinationAddress}
                                    onChange={(event) =>
                                        setDestinationAddress(
                                            event.target.value,
                                        )
                                    }
                                    rows={3}
                                    maxLength={500}
                                    autoComplete="street-address"
                                />
                            </label>
                            <label>
                                {text(
                                    "Google Maps location link (optional)",
                                    "رابط موقع خرائط Google (اختياري)",
                                )}
                                <input
                                    type="url"
                                    value={destinationGoogleMapsUrl}
                                    onChange={(event) =>
                                        setDestinationGoogleMapsUrl(event.target.value)
                                    }
                                    maxLength={2048}
                                    inputMode="url"
                                    placeholder="https://maps.google.com/..."
                                />
                                <small>
                                    {text(
                                        "Paste a full Google Maps link for a more precise delivery location.",
                                        "ألصق رابطًا كاملاً من خرائط Google لموقع توصيل أكثر دقة.",
                                    )}
                                </small>
                            </label>
                        </div>
                    )}

                    <div className="sf-checkout-block">
                        <div className="sf-checkout-block__heading">
                            <span>{paymentStep}</span>
                            {text("Payment method", "طريقة الدفع")}
                        </div>

                        {containsDigitalProducts && (
                            <div className="sf-digital-checkout-note">
                                <LockKeyhole size={17} />
                                <div>
                                    <strong>{text("Digital delivery after payment", "التسليم الرقمي بعد الدفع")}</strong>
                                    <p>{text(
                                        hasPhysicalProducts
                                            ? "Your digital codes are revealed after product payment is confirmed. Physical items continue through normal delivery."
                                            : "Your digital codes are revealed securely after payment is confirmed. No shipping address or delivery fee is required.",
                                        hasPhysicalProducts
                                            ? "تظهر الأكواد الرقمية بعد تأكيد دفع قيمة المنتجات، بينما تستمر المنتجات المادية في مسار التوصيل المعتاد."
                                            : "تظهر الأكواد الرقمية بشكل آمن بعد تأكيد الدفع. لا يلزم عنوان توصيل أو رسوم توصيل.",
                                    )}</p>
                                </div>
                            </div>
                        )}

                        {
                            containsDigitalProducts &&
                            !paymentLoading &&
                            paymentOptions &&
                            !paymentOptions.bankTransferEnabled &&
                            !paymentOptions.ezonePayEnabled && (
                                <div className="sf-checkout-error">
                                    {text(
                                        "Digital products are unavailable for checkout because the merchant has not enabled bank transfer or card payment.",
                                        "لا يمكن إتمام شراء المنتجات الرقمية لأن التاجر لم يفعّل التحويل المصرفي أو الدفع بالبطاقة.",
                                    )}
                                </div>
                            )
                        }

                        {paymentLoading ? (
                            <div className="sf-payment-loading">
                                <LoaderCircle
                                    size={18}
                                    className="sf-spin"
                                />
                                {text(
                                    "Loading payment methods...",
                                    "جارٍ تحميل طرق الدفع...",
                                )}
                            </div>
                        ) : (
                            <div className="sf-payment-methods">
                                {paymentOptions?.cashEnabled && !containsDigitalProducts && (
                                    <button
                                        type="button"
                                        className={`sf-payment-method ${
                                            paymentMethod === "Cash"
                                                ? "is-selected"
                                                : ""
                                        }`}
                                        onClick={() => {
                                            setPaymentMethod("Cash");
                                        }}
                                    >
                                        <Banknote size={20} />
                                        <span>
                                            <strong>
                                                {text(
                                                    "Cash on delivery",
                                                    "الدفع نقدًا عند الاستلام",
                                                )}
                                            </strong>
                                            <small>
                                                {text(
                                                    "Pay when the order is delivered.",
                                                    "ادفع عند تسليم الطلب.",
                                                )}
                                            </small>
                                        </span>
                                        {paymentMethod === "Cash" && (
                                            <Check size={18} />
                                        )}
                                    </button>
                                )}

                                {paymentOptions?.bankTransferEnabled && (
                                    <button
                                        type="button"
                                        className={`sf-payment-method ${
                                            paymentMethod ===
                                            "BankTransfer"
                                                ? "is-selected"
                                                : ""
                                        }`}
                                        onClick={() =>
                                            setPaymentMethod(
                                                "BankTransfer",
                                            )
                                        }
                                    >
                                        <Landmark size={20} />
                                        <span>
                                            <strong>
                                                {text(
                                                    "Bank transfer",
                                                    "تحويل مصرفي",
                                                )}
                                            </strong>
                                            <small>
                                                {containsDigitalProducts
                                                    ? text(
                                                        "Transfer the product total, then upload the successful transfer receipt to this order for approval.",
                                                        "حوّل قيمة المنتجات، ثم ارفع إيصال التحويل الناجح إلى هذا الطلب ليتم اعتماده.",
                                                    )
                                                    : text(
                                                        "Transfer the product total and send the receipt through WhatsApp. Delivery is paid in cash.",
                                                        "حوّل قيمة المنتجات وأرسل الإيصال عبر واتساب. تُدفع رسوم التوصيل نقدًا.",
                                                    )}
                                            </small>
                                        </span>
                                        {paymentMethod ===
                                            "BankTransfer" && (
                                            <Check size={18} />
                                        )}
                                    </button>
                                )}

                                {paymentOptions?.ezonePayEnabled && (
                                    <button
                                        type="button"
                                        className={`sf-payment-method ${
                                            paymentMethod === "EzonePay"
                                                ? "is-selected"
                                                : ""
                                        }`}
                                        onClick={() =>
                                            setPaymentMethod("EzonePay")
                                        }
                                    >
                                        <CreditCard size={20} />
                                        <span>
                                            <strong>
                                                {text(
                                                    "Pay via banking services",
                                                    "الدفع عبر الخدمات المصرفية",
                                                )}
                                            </strong>
                                            <small>
                                                {text(
                                                    "Pay for products securely via banking services. Delivery is paid in cash upon arrival.",
                                                    "ادفع قيمة المنتجات بأمان عبر الخدمات المصرفية. تُدفع رسوم التوصيل نقدًا عند الاستلام.",
                                                )}
                                            </small>
                                        </span>
                                        {paymentMethod === "EzonePay" && (
                                            <Check size={18} />
                                        )}
                                    </button>
                                )}
                            </div>
                        )}

                        {paymentMethod === "BankTransfer" &&
                            paymentOptions?.bankTransferEnabled && (
                                <div className="sf-bank-transfer-panel">
                                    <div className="sf-bank-transfer-toolbar">
                                        <p className="sf-bank-transfer-total">
                                            {text(
                                                "Transfer exactly",
                                                "حوّل المبلغ التالي بالضبط",
                                            )}
                                            <strong>
                                                {formatStorefrontMoney(
                                                    cartSubtotal,
                                                    paymentOptions.currency ||
                                                        currency,
                                                )}
                                            </strong>
                                        </p>
                                        <button
                                            type="button"
                                            className="sf-copy-bank-details"
                                            onClick={() => void copyBankDetails()}
                                        >
                                            <Copy size={16} />
                                            {bankDetailsCopied
                                                ? text(
                                                      "Bank details copied",
                                                      "تم نسخ بيانات الحساب",
                                                  )
                                                : text(
                                                      "Copy all bank details",
                                                      "نسخ جميع بيانات الحساب",
                                                  )}
                                        </button>
                                    </div>

                                    <div className="sf-bank-transfer-message">
                                        <Landmark size={18} />
                                        <p>
                                            <strong>
                                                {text(
                                                    "Pay by bank transfer",
                                                    "ادفع عن طريق التحويل المصرفي",
                                                )}
                                            </strong>
                                            <span>
                                                {containsDigitalProducts
                                                    ? text(
                                                        "Transfer the product total shown above using your banking app. Upload the successful receipt to this order for merchant approval.",
                                                        "حوّل قيمة المنتجات الموضحة أعلاه باستخدام تطبيق المصرف، ثم ارفع إيصال التحويل الناجح إلى هذا الطلب ليتمكن التاجر من مراجعته واعتماده.",
                                                    )
                                                    : text(
                                                        "Transfer the product total shown above using your banking app. Upload the successful receipt for merchant approval. Delivery is paid separately in cash when the order arrives.",
                                                        "حوّل قيمة المنتجات الموضحة أعلاه باستخدام تطبيق المصرف، ثم أرسل الإيصال إلى التاجر عبر واتساب. تُدفع رسوم التوصيل بشكل منفصل نقدًا عند الاستلام.",
                                                    )}
                                            </span>
                                        </p>
                                    </div>

                                    <dl className="sf-bank-details">
                                        <div>
                                            <dt>
                                                {text(
                                                    "Bank name",
                                                    "اسم المصرف",
                                                )}
                                            </dt>
                                            <dd>
                                                {
                                                    paymentOptions.bankName
                                                }
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>
                                                {text(
                                                    "Account holder",
                                                    "اسم صاحب الحساب",
                                                )}
                                            </dt>
                                            <dd>
                                                {
                                                    paymentOptions.accountHolderName
                                                }
                                            </dd>
                                        </div>
                                        {paymentOptions.accountNumber && (
                                            <div>
                                                <dt>
                                                    {text(
                                                        "Account number",
                                                        "رقم الحساب",
                                                    )}
                                                </dt>
                                                <dd>
                                                    {
                                                        paymentOptions.accountNumber
                                                    }
                                                </dd>
                                            </div>
                                        )}
                                        {paymentOptions.iban && (
                                            <div>
                                                <dt>IBAN</dt>
                                                <dd>
                                                    {paymentOptions.iban}
                                                </dd>
                                            </div>
                                        )}
                                    </dl>

                                    {bankTransferProof !== null && (
                                        <div className="sf-payment-proof-upload">
                                            <div className="sf-payment-proof-upload__header">
                                                <ImageUp size={18} />
                                                <div>
                                                    <strong>{text("Payment proof", "إثبات الدفع")}</strong>
                                                    <span>
                                                        {text(
                                                            "Upload the successful bank transfer receipt now, or add it from the order confirmation page. The merchant must review it before your order is released.",
                                                            "ارفع صورة إيصال التحويل المصرفي الناجح الآن، أو أضفها من صفحة تأكيد الطلب. يجب على التاجر مراجعتها قبل إتاحة الكود الرقمي.",
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                            <label className="sf-payment-proof-upload__picker">
                                                <input
                                                    type="file"
                                                    accept="image/jpeg,image/png"
                                                    onChange={(event) => {
                                                        const file = event.target.files?.[0] ?? null;
                                                        const validationError = paymentProofFileError(file);
                                                        setBankTransferProof(validationError ? null : file);
                                                        setBankTransferProofError(
                                                            validationError
                                                                ? text(
                                                                      validationError,
                                                                      validationError === "Payment proof image cannot exceed 5 MB"
                                                                          ? "يجب ألا يتجاوز حجم صورة إثبات الدفع 5 ميجابايت."
                                                                          : "يُسمح فقط بصور إثبات الدفع بصيغة JPG أو PNG.",
                                                                  )
                                                                : null,
                                                        );
                                                    }}
                                                />
                                                <ImageUp size={16} />
                                                <span>
                                                    {bankTransferProof
                                                        ? bankTransferProof.name
                                                        : text("Choose receipt image", "اختر صورة الإيصال")}
                                                </span>
                                            </label>
                                            {bankTransferProofError && (
                                                <p className="sf-payment-proof-upload__error">{bankTransferProofError}</p>
                                            )}
                                            <small>{text("JPG or PNG, maximum 5 MB. Uploading before placing the order is optional.", "JPG أو PNG، بحد أقصى 5 ميجابايت. الرفع قبل تأكيد الطلب اختياري.")}</small>
                                        </div>
                                    )}

                                </div>
                            )}
                    </div>

                    <div className="sf-checkout-block">
                        <div className="sf-checkout-block__heading">
                            <span>{noteStep}</span>
                            {text("Order note", "ملاحظة الطلب")}
                        </div>
                        <label>
                            {text(
                                "Notes for this order",
                                "ملاحظات لهذا الطلب",
                            )}
                            <textarea
                                value={notes}
                                onChange={(event) =>
                                    setNotes(event.target.value)
                                }
                                rows={4}
                                maxLength={2000}
                                placeholder={text(
                                    "Optional instructions for this order",
                                    "تعليمات اختيارية لهذا الطلب",
                                )}
                            />
                        </label>
                    </div>

                    {[shippingError, quoteError, paymentError, error]
                        .filter(Boolean)
                        .map((message) => (
                            <div
                                key={message}
                                className="sf-checkout-error"
                            >
                                {message}
                            </div>
                        ))}

                    <button
                        type="submit"
                        className="sf-button sf-button--primary sf-button--wide"
                        disabled={
                            submitting ||
                            shippingLoading ||
                            paymentLoading ||
                            shippingError !== null ||
                            paymentError !== null ||
                            !paymentOptions ||
                            (deliveryEnabled &&
                                (quoteLoading ||
                                    quoteError !== null ||
                                    shippingQuote === null))
                        }
                    >
                        {submitting ? (
                            <LoaderCircle
                                size={17}
                                className="sf-spin"
                            />
                        ) : (
                            <LockKeyhole size={17} />
                        )}
                        {mode === "public"
                            ? submitting
                                ? text(
                                      "Creating order...",
                                      "جارٍ إنشاء الطلب...",
                                  )
                                : paymentMethod === "EzonePay"
                                  ? text(
                                        "Continue to banking payment",
                                        "المتابعة إلى الدفع عبر الخدمات المصرفية",
                                    )
                                  : text(
                                        "Place order",
                                        "تأكيد الطلب",
                                    )
                            : text(
                                  "Preview confirmation",
                                  "معاينة التأكيد",
                              )}
                    </button>

                    <p className="sf-checkout-connection-note">
                        {paymentMethod === "BankTransfer"
                            ? containsDigitalProducts
                                ? text(
                                      "Transfer the product total only, then upload the successful receipt to this order. Digital delivery is released after merchant approval.",
                                      "حوّل قيمة المنتجات فقط، ثم ارفع إيصال التحويل الناجح إلى هذا الطلب. يتم إتاحة المنتج الرقمي بعد اعتماد التاجر للدفع.",
                                  )
                                : text(
                                      "Transfer the product total only, then upload the successful receipt for merchant approval. Delivery is paid in cash when the order arrives.",
                                      "حوّل قيمة المنتجات فقط. تُدفع رسوم التوصيل نقدًا عند استلام الطلب.",
                                  )
                            : paymentMethod === "EzonePay"
                              ? text(
                                    "You will be redirected to a secure card payment page for the products. Delivery remains payable in cash.",
                                    "سيتم تحويلك إلى صفحة دفع آمنة بالبطاقة لدفع قيمة المنتجات. تبقى رسوم التوصيل مستحقة نقدًا.",
                                )
                              : text(
                                    "The product total and delivery fee are paid in cash when the order arrives.",
                                    "تُدفع قيمة المنتجات ورسوم التوصيل نقدًا عند استلام الطلب.",
                                )}
                    </p>
                </form>

                <aside className="sf-order-summary sf-order-summary--desktop">
                    <div className="sf-order-summary__title">
                        <ShoppingBag size={18} />
                        {text("Order summary", "ملخص الطلب")}
                    </div>
                    <div className="sf-order-items">
                        {cartItems.map((item) => {
                            const image =
                                (item.colorImageUrl ??
                                    getPrimaryProductImage(
                                        item.product,
                                    ))?.trim() || null;
                            return (
                                <div
                                    key={`${item.product.id}:${item.colorHex ?? "default"}`}
                                    className="sf-order-item"
                                >
                                    <div>
                                        {image ? (
                                            <img
                                                src={image}
                                                alt=""
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        ) : (
                                            <ShoppingBag size={20} />
                                        )}
                                    </div>
                                    <span>
                                        <strong>
                                            {item.product.name}
                                        </strong>
                                        {item.colorName ? (
                                            <small>
                                                {text(
                                                    `Color: ${item.colorName}`,
                                                    `اللون: ${item.colorName}`,
                                                )}
                                            </small>
                                        ) : null}
                                        {text(
                                            "Quantity",
                                            "الكمية",
                                        )}{" "}
                                        {item.quantity}
                                    </span>
                                    <strong>
                                        {formatStorefrontMoney(
                                            productPriceForColor(item.product, item.colorHex) *
                                                item.quantity,
                                            item.product.currency ||
                                                currency,
                                        )}
                                    </strong>
                                </div>
                            );
                        })}
                    </div>
                    <dl className="sf-order-summary__totals">
                        <div>
                            <dt>{text("Subtotal", "المجموع الفرعي")}</dt>
                            <dd>
                                {formatStorefrontMoney(
                                    cartSubtotal,
                                    currency,
                                )}
                            </dd>
                        </div>
                        {hasPhysicalProducts && (
                            <div>
                                <dt>{text("Delivery", "التوصيل")}</dt>
                                <dd>
                                    {quoteLoading
                                        ? text(
                                              "Calculating...",
                                              "جارٍ الاحتساب...",
                                          )
                                        : deliveryEnabled
                                          ? shippingQuote
                                              ? formatStorefrontMoney(
                                                    customerShippingAmount,
                                                    shippingQuote.currency ||
                                                        currency,
                                                )
                                              : text(
                                                    "Select city and area",
                                                    "اختر المدينة والمنطقة",
                                                )
                                          : formatStorefrontMoney(
                                                0,
                                                currency,
                                            )}
                                </dd>
                            </div>
                        )}
                        <div className="sf-order-summary__total">
                            <dt>{text("Order total", "إجمالي الطلب")}</dt>
                            <dd>
                                {formatStorefrontMoney(
                                    checkoutTotal,
                                    shippingQuote?.currency ||
                                        paymentOptions?.currency ||
                                        currency,
                                )}
                            </dd>
                        </div>
                    </dl>

                    <section
                        className={`sf-payment-breakdown ${
                            paymentMethod === "Cash"
                                ? "sf-payment-breakdown--cash"
                                : "sf-payment-breakdown--split"
                        }`}
                        aria-label={text(
                            "Payment breakdown",
                            "تفاصيل الدفع",
                        )}
                    >
                        <div className="sf-payment-breakdown__heading">
                            <strong>
                                {paymentMethod === "Cash"
                                    ? text(
                                          "Pay everything on delivery",
                                          "ادفع كامل المبلغ عند الاستلام",
                                      )
                                    : hasPhysicalProducts
                                      ? text(
                                            "Payment split",
                                            "تقسيم الدفع",
                                        )
                                      : text(
                                            "Digital payment",
                                            "الدفع الرقمي",
                                        )}
                            </strong>
                            <span>
                                {paymentMethod === "Cash"
                                    ? text(
                                          "Products and delivery are paid in cash to the courier.",
                                          "تُدفع قيمة المنتجات والتوصيل نقدًا للمندوب.",
                                      )
                                    : hasPhysicalProducts
                                      ? text(
                                            "Pay for products now. Pay the delivery fee in cash when the order arrives.",
                                            "ادفع قيمة المنتجات الآن، والتوصيل نقدًا عند الاستلام.",
                                        )
                                      : text(
                                            "Pay for the digital products now. Your codes are delivered after payment is confirmed.",
                                            "ادفع قيمة المنتجات الرقمية الآن. يتم تسليم الأكواد بعد تأكيد الدفع.",
                                        )}
                            </span>
                        </div>

                        {paymentMethod === "Cash" ? (
                            <div className="sf-payment-breakdown__row sf-payment-breakdown__row--primary">
                                <span>
                                    <strong>
                                        {text(
                                            "Cash to courier",
                                            "نقدًا للمندوب",
                                        )}
                                    </strong>
                                    <small>
                                        {text(
                                            "Products + delivery",
                                            "المنتجات + التوصيل",
                                        )}
                                    </small>
                                </span>
                                <strong className="sf-payment-breakdown__amount">
                                    {formatStorefrontMoney(
                                        checkoutTotal,
                                        shippingQuote?.currency ||
                                            paymentOptions?.currency ||
                                            currency,
                                    )}
                                </strong>
                            </div>
                        ) : (
                            <div className="sf-payment-breakdown__rows">
                                <div className="sf-payment-breakdown__row sf-payment-breakdown__row--primary">
                                    <span>
                                        <strong>
                                            {text(
                                                "Products",
                                                "المنتجات",
                                            )}
                                        </strong>
                                        <small>
                                            {paymentMethod === "EzonePay"
                                                ? text(
                                                      "Pay now by card",
                                                      "الدفع الآن بالبطاقة",
                                                  )
                                                : text(
                                                      "Pay now by bank transfer",
                                                      "الدفع الآن عبر التحويل المصرفي",
                                                  )}
                                        </small>
                                    </span>
                                    <strong className="sf-payment-breakdown__amount">
                                        {formatStorefrontMoney(
                                            cartSubtotal,
                                            shippingQuote?.currency ||
                                                paymentOptions?.currency ||
                                                currency,
                                        )}
                                    </strong>
                                </div>
                                {hasPhysicalProducts && (
                                    <div className="sf-payment-breakdown__row">
                                        <span>
                                            <strong>
                                                {text(
                                                    "Delivery",
                                                    "التوصيل",
                                                )}
                                            </strong>
                                            <small>
                                                {text(
                                                    "Pay in cash on delivery",
                                                    "الدفع نقدًا عند الاستلام",
                                                )}
                                            </small>
                                        </span>
                                        <strong className="sf-payment-breakdown__amount">
                                            {formatStorefrontMoney(
                                                customerShippingAmount,
                                                shippingQuote?.currency ||
                                                    paymentOptions?.currency ||
                                                    currency,
                                            )}
                                        </strong>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>
                </aside>
            </div>
        </main>
    );
}

export function CheckoutSuccessView() {
    const {
        merchantName,
        merchantSlug,
        merchantPhone,
        mode,
        navigateTo,
        locale,
    } = useStorefrontRuntime();

    const text = (english: string, arabic: string) =>
        locale === "ar" ? arabic : english;

    const searchParams =
        typeof window !== "undefined"
            ? new URLSearchParams(window.location.search)
            : new URLSearchParams();
    const requestedOrderId = searchParams.get("orderId");
    const hashParams =
        typeof window !== "undefined"
            ? new URLSearchParams(window.location.hash.replace(/^#/, ""))
            : new URLSearchParams();
    const urlOrderAccessToken = hashParams.get("access");
    const urlPaymentToken = hashParams.get("paymentToken");

    const [order, setOrder] = useState<PublicOrder | null>(() =>
        mode === "public"
            ? getLastPublicOrder(merchantSlug)
            : null,
    );
    const [checkingPayment, setCheckingPayment] = useState(false);
    const [paymentCheckError, setPaymentCheckError] =
        useState<string | null>(null);
    const [digitalDeliveries, setDigitalDeliveries] =
        useState<PublicDigitalDelivery[]>([]);
    const [copiedDigitalCode, setCopiedDigitalCode] =
        useState<string | null>(null);
    const [revealedDigitalCodes, setRevealedDigitalCodes] =
        useState<Record<string, boolean>>({});
    const [postOrderPaymentProof, setPostOrderPaymentProof] =
        useState<File | null>(null);
    const [postOrderPaymentProofError, setPostOrderPaymentProofError] =
        useState<string | null>(null);
    const [uploadingPaymentProof, setUploadingPaymentProof] =
        useState(false);
    const [paymentProofUploadNotice, setPaymentProofUploadNotice] =
        useState<string | null>(null);
    const [secureOrderLinkCopied, setSecureOrderLinkCopied] =
        useState(false);
    const [orderAccessRecoveryFailed, setOrderAccessRecoveryFailed] =
        useState(false);
    const [digitalRevealToken, setDigitalRevealToken] = useState<string | null>(null);
    const [digitalVerificationCode, setDigitalVerificationCode] = useState("");
    const [digitalVerificationSent, setDigitalVerificationSent] = useState(false);
    const [digitalVerificationBusy, setDigitalVerificationBusy] = useState(false);
    const [digitalVerificationError, setDigitalVerificationError] = useState<string | null>(null);

    const validOrder =
        order && requestedOrderId === order.id.toString()
            ? order
            : null;
    const ezoneOrder =
        validOrder != null &&
        isEzonePayPaymentMethod(validOrder.paymentMethod);
    const paymentToken =
        urlPaymentToken || validOrder?.paymentStatusToken || null;
    const requestedOrderIdNumber =
        requestedOrderId && /^\d+$/.test(requestedOrderId)
            ? Number(requestedOrderId)
            : null;
    const orderAccessToken =
        urlOrderAccessToken || validOrder?.orderAccessToken || null;
    const orderAccessOrderId =
        validOrder?.id ?? requestedOrderIdNumber;

    useEffect(() => {
        if (
            mode !== "public" ||
            !validOrder?.orderAccessToken ||
            urlOrderAccessToken ||
            typeof window === "undefined"
        ) {
            return;
        }
        const fragment = new URLSearchParams();
        fragment.set("access", validOrder.orderAccessToken);
        if (urlPaymentToken) fragment.set("paymentToken", urlPaymentToken);
        window.history.replaceState(
            window.history.state,
            "",
            `${window.location.pathname}${window.location.search}#${fragment.toString()}`,
        );
    }, [mode, urlOrderAccessToken, validOrder?.orderAccessToken]);

    useEffect(() => {
        if (
            mode !== "public" ||
            !validOrder ||
            !ezoneOrder ||
            !paymentToken
        ) {
            return;
        }

        const statusToken = paymentToken;
        const statusOrderId = validOrder.id;
        let cancelled = false;
        let timeoutId: number | null = null;
        let attempts = 0;
        const maximumAttempts = 24;

        async function checkPayment() {
            if (cancelled) return;
            setCheckingPayment(true);

            try {
                const status = await getPublicEzonePayStatus(
                    merchantSlug,
                    statusOrderId,
                    statusToken,
                );
                if (cancelled) return;

                setPaymentCheckError(null);
                setOrder((current) => {
                    if (!current || current.id !== status.orderId) {
                        return current;
                    }
                    const updated: PublicOrder = {
                        ...current,
                        paymentStatus: status.paymentStatus,
                        orderStatus: status.orderStatus,
                        amountDueNow: status.amountPaidOnline,
                        cashDueOnDelivery: status.cashDueOnDelivery,
                    };
                    storeLastPublicOrder(merchantSlug, updated);
                    return updated;
                });

                const terminal = [
                    "Paid",
                    "Failed",
                    "Expired",
                    "Cancelled",
                    "VerificationRequired",
                ].includes(status.providerStatus);

                if (!terminal && attempts < maximumAttempts) {
                    attempts += 1;
                    timeoutId = window.setTimeout(checkPayment, attempts < 6 ? 3_000 : 10_000);
                } else if (!terminal) {
                    setPaymentCheckError(
                        text(
                            "Payment confirmation is taking longer than expected. The merchant can reconcile it from the dashboard.",
                            "يستغرق تأكيد الدفع وقتًا أطول من المتوقع. يمكن للتاجر مطابقته من لوحة التحكم.",
                        ),
                    );
                }
            } catch (exception) {
                if (cancelled) return;
                attempts += 1;
                if (attempts < maximumAttempts) {
                    timeoutId = window.setTimeout(checkPayment, 10_000);
                } else {
                    setPaymentCheckError(
                        exception instanceof Error
                            ? exception.message
                            : text(
                                  "Payment status could not be checked.",
                                  "تعذر التحقق من حالة الدفع.",
                              ),
                    );
                }
            } finally {
                if (!cancelled) setCheckingPayment(false);
            }
        }

        void checkPayment();

        return () => {
            cancelled = true;
            if (timeoutId !== null) {
                window.clearTimeout(timeoutId);
            }
        };
    }, [
        ezoneOrder,
        merchantSlug,
        mode,
        paymentToken,
        requestedOrderId,
        validOrder?.id,
    ]);

    useEffect(() => {
        if (
            mode !== "public" ||
            !orderAccessToken ||
            !orderAccessOrderId
        ) {
            return;
        }

        const orderId = orderAccessOrderId;
        const accessToken = orderAccessToken;
        const recoveringMissingOrder = !validOrder;
        const waitingForBankTransfer =
            validOrder?.paymentMethod === "BankTransfer" &&
            !["Paid", "Failed", "Cancelled", "Refunded"].includes(validOrder.paymentStatus);
        let cancelled = false;
        let timeoutId: number | null = null;
        let attempts = 0;
        const maximumAttempts = recoveringMissingOrder
            ? 3
            : 36;
        const normalRefreshDelay = waitingForBankTransfer ? 15_000 : 10_000;

        async function refreshOrderAccess() {
            if (typeof document !== "undefined" && document.visibilityState === "hidden") {
                timeoutId = window.setTimeout(refreshOrderAccess, 30_000);
                return;
            }
            try {
                const access = await getPublicOrderAccess(
                    merchantSlug,
                    orderId,
                    accessToken,
                    digitalRevealToken,
                );
                if (cancelled) return;

                setOrderAccessRecoveryFailed(false);
                setDigitalDeliveries(access.digitalDeliveries);
                setOrder((current) => {
                    const recovered: PublicOrder = {
                        ...access.order,
                        orderStatus: access.orderStatus,
                        paymentStatus: access.paymentStatus,
                        orderAccessToken: accessToken,
                        paymentStatusToken:
                            current?.paymentStatusToken ??
                            urlPaymentToken ??
                            access.order.paymentStatusToken,
                    };
                    storeLastPublicOrder(merchantSlug, recovered);
                    return recovered;
                });

                const terminalPayment = [
                    "Paid",
                    "Failed",
                    "Cancelled",
                    "Refunded",
                ].includes(access.paymentStatus);
                if (!terminalPayment && attempts < maximumAttempts) {
                    attempts += 1;
                    timeoutId = window.setTimeout(refreshOrderAccess, normalRefreshDelay);
                }
            } catch {
                if (cancelled) return;
                attempts += 1;
                if (attempts < maximumAttempts) {
                    timeoutId = window.setTimeout(refreshOrderAccess, 15_000);
                } else if (recoveringMissingOrder) {
                    setOrderAccessRecoveryFailed(true);
                }
            }
        }

        void refreshOrderAccess();
        return () => {
            cancelled = true;
            if (timeoutId !== null) window.clearTimeout(timeoutId);
        };
    }, [
        merchantSlug,
        mode,
        orderAccessOrderId,
        orderAccessToken,
        digitalRevealToken,
        urlPaymentToken,
        validOrder?.id,
    ]);

    async function copySecureOrderLink() {
        if (!orderAccessToken || typeof window === "undefined") {
            return;
        }

        const url = new URL(window.location.href);
        url.hash = new URLSearchParams({ access: orderAccessToken }).toString();
        const value = url.toString();

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(value);
            } else {
                const textarea = document.createElement("textarea");
                textarea.value = value;
                textarea.style.position = "fixed";
                textarea.style.opacity = "0";
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand("copy");
                textarea.remove();
            }
            setSecureOrderLinkCopied(true);
            window.setTimeout(() => setSecureOrderLinkCopied(false), 2_000);
        } catch {
            // The page still remains the secure recovery location even if clipboard access is blocked.
        }
    }

    async function uploadDigitalBankTransferProof() {
        if (!validOrder || !orderAccessToken || !postOrderPaymentProof || uploadingPaymentProof) {
            return;
        }

        const validationError = paymentProofFileError(postOrderPaymentProof);
        if (validationError) {
            setPostOrderPaymentProofError(
                text(
                    validationError,
                    validationError === "Payment proof image cannot exceed 5 MB"
                        ? "يجب ألا يتجاوز حجم صورة إثبات الدفع 5 ميجابايت."
                        : "يُسمح فقط بصور إثبات الدفع بصيغة JPG أو PNG.",
                ),
            );
            return;
        }

        setUploadingPaymentProof(true);
        setPostOrderPaymentProofError(null);
        setPaymentProofUploadNotice(null);
        try {
            const access = await submitPublicOrderPaymentProof(
                merchantSlug,
                validOrder.id,
                orderAccessToken,
                postOrderPaymentProof,
            );
            setDigitalDeliveries(access.digitalDeliveries);
            const updatedOrder: PublicOrder = {
                ...access.order,
                orderStatus: access.orderStatus,
                paymentStatus: access.paymentStatus,
                orderAccessToken,
                paymentStatusToken:
                    validOrder.paymentStatusToken ??
                    access.order.paymentStatusToken,
            };
            storeLastPublicOrder(merchantSlug, updatedOrder);
            setOrder(updatedOrder);
            setPostOrderPaymentProof(null);
            setPaymentProofUploadNotice(
                text(
                    "Payment proof uploaded. The merchant can now review the transfer. This page will update automatically after approval.",
                    "تم رفع إثبات الدفع. يمكن للتاجر الآن مراجعة التحويل، وستتحدث هذه الصفحة تلقائيًا بعد الموافقة.",
                ),
            );
        } catch (exception) {
            setPostOrderPaymentProofError(
                exception instanceof Error
                    ? exception.message
                    : text(
                          "The payment proof could not be uploaded.",
                          "تعذر رفع إثبات الدفع.",
                      ),
            );
        } finally {
            setUploadingPaymentProof(false);
        }
    }

    async function requestDigitalDeliveryVerification() {
        if (!validOrder || !orderAccessToken || digitalVerificationBusy) return;
        setDigitalVerificationBusy(true);
        setDigitalVerificationError(null);
        try {
            await requestPublicDigitalDeliveryOtp(merchantSlug, validOrder.id, orderAccessToken);
            setDigitalVerificationSent(true);
        } catch (exception) {
            setDigitalVerificationError(exception instanceof Error ? exception.message : text(
                "We could not send a verification code.",
                "تعذر إرسال رمز التحقق.",
            ));
        } finally {
            setDigitalVerificationBusy(false);
        }
    }

    async function verifyDigitalDeliveryVerification() {
        if (!validOrder || !orderAccessToken || digitalVerificationBusy) return;
        setDigitalVerificationBusy(true);
        setDigitalVerificationError(null);
        try {
            const verification = await verifyPublicDigitalDeliveryOtp(
                merchantSlug, validOrder.id, orderAccessToken, digitalVerificationCode,
            );
            const access = await getPublicOrderAccess(
                merchantSlug, validOrder.id, orderAccessToken, verification.revealToken,
            );
            setDigitalRevealToken(verification.revealToken);
            setDigitalDeliveries(access.digitalDeliveries);
            setDigitalVerificationCode("");
        } catch (exception) {
            setDigitalVerificationError(exception instanceof Error ? exception.message : text(
                "The verification code could not be confirmed.",
                "تعذر تأكيد رمز التحقق.",
            ));
        } finally {
            setDigitalVerificationBusy(false);
        }
    }

    if (
        mode === "public" &&
        !validOrder &&
        orderAccessToken &&
        orderAccessOrderId &&
        !orderAccessRecoveryFailed
    ) {
        return (
            <main className="sf-success-page">
                <div className="sf-success-card">
                    <div className="sf-success-icon">
                        <LoaderCircle className="animate-spin" size={30} />
                    </div>
                    <p className="sf-eyebrow">
                        <span />
                        {text("Loading order", "جاري تحميل الطلب")}
                    </p>
                    <h1>{text("Opening your receipt...", "جاري فتح الإيصال...")}</h1>
                    <p>
                        {text(
                            "Your secure order link is being verified.",
                            "يتم التحقق من رابط الطلب الآمن.",
                        )}
                    </p>
                </div>
            </main>
        );
    }

    if (mode === "public" && !validOrder) {
        return (
            <main className="sf-success-page">
                <div className="sf-success-card">
                    <div className="sf-success-icon">
                        <ShieldCheck size={30} />
                    </div>
                    <p className="sf-eyebrow">
                        <span />
                        {text("Order unavailable", "الطلب غير متاح")}
                    </p>
                    <h1>{text("No recent order was found.", "لم يتم العثور على طلب حديث.")}</h1>
                    <p>
                        {text(
                            "Return to the store and place an order from your cart.",
                            "ارجع إلى المتجر وأنشئ طلبًا من سلة التسوق.",
                        )}
                    </p>
                    <button
                        type="button"
                        className="sf-button sf-button--primary"
                        onClick={() => navigateTo("/products")}
                    >
                        {text("Browse products", "تصفح المنتجات")}
                        <ArrowRight size={16} />
                    </button>
                </div>
            </main>
        );
    }

    const whatsappPhone = normalizeWhatsAppPhone(merchantPhone);

    function sendOrderToWhatsApp(orderToSend: PublicOrder) {
        if (!whatsappPhone) {
            window.alert(
                text(
                    "The merchant WhatsApp number is not configured.",
                    "رقم واتساب الخاص بالتاجر غير مُعد.",
                ),
            );
            return;
        }

        const message = arabicWhatsAppOrderMessage(orderToSend);
        const whatsappUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`;
        const opened = window.open(
            whatsappUrl,
            "_blank",
            "noopener,noreferrer",
        );

        if (!opened) {
            window.location.assign(whatsappUrl);
        }
    }

    if (validOrder) {
        const bankTransferOrder =
            isBankTransferPaymentMethod(validOrder.paymentMethod) ||
            validOrder.paymentStatus === "AwaitingReview";
        const ezonePayOrder =
            isEzonePayPaymentMethod(validOrder.paymentMethod);
        const paymentPaid = validOrder.paymentStatus === "Paid";
        const digitalItems = validOrder.items.filter(
            (item) => item.productType === "Digital",
        );
        const hasDigitalItems = digitalItems.length > 0;
        const hasPhysicalItems = validOrder.items.some(
            (item) => item.productType !== "Digital",
        );
        const paymentFailed = [
            "Failed",
            "Cancelled",
            "Refunded",
        ].includes(validOrder.paymentStatus);
        const digitalDeliveriesByProduct = new Map(
            digitalDeliveries.map((delivery) => [delivery.productId, delivery]),
        );
        const effectiveOrderStatus =
            paymentPaid && hasDigitalItems && !hasPhysicalItems
                ? "Completed"
                : validOrder.orderStatus;

        const confirmationText = bankTransferOrder
            ? paymentPaid
                ? text(
                      hasDigitalItems && !hasPhysicalItems
                          ? "Your bank transfer was approved. Your digital codes are ready below."
                          : hasDigitalItems
                            ? "Your bank transfer was approved. Your digital codes are ready and the physical items will continue through delivery."
                            : "Your bank transfer was approved and the order can now be prepared.",
                      hasDigitalItems && !hasPhysicalItems
                          ? "تم اعتماد التحويل المصرفي. أكوادك الرقمية جاهزة أدناه."
                          : hasDigitalItems
                            ? "تم اعتماد التحويل المصرفي. أكوادك الرقمية جاهزة، وستستمر المنتجات المادية في مسار التوصيل."
                            : "تم اعتماد التحويل المصرفي ويمكن الآن تجهيز الطلب.",
                  )
                : hasDigitalItems
                  ? validOrder.paymentProofSubmitted
                      ? text(
                            "Your payment receipt was submitted and is waiting for merchant approval. Keep this page open or revisit your secure order link; your code will appear here after approval.",
                            "تم إرسال إيصال الدفع وهو بانتظار موافقة التاجر. أبقِ هذه الصفحة مفتوحة أو عد إلى رابط الطلب الآمن، وسيظهر الكود هنا بعد الموافقة.",
                        )
                      : text(
                            "Your order was created. Upload the successful bank transfer receipt below so the merchant can approve the payment and release your digital code.",
                            "تم إنشاء طلبك. ارفع إيصال التحويل المصرفي الناجح أدناه حتى يتمكن التاجر من اعتماد الدفع وإتاحة الكود الرقمي.",
                        )
                  : text(
                        "Transfer the product total only. The merchant will verify the transfer before preparing the order. Delivery is paid separately in cash when the order arrives.",
                        "حوّل قيمة المنتجات فقط. سيتحقق التاجر من التحويل قبل تجهيز الطلب. تُدفع رسوم التوصيل بشكل منفصل نقدًا عند الاستلام.",
                    )
            : ezonePayOrder
              ? paymentPaid
                  ? text(
                        hasDigitalItems && !hasPhysicalItems
                            ? "Your card payment was confirmed. Your digital order is complete."
                            : hasDigitalItems
                              ? "Your card payment was confirmed. Your digital products are ready and the physical items will continue through delivery."
                              : "Your card payment was confirmed. The delivery fee remains payable in cash when the order arrives.",
                        hasDigitalItems && !hasPhysicalItems
                            ? "تم تأكيد الدفع بالبطاقة واكتمل طلبك الرقمي."
                            : hasDigitalItems
                              ? "تم تأكيد الدفع بالبطاقة. منتجاتك الرقمية جاهزة، وستستمر المنتجات المادية في مسار التوصيل."
                              : "تم تأكيد دفع قيمة المنتجات بالبطاقة. تبقى رسوم التوصيل مستحقة نقدًا عند استلام الطلب.",
                    )
                  : paymentFailed
                    ? text(
                          "The card payment was not completed. This order will not be prepared unless the payment is resolved.",
                          "لم يكتمل الدفع بالبطاقة. لن يتم تجهيز الطلب ما لم تتم معالجة الدفع.",
                      )
                    : text(
                          hasDigitalItems && !hasPhysicalItems
                              ? "We are confirming your card payment. Your secure digital delivery is already prepared below and the codes will unlock after confirmation."
                              : "We are confirming your card payment. Do not pay again while this check is in progress. Delivery will be paid in cash.",
                          hasDigitalItems && !hasPhysicalItems
                              ? "جارٍ تأكيد الدفع بالبطاقة. قسم التسليم الرقمي جاهز أدناه، وستصبح الأكواد قابلة للإظهار بعد التأكيد."
                              : "جارٍ تأكيد دفع قيمة المنتجات بالبطاقة. لا تدفع مرة أخرى أثناء التحقق. ستُدفع رسوم التوصيل نقدًا.",
                      )
              : text(
                    "Your order was created. The product total and delivery fee are payable in cash when the order arrives.",
                    "تم إنشاء طلبك. تُدفع قيمة المنتجات ورسوم التوصيل نقدًا عند استلام الطلب.",
                );

        const successTitle = ezonePayOrder && !paymentPaid
            ? text("Confirming your payment", "جارٍ تأكيد الدفع")
            : paymentFailed
              ? text("Payment needs attention", "الدفع يحتاج إلى مراجعة")
              : hasDigitalItems && !hasPhysicalItems && paymentPaid
                ? text("Your order is complete", "اكتمل طلبك")
                : text("Thank you for your order", "شكرًا لطلبك");

        const paymentStatusLabel = locale === "ar"
            ? validOrder.paymentStatus === "AwaitingReview"
                ? "بانتظار المراجعة"
                : validOrder.paymentStatus === "Paid"
                  ? "مدفوع"
                  : validOrder.paymentStatus === "Failed"
                    ? "فشل"
                    : validOrder.paymentStatus === "Cancelled"
                      ? "ملغي"
                      : "قيد الانتظار"
            : validOrder.paymentStatus;

        return (
            <main className="sf-success-page">
                <div className="sf-success-card sf-success-card--order">
                    <header className="sf-success-hero">
                        <div
                            className={[
                                "sf-success-icon",
                                paymentFailed ? "sf-success-icon--warning" : "",
                                ezonePayOrder && !paymentPaid && !paymentFailed
                                    ? "sf-success-icon--pending"
                                    : "",
                            ].filter(Boolean).join(" ")}
                        >
                            {ezonePayOrder && !paymentPaid && !paymentFailed ? (
                                <LoaderCircle className="sf-spin" size={28} />
                            ) : paymentFailed ? (
                                <ShieldCheck size={28} />
                            ) : (
                                <Check size={28} />
                            )}
                        </div>
                        <div className="sf-success-hero__copy">
                            <p className="sf-eyebrow">
                                <span />
                                {text("Order received", "تم استلام الطلب")}
                            </p>
                            <h1>{successTitle}</h1>
                            <p>{confirmationText}</p>
                        </div>
                    </header>

                    <div className="sf-success-statusbar">
                        <span
                            className={[
                                "sf-success-status",
                                paymentPaid
                                    ? "sf-success-status--paid"
                                    : paymentFailed
                                      ? "sf-success-status--failed"
                                      : "sf-success-status--pending",
                            ].join(" ")}
                        >
                            <ShieldCheck size={15} />
                            {paymentPaid
                                ? text("Payment confirmed", "تم تأكيد الدفع")
                                : paymentFailed
                                  ? text("Payment failed", "فشل الدفع")
                                  : bankTransferOrder
                                    ? validOrder.paymentProofSubmitted
                                        ? text("Awaiting merchant approval", "بانتظار موافقة التاجر")
                                        : text("Payment proof required", "إثبات الدفع مطلوب")
                                    : text("Payment is being confirmed", "جارٍ تأكيد الدفع")}
                        </span>
                        <span className="sf-success-order-number">
                            {text("Order", "الطلب")} #{validOrder.id}
                        </span>
                    </div>

                    {checkingPayment && ezonePayOrder && !paymentPaid && (
                        <div className="sf-success-progress">
                            <LoaderCircle className="sf-spin" size={16} />
                            <span>{text("Checking card payment...", "جارٍ التحقق من الدفع بالبطاقة...")}</span>
                        </div>
                    )}
                    {paymentCheckError && (
                        <div className="sf-checkout-error">
                            {paymentCheckError}
                        </div>
                    )}

                    <section className="sf-success-summary" aria-label={text("Order summary", "ملخص الطلب")}>
                        <div className="sf-success-summary__heading">
                            <div>
                                <span>{text("Order summary", "ملخص الطلب")}</span>
                                <strong>{text("Keep your order reference for support.", "احتفظ بمرجع الطلب عند التواصل مع الدعم.")}</strong>
                            </div>
                            <span className="sf-success-payment-state">{paymentStatusLabel}</span>
                        </div>
                        <div className="sf-success-summary__grid">
                            <div className="sf-success-metric">
                                <span>{text("Products total", "قيمة المنتجات")}</span>
                                <strong><bdi dir="ltr">{formatStorefrontMoney(validOrder.subtotal, validOrder.currency)}</bdi></strong>
                            </div>
                            <div className="sf-success-metric">
                                <span>{text("Delivery", "التوصيل")}</span>
                                <strong>
                                    {validOrder.shippingAmount > 0 ? (
                                        <bdi dir="ltr">{formatStorefrontMoney(validOrder.shippingAmount, validOrder.currency)}</bdi>
                                    ) : (
                                        text("No delivery fee", "لا توجد رسوم توصيل")
                                    )}
                                </strong>
                                {validOrder.cashDueOnDelivery > 0 && (
                                    <small>{text("Cash on delivery", "الدفع نقدًا عند الاستلام")}</small>
                                )}
                            </div>
                            <div className="sf-success-metric sf-success-metric--total">
                                <span>{text("Order total", "إجمالي الطلب")}</span>
                                <strong><bdi dir="ltr">{formatStorefrontMoney(validOrder.totalAmount, validOrder.currency)}</bdi></strong>
                            </div>
                        </div>
                    </section>

                    {bankTransferOrder && !paymentPaid && (
                        <section className="sf-post-order-proof">
                            <div className="sf-post-order-proof__heading">
                                <ImageUp size={19} />
                                <div>
                                    <strong>{text("Bank transfer payment proof", "إثبات دفع التحويل المصرفي")}</strong>
                                    <p>
                                        {validOrder.paymentProofSubmitted
                                            ? text(
                                                  "Your payment proof was submitted. The merchant will verify the transfer before releasing your order. This page refreshes automatically after approval.",
                                                  "تم إرسال إثبات الدفع. سيتحقق التاجر من التحويل قبل إتاحة الكود، وستتحدث هذه الصفحة تلقائيًا بعد الموافقة.",
                                              )
                                            : text(
                                                  "Upload an image showing the successful transfer. The merchant cannot approve this bank-transfer order until a payment proof is attached.",
                                                  "ارفع صورة توضح نجاح التحويل. لا يمكن للتاجر اعتماد طلب رقمي مدفوع بتحويل مصرفي قبل إرفاق إثبات الدفع.",
                                              )}
                                    </p>
                                </div>
                            </div>

                            {validOrder.paymentProofSubmitted ? (
                                <div className="sf-post-order-proof__submitted">
                                    <CheckCircle2 size={17} />
                                    <span>{text("Payment proof submitted, awaiting merchant approval", "تم إرسال إثبات الدفع، بانتظار موافقة التاجر")}</span>
                                </div>
                            ) : (
                                <div className="sf-post-order-proof__form">
                                    <label>
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png"
                                            disabled={uploadingPaymentProof}
                                            onChange={(event) => {
                                                const file = event.target.files?.[0] ?? null;
                                                const validationError = paymentProofFileError(file);
                                                setPostOrderPaymentProof(validationError ? null : file);
                                                setPostOrderPaymentProofError(
                                                    validationError
                                                        ? text(
                                                              validationError,
                                                              validationError === "Payment proof image cannot exceed 5 MB"
                                                                  ? "يجب ألا يتجاوز حجم صورة إثبات الدفع 5 ميجابايت."
                                                                  : "يُسمح فقط بصور إثبات الدفع بصيغة JPG أو PNG.",
                                                          )
                                                        : null,
                                                );
                                            }}
                                        />
                                        <ImageUp size={17} />
                                        <span>
                                            {postOrderPaymentProof
                                                ? postOrderPaymentProof.name
                                                : text("Choose receipt image", "اختر صورة الإيصال")}
                                        </span>
                                    </label>
                                    <button
                                        type="button"
                                        className="sf-button sf-button--secondary"
                                        disabled={!postOrderPaymentProof || uploadingPaymentProof}
                                        onClick={() => void uploadDigitalBankTransferProof()}
                                    >
                                        {uploadingPaymentProof ? (
                                            <LoaderCircle size={16} className="sf-spin" />
                                        ) : (
                                            <ImageUp size={16} />
                                        )}
                                        {uploadingPaymentProof
                                            ? text("Uploading...", "جارٍ الرفع...")
                                            : text("Upload payment proof", "رفع إثبات الدفع")}
                                    </button>
                                    <small>{text("JPG or PNG, maximum 5 MB", "JPG أو PNG، بحد أقصى 5 ميجابايت")}</small>
                                </div>
                            )}

                            {orderAccessToken && (
                                <div className="sf-post-order-proof__secure-link">
                                    <div>
                                        <strong>{text("Keep your secure order link", "احتفظ برابط طلبك الآمن")}</strong>
                                        <span>
                                            {text(
                                                "You can reopen this link later. After the merchant approves the transfer, your digital code will be available here.",
                                                "يمكنك فتح هذا الرابط لاحقًا. بعد اعتماد التاجر للتحويل، سيصبح الكود الرقمي متاحًا هنا.",
                                            )}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => void copySecureOrderLink()}
                                    >
                                        <Copy size={15} />
                                        {secureOrderLinkCopied
                                            ? text("Link copied", "تم نسخ الرابط")
                                            : text("Copy secure link", "نسخ الرابط الآمن")}
                                    </button>
                                </div>
                            )}

                            {postOrderPaymentProofError && (
                                <div className="sf-checkout-error">{postOrderPaymentProofError}</div>
                            )}
                            {paymentProofUploadNotice && (
                                <div className="sf-post-order-proof__notice">{paymentProofUploadNotice}</div>
                            )}
                        </section>
                    )}

                    {hasDigitalItems && (
                        <section className="sf-digital-delivery">
                            <div className="sf-digital-delivery__heading">
                                <LockKeyhole size={19} />
                                <div>
                                    <strong>{text("Secure digital delivery", "تسليم رقمي آمن")}</strong>
                                    <p>
                                        {paymentPaid
                                            ? text(
                                                  "Your codes are ready. Codes stay hidden until you choose to reveal them.",
                                                  "أكوادك جاهزة. تبقى الأكواد مخفية حتى تختار إظهارها.",
                                              )
                                            : text(
                                                  "This section is ready now. Your codes will become available after payment confirmation.",
                                                  "هذا القسم جاهز الآن. ستصبح الأكواد متاحة بعد تأكيد الدفع.",
                                              )}
                                    </p>
                                </div>
                            </div>

                            {paymentPaid && digitalDeliveries.length === 0 && (
                                <div className="sf-digital-verification">
                                    <strong>{text("Verify your email to reveal your codes", "تحقق من بريدك الإلكتروني لإظهار الأكواد")}</strong>
                                    <p>{text(
                                        "We will send a one-time code to the email address used for this order. The code is never shown in the email link.",
                                        "سنرسل رمزًا لمرة واحدة إلى البريد الإلكتروني المستخدم في هذا الطلب. لا يظهر الكود في رابط البريد الإلكتروني.",
                                    )}</p>
                                    {!digitalVerificationSent ? (
                                        <button
                                            type="button"
                                            className="sf-button sf-button--secondary"
                                            disabled={digitalVerificationBusy || !orderAccessToken}
                                            onClick={() => void requestDigitalDeliveryVerification()}
                                        >
                                            {digitalVerificationBusy ? <LoaderCircle size={16} className="sf-spin" /> : <ShieldCheck size={16} />}
                                            {text("Email me a verification code", "أرسل رمز التحقق إلى بريدي")}
                                        </button>
                                    ) : (
                                        <>
                                            <label>
                                                <span>{text("Six-digit verification code", "رمز التحقق المكوّن من ستة أرقام")}</span>
                                                <input
                                                    inputMode="numeric"
                                                    autoComplete="one-time-code"
                                                    maxLength={6}
                                                    value={digitalVerificationCode}
                                                    onChange={(event) => setDigitalVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                                                    placeholder={text("Enter code", "أدخل الرمز")}
                                                />
                                            </label>
                                            <button
                                                type="button"
                                                className="sf-button sf-button--secondary"
                                                disabled={digitalVerificationBusy || digitalVerificationCode.length !== 6}
                                                onClick={() => void verifyDigitalDeliveryVerification()}
                                            >
                                                {digitalVerificationBusy ? <LoaderCircle size={16} className="sf-spin" /> : <LockKeyhole size={16} />}
                                                {text("Verify and reveal codes", "تحقق وأظهر الأكواد")}
                                            </button>
                                            <button
                                                type="button"
                                                className="sf-button sf-button--ghost"
                                                disabled={digitalVerificationBusy}
                                                onClick={() => void requestDigitalDeliveryVerification()}
                                            >
                                                {text("Send another code", "إرسال رمز آخر")}
                                            </button>
                                        </>
                                    )}
                                    {digitalVerificationError && <div className="sf-checkout-error">{digitalVerificationError}</div>}
                                </div>
                            )}

                            <div className="sf-digital-delivery__products">
                                {digitalItems.map((item) => {
                                    const delivery = digitalDeliveriesByProduct.get(item.productId);
                                    const instructions = delivery?.instructions ?? item.digitalInstructions;

                                    return (
                                        <article key={item.productId} className="sf-digital-delivery__product">
                                            <div className="sf-digital-delivery__product-heading">
                                                <div>
                                                    <h3>{item.productName}</h3>
                                                    <span>
                                                        {text(
                                                            `${item.quantity} ${item.quantity === 1 ? "code" : "codes"}`,
                                                            `${item.quantity} ${item.quantity === 1 ? "كود" : "أكواد"}`,
                                                        )}
                                                    </span>
                                                </div>
                                                <span className={paymentPaid ? "is-ready" : "is-waiting"}>
                                                    {paymentPaid
                                                        ? delivery?.codes?.length
                                                            ? text("Ready", "جاهز")
                                                            : text("Preparing", "جارٍ التجهيز")
                                                        : text("Waiting for payment", "بانتظار الدفع")}
                                                </span>
                                            </div>

                                            <div className="sf-digital-delivery__codes">
                                                {Array.from({ length: item.quantity }, (_, index) => {
                                                    const code = delivery?.codes?.[index] ?? null;
                                                    const revealKey = `${item.productId}:${index}`;
                                                    const revealed = Boolean(revealedDigitalCodes[revealKey]);

                                                    return (
                                                        <div key={revealKey} className="sf-digital-code">
                                                            <div className={[
                                                                "sf-digital-code__value",
                                                                code && revealed ? "is-revealed" : "is-hidden",
                                                            ].join(" ")}>
                                                                {code ? (
                                                                    revealed ? (
                                                                        <code dir="ltr">{code}</code>
                                                                    ) : (
                                                                        <span aria-label={text("Code hidden", "الكود مخفي")}>••••••••••••••••</span>
                                                                    )
                                                                ) : (
                                                                    <span className="sf-digital-code__loading">
                                                                        {paymentPaid ? (
                                                                            <>
                                                                                <LoaderCircle className="sf-spin" size={14} />
                                                                                {text("Preparing code...", "جارٍ تجهيز الكود...")}
                                                                            </>
                                                                        ) : (
                                                                            <>
                                                                                <LockKeyhole size={14} />
                                                                                {text("Available after payment confirmation", "سيكون متاحًا بعد تأكيد الدفع")}
                                                                            </>
                                                                        )}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {code && (
                                                                <div className="sf-digital-code__actions">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setRevealedDigitalCodes((current) => ({
                                                                                ...current,
                                                                                [revealKey]: !revealed,
                                                                            }))
                                                                        }
                                                                    >
                                                                        {revealed ? <EyeOff size={15} /> : <Eye size={15} />}
                                                                        {revealed
                                                                            ? text("Hide code", "إخفاء الكود")
                                                                            : text("Show code", "إظهار الكود")}
                                                                    </button>
                                                                    {revealed && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                void navigator.clipboard?.writeText(code).then(() => {
                                                                                    setCopiedDigitalCode(code);
                                                                                    window.setTimeout(() => setCopiedDigitalCode(null), 1_500);
                                                                                });
                                                                            }}
                                                                        >
                                                                            <Copy size={15} />
                                                                            {copiedDigitalCode === code
                                                                                ? text("Copied", "تم النسخ")
                                                                                : text("Copy", "نسخ")}
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {instructions && (
                                                <div className="sf-digital-delivery__instructions">
                                                    <strong>{text("Redemption instructions", "تعليمات الاستخدام")}</strong>
                                                    <p>{instructions}</p>
                                                </div>
                                            )}
                                        </article>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    <div className="sf-success-actions">
                        {orderAccessToken && (
                            <button
                                type="button"
                                className="sf-button sf-button--secondary"
                                onClick={() => void copySecureOrderLink()}
                            >
                                <Copy size={16} />
                                {secureOrderLinkCopied
                                    ? text("Secure link copied", "تم نسخ الرابط الآمن")
                                    : text("Copy secure order link", "نسخ رابط الطلب الآمن")}
                            </button>
                        )}
                        <button
                            type="button"
                            className="sf-button sf-button--primary"
                            onClick={() => navigateTo("/products")}
                        >
                            {text("Continue shopping", "متابعة التسوق")}
                            <ArrowRight size={16} />
                        </button>
                        <button
                            type="button"
                            className="sf-button sf-button--secondary"
                            onClick={() => {
                                const opened = printOrderReceipt(
                                    {
                                        storeName: merchantName,
                                        orderId: validOrder.id,
                                        createdAt: validOrder.createdAt,
                                        customerName: validOrder.customerName,
                                        customerEmail: validOrder.customerEmail,
                                        customerPhone: validOrder.customerPhone,
                                        items: validOrder.items.map((item) => ({
                                            name: item.productName,
                                            quantity: item.quantity,
                                            unitPrice: item.unitPrice,
                                            lineTotal: item.lineTotal,
                                        })),
                                        subtotal: validOrder.subtotal,
                                        shippingAmount: validOrder.shippingAmount,
                                        totalAmount: validOrder.totalAmount,
                                        amountDueNow: validOrder.amountDueNow,
                                        cashDueOnDelivery: validOrder.cashDueOnDelivery,
                                        currency: validOrder.currency,
                                        paymentMethod: validOrder.paymentMethod,
                                        paymentStatus: validOrder.paymentStatus,
                                        orderStatus: effectiveOrderStatus,
                                        destinationCity: validOrder.destinationCity,
                                        destinationArea: validOrder.destinationArea,
                                        destinationAddress: validOrder.destinationAddress,
                                        notes: validOrder.notes,
                                    },
                                    locale,
                                );

                                if (!opened) {
                                    window.alert(
                                        text(
                                            "Allow pop-ups to print or save the receipt.",
                                            "اسمح بالنوافذ المنبثقة لطباعة الإيصال أو حفظه.",
                                        ),
                                    );
                                }
                            }}
                        >
                            <Printer size={16} />
                            {paymentPaid
                                ? text("Download paid receipt", "تنزيل إيصال الدفع")
                                : text("Download / print receipt", "تنزيل / طباعة الإيصال")}
                        </button>
                        <button
                            type="button"
                            className="sf-button sf-button--whatsapp"
                            onClick={() => sendOrderToWhatsApp(validOrder)}
                            title={
                                whatsappPhone
                                    ? text(
                                          "Open WhatsApp with the order details ready to send.",
                                          "افتح واتساب مع تفاصيل الطلب جاهزة للإرسال.",
                                      )
                                    : text(
                                          "Add the merchant phone number to the storefront contact settings first.",
                                          "أضف رقم هاتف التاجر إلى إعدادات تواصل المتجر أولًا.",
                                      )
                            }
                        >
                            <MessageCircle size={17} />
                            {text("Send via WhatsApp", "إرسال عبر واتساب")}
                        </button>
                    </div>
                    {whatsappPhone && (
                        <p className="sf-whatsapp-target">
                            {text(
                                `WhatsApp recipient: +${whatsappPhone}`,
                                `سيتم الإرسال إلى رقم واتساب: +${whatsappPhone}`,
                            )}
                        </p>
                    )}
                </div>
            </main>
        );
    }

    return (
        <main className="sf-success-page">
            <div className="sf-success-card">
                <div className="sf-success-icon">
                    <Check size={30} />
                </div>
                <p className="sf-eyebrow">
                    <span />
                    Preview complete
                </p>
                <h1>Checkout preview finished.</h1>
                <p>
                    Preview mode does not create a customer or order in the backend.
                </p>
                <div className="sf-success-reference">
                    <Sparkles size={17} />
                    Preview order #STORE-2048
                </div>
                <button
                    type="button"
                    className="sf-button sf-button--primary"
                    onClick={() => navigateTo("/products")}
                >
                    Continue shopping
                    <ArrowRight size={16} />
                </button>
            </div>
        </main>
    );
}

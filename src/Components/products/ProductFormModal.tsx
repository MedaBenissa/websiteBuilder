import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type FormEvent,
} from "react";

import {
    ArrowLeft,
    ArrowRight,
    ImagePlus,
    Package,
    Trash2,
    X,
} from "lucide-react";

import type {
    Product,
    ProductColor,
    ProductStatus,
    ProductType,
} from "../../services/productApi";

import {
    useI18n,
} from "../../i18n/I18nProvider";

import {
    processProductImage,
    PRODUCT_IMAGE_TARGET_HEIGHT,
    PRODUCT_IMAGE_TARGET_WIDTH,
} from "../../utils/productImageProcessing";

export interface ProductFormValues {
    name: string;
    categoryName: string;
    description: string;
    price: number;
    unitCost: number | null;
    stockQuantity: number;
    widthCM: number;
    heightCM: number;
    lengthCM: number;
    fragile: boolean;
    allowInspection: boolean;
    allowTesting: boolean;
    featured: boolean;
    imageFiles: File[];
    pendingImageFiles: Array<{
        id: string;
        file: File;
    }>;
    productStatus?: ProductStatus;
    productType: ProductType;
    digitalDeliveryType: "Code" | null;
    digitalInstructions: string | null;
    digitalCodes: string[];
    replaceAvailableDigitalCodes: boolean;
    colors: ProductColor[];
}

export const PENDING_COLOR_IMAGE_PREFIX =
    "pending-product-image:";

interface ProductFormModalProps {
    mode: "create" | "edit";
    product?: Product | null;
    currencyCode: string;
    categories: string[];
    suggestedCategories: string[];
    saving: boolean;
    error: string | null;
    onClose: () => void;
    onSubmit: (
        values: ProductFormValues,
    ) => Promise<void>;
    onRemoveSavedImage?: (
        imageUrl: string,
        colors: ProductColor[],
    ) => Promise<string[]>;
}


const MAX_PHYSICAL_PRODUCT_IMAGES = 10;
const MAX_DIGITAL_PRODUCT_IMAGES = 2;

function nextColorKey(colors: readonly ProductColor[]): string {
    const existing = new Set(
        colors.map((color) => color.hex),
    );

    for (let value = 1; value <= 0xffffff; value += 1) {
        const candidate = `#${value
            .toString(16)
            .padStart(6, "0")
            .toUpperCase()}`;
        if (!existing.has(candidate)) {
            return candidate;
        }
    }

    throw new Error("Could not create a color option");
}

interface PendingProductImage {
    id: string;
    file: File;
    previewUrl: string;
}

function formatCurrency(
    value: number,
    currencyCode: string,
): string {
    try {
        return new Intl.NumberFormat(
            "en-US",
            {
                style: "currency",
                currency: currencyCode,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            },
        ).format(value);
    } catch {
        return `${value.toFixed(2)} ${currencyCode}`;
    }
}

export default function ProductFormModal({
    mode,
    product,
    currencyCode,
    categories,
    suggestedCategories,
    saving,
    error,
    onClose,
    onSubmit,
    onRemoveSavedImage,
}: ProductFormModalProps) {
    const { t } = useI18n();

    const existingCategoryKeys = new Set(
        categories.map((category) => category.trim().toLocaleLowerCase()),
    );
    const visibleSuggestions = suggestedCategories.filter(
        (category) => !existingCategoryKeys.has(category.toLocaleLowerCase()),
    );

    /*
     * Input state stays as strings because browser
     * input values are always strings. They are
     * converted into numbers only when submitting.
     */
    const [name, setName] =
        useState("");

    const [categoryName, setCategoryName] =
        useState("");

    const [description, setDescription] =
        useState("");

    const [productType, setProductType] =
        useState<ProductType>("Physical");

    const [digitalInstructions, setDigitalInstructions] =
        useState("");

    const [digitalCodesText, setDigitalCodesText] =
        useState("");

    const [replaceAvailableDigitalCodes, setReplaceAvailableDigitalCodes] =
        useState(false);

    const [price, setPrice] =
        useState("");

    const [unitCost, setUnitCost] =
        useState("");

    const [stockQuantity, setStockQuantity] =
        useState("0");
    const [colors, setColors] = useState<ProductColor[]>([]);

    const [widthCM, setWidthCM] =
        useState("10");

    const [heightCM, setHeightCM] =
        useState("10");

    const [lengthCM, setLengthCM] =
        useState("10");

    const [fragile, setFragile] =
        useState(false);

    const [allowInspection, setAllowInspection] =
        useState(false);

    const [allowTesting, setAllowTesting] =
        useState(false);

    const [productStatus, setProductStatus] =
        useState<ProductStatus>("Draft");

    const [featured, setFeatured] =
        useState(false);

    const [pendingImages, setPendingImages] =
        useState<PendingProductImage[]>([]);

    const [savedImages, setSavedImages] =
        useState<string[]>([]);

    const [removingImageUrl, setRemovingImageUrl] =
        useState<string | null>(null);

    const [processingImages, setProcessingImages] =
        useState(false);

    const pendingImagesRef =
        useRef<PendingProductImage[]>([]);

    const [validationError, setValidationError] =
        useState<string | null>(null);

    useEffect(() => {
        pendingImagesRef.current =
            pendingImages;
    }, [pendingImages]);

    useEffect(() => {
        return () => {
            for (
                const image of
                pendingImagesRef.current
            ) {
                URL.revokeObjectURL(
                    image.previewUrl,
                );
            }
        };
    }, []);

    useEffect(() => {
        for (
            const image of
            pendingImagesRef.current
        ) {
            URL.revokeObjectURL(
                image.previewUrl,
            );
        }

        pendingImagesRef.current = [];
        setPendingImages([]);
        setSavedImages(product?.images ?? []);
        setRemovingImageUrl(null);

        setName(product?.name ?? "");
        setCategoryName(product?.category?.name ?? "");

        setDescription(
            product?.description ?? "",
        );

        setProductType(product?.productType ?? "Physical");
        setDigitalInstructions(product?.digitalInstructions ?? "");
        setDigitalCodesText("");
        setReplaceAvailableDigitalCodes(false);

        setPrice(
            product
                ? product.price.toFixed(2)
                : "",
        );

        setUnitCost(
            product?.unitCost?.toFixed(2) ??
                "",
        );

        setStockQuantity(
            product
                ? product.stockQuantity.toString()
                : "0",
        );
        setColors(product?.colors ?? []);

        setWidthCM(
            product?.widthCM?.toString() ?? "10",
        );

        setHeightCM(
            product?.heightCM?.toString() ?? "10",
        );

        setLengthCM(
            product?.lengthCM?.toString() ?? "10",
        );

        setFragile(product?.fragile ?? false);
        setAllowInspection(product?.allowInspection ?? false);
        setAllowTesting(product?.allowTesting ?? false);

        setProductStatus(
            product?.productStatus ?? "Draft",
        );

        setFeatured(product?.featured ?? false);

        setValidationError(null);
    }, [product, mode]);

    const existingImages = savedImages;

    const totalImageCount =
        existingImages.length +
        pendingImages.length;

    const maximumImages = productType === "Digital"
        ? MAX_DIGITAL_PRODUCT_IMAGES
        : MAX_PHYSICAL_PRODUCT_IMAGES;

    async function handleImageSelection(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        const selectedFiles =
            Array.from(
                event.target.files ?? [],
            );

        /*
         * Reset the input so selecting the same file
         * again after removal still triggers onChange.
         */
        event.target.value = "";

        if (selectedFiles.length === 0) {
            return;
        }

        const availableSlots =
            maximumImages -
            totalImageCount;

        if (
            selectedFiles.length >
            availableSlots
        ) {
            setValidationError(
                `You can add ${Math.max(
                    availableSlots,
                    0,
                )} more image${
                    availableSlots === 1
                        ? ""
                        : "s"
                }.`,
            );
            return;
        }

        setProcessingImages(true);
        setValidationError(null);

        try {
            const optimizedFiles: File[] = [];

            /*
             * Process sequentially so selecting several
             * large photos does not decode all of them
             * into browser memory at the same time.
             */
            for (const file of selectedFiles) {
                optimizedFiles.push(
                    await processProductImage(file),
                );
            }

            const additions =
                optimizedFiles.map(
                    (file) => ({
                        id:
                            crypto.randomUUID(),
                        file,
                        previewUrl:
                            URL.createObjectURL(
                                file,
                            ),
                    }),
                );

            setPendingImages(
                (current) => [
                    ...current,
                    ...additions,
                ],
            );
        } catch (caughtError) {
            setValidationError(
                caughtError instanceof Error
                    ? caughtError.message
                    : "The selected images could not be processed.",
            );
        } finally {
            setProcessingImages(false);
        }
    }

    function removePendingImage(
        imageId: string,
    ) {
        setPendingImages((current) => {
            const removed =
                current.find(
                    (image) =>
                        image.id === imageId,
                );

            if (removed) {
                URL.revokeObjectURL(
                    removed.previewUrl,
                );
            }

            return current.filter(
                (image) =>
                    image.id !== imageId,
            );
        });
    }

    function movePendingImage(
        index: number,
        direction: -1 | 1,
    ) {
        setPendingImages((current) => {
            const targetIndex =
                index + direction;

            if (
                targetIndex < 0 ||
                targetIndex >=
                    current.length
            ) {
                return current;
            }

            const reordered =
                [...current];

            [
                reordered[index],
                reordered[targetIndex],
            ] = [
                reordered[targetIndex],
                reordered[index],
            ];

            return reordered;
        });
    }

    async function removeSavedImage(imageUrl: string) {
        if (!onRemoveSavedImage) {
            return;
        }

        setRemovingImageUrl(imageUrl);
        setValidationError(null);

        try {
            const remainingImages = await onRemoveSavedImage(
                imageUrl,
                colors,
            );
            setSavedImages(remainingImages);
        } catch (caughtError) {
            setValidationError(
                caughtError instanceof Error
                    ? t(caughtError.message)
                    : t("Could not remove the product image."),
            );
        } finally {
            setRemovingImageUrl(null);
        }
    }

    const parsedPrice =
        price.trim() === ""
            ? null
            : Number(price);

    const parsedUnitCost =
        unitCost.trim() === ""
            ? null
            : Number(unitCost);

    const unitProfit =
        parsedPrice !== null &&
        Number.isFinite(parsedPrice) &&
        parsedUnitCost !== null &&
        Number.isFinite(parsedUnitCost)
            ? parsedPrice - parsedUnitCost
            : null;

    const marginPercentage =
        unitProfit !== null &&
        parsedPrice !== null &&
        parsedPrice > 0
            ? (unitProfit / parsedPrice) *
              100
            : null;

    const colorStockTotal = colors.reduce(
        (total, color) => total + color.stockQuantity,
        0,
    );
    const variantPriceRange = colors.length === 0
        ? null
        : {
            minimum: Math.min(...colors.map((color) => color.price)),
            maximum: Math.max(...colors.map((color) => color.price)),
        };

    const variantImages = [
        ...existingImages.map((url, index) => ({
            url,
            label: t(`Product image ${index + 1}`) as string,
            previewUrl: url,
        })),
        ...pendingImages.map((image, index) => ({
            url: `${PENDING_COLOR_IMAGE_PREFIX}${image.id}`,
            label: t(`New product image ${existingImages.length + index + 1}`) as string,
            previewUrl: image.previewUrl,
        })),
    ];

    function toggleVariantImage(colorIndex: number, imageUrl: string) {
        setColors((current) => current.map((color, index) => {
            if (index !== colorIndex) return color;
            const currentUrls = color.imageUrls ?? [];
            return {
                ...color,
                imageUrls: currentUrls.includes(imageUrl)
                    ? currentUrls.filter((url) => url !== imageUrl)
                    : [...currentUrls, imageUrl],
            };
        }));
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (processingImages) {
            setValidationError(
                "Wait for the selected images to finish optimizing.",
            );
            return;
        }

        setValidationError(null);

        const normalizedName =
            name.trim();

        const normalizedDescription =
            description.trim();

        const normalizedPrice =
            price.trim();

        const normalizedUnitCost =
            unitCost.trim();

        const normalizedStock =
            stockQuantity.trim();

        const normalizedWidth =
            widthCM.trim();

        const normalizedHeight =
            heightCM.trim();

        const normalizedLength =
            lengthCM.trim();

        const submittedPrice =
            Number(normalizedPrice);

        const submittedUnitCost =
            normalizedUnitCost === ""
                ? null
                : Number(normalizedUnitCost);

        const submittedStock =
            Number(normalizedStock);

        const submittedWidth =
            Number(normalizedWidth);

        const submittedHeight =
            Number(normalizedHeight);

        const submittedLength =
            Number(normalizedLength);

        if (!normalizedName) {
            setValidationError(
                "Product name is required.",
            );
            return;
        }

        if (!normalizedDescription) {
            setValidationError(
                String(t("Product description is required.")),
            );
            return;
        }

        if (normalizedDescription.length > 3000) {
            setValidationError(
                String(t("Product description cannot exceed 3000 characters.")),
            );
            return;
        }

        if (
            colors.length === 0 && (
                normalizedPrice === "" ||
                !Number.isFinite(submittedPrice) ||
                submittedPrice < 0
            )
        ) {
            setValidationError(
                "Price must be zero or greater.",
            );
            return;
        }

        if (
            colors.length === 0 &&
            submittedUnitCost !== null &&
            (
                !Number.isFinite(
                    submittedUnitCost,
                ) ||
                submittedUnitCost < 0
            )
        ) {
            setValidationError(
                "Unit cost must be zero or greater.",
            );
            return;
        }

        if (productType === "Physical") {
            if (colors.some(
                (color) =>
                    !Number.isInteger(color.stockQuantity) ||
                    color.stockQuantity < 0 ||
                    !color.name.trim() ||
                    !Number.isFinite(color.price) ||
                    color.price < 0 ||
                    (color.unitCost !== null && (!Number.isFinite(color.unitCost) || color.unitCost < 0)),
            )) {
                setValidationError(
                    t("Each color needs a name, selling price, valid optional unit cost, and whole stock quantity."),
                );
                return;
            }
            if (
                normalizedStock === "" ||
                !Number.isInteger(submittedStock) ||
                submittedStock < 0
            ) {
                setValidationError(
                    "Stock quantity must be a whole number of zero or greater.",
                );
                return;
            }

            if (
                normalizedWidth === "" ||
                !Number.isFinite(submittedWidth) ||
                submittedWidth <= 0 ||
                normalizedHeight === "" ||
                !Number.isFinite(submittedHeight) ||
                submittedHeight <= 0 ||
                normalizedLength === "" ||
                !Number.isFinite(submittedLength) ||
                submittedLength <= 0
            ) {
                setValidationError(
                    "Product dimensions must be greater than zero.",
                );
                return;
            }
        }

        const digitalCodes = productType === "Digital"
            ? digitalCodesText
                  .split(/\r?\n/)
                  .map((code) => code.trim())
                  .filter(Boolean)
            : [];
        if (productType === "Digital" && mode === "create" && digitalCodes.length === 0) {
            setValidationError(
                "Add at least one code for a digital product.",
            );
            return;
        }
        if (productType === "Digital" && digitalCodes.length > 1000) {
            setValidationError("You can add up to 1,000 codes at a time.");
            return;
        }
        if (productType === "Digital" && replaceAvailableDigitalCodes && digitalCodes.length === 0) {
            setValidationError(t("Add at least one replacement code."));
            return;
        }

        await onSubmit({
            name: normalizedName,
            categoryName: categoryName.trim(),
            description:
                normalizedDescription,
            price: colors.length > 0
                ? Math.min(...colors.map((color) => color.price))
                : submittedPrice,
            unitCost: colors.length > 0
                ? (() => {
                    const costs = colors
                        .map((color) => color.unitCost)
                        .filter((cost): cost is number => cost !== null);
                    return costs.length > 0 ? Math.min(...costs) : null;
                })()
                : submittedUnitCost,
            stockQuantity: productType === "Digital"
                ? 0
                : colors.length > 0
                  ? colorStockTotal
                  : submittedStock,
            widthCM: productType === "Digital" ? 10 : submittedWidth,
            heightCM: productType === "Digital" ? 10 : submittedHeight,
            lengthCM: productType === "Digital" ? 10 : submittedLength,
            fragile: productType === "Digital" ? false : fragile,
            allowInspection: productType === "Digital" ? false : allowInspection,
            allowTesting: productType === "Digital" ? false : allowTesting,
            featured,
            imageFiles:
                pendingImages.map(
                    (image) => image.file,
                ),
            pendingImageFiles:
                pendingImages.map((image) => ({
                    id: image.id,
                    file: image.file,
                })),
            productStatus:
                mode === "edit"
                    ? productStatus
                    : undefined,
            productType,
            digitalDeliveryType: productType === "Digital" ? "Code" : null,
            digitalInstructions: productType === "Digital"
                ? digitalInstructions.trim() || null
                : null,
            digitalCodes,
            replaceAvailableDigitalCodes: productType === "Digital" && mode === "edit" && replaceAvailableDigitalCodes,
            colors: productType === "Physical" ? colors : [],
        });
    }

    const displayedError =
        validationError ?? error;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:px-4 sm:py-8">
            <div className="max-h-[94dvh] w-full max-w-4xl overflow-y-auto rounded-t-3xl border border-slate-700 bg-[#0b0f1a] shadow-2xl sm:max-h-full sm:rounded-3xl">
                <div className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-800 bg-[#0b0f1a]/95 px-4 py-4 backdrop-blur-xl sm:px-6 sm:py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                            <Package size={21} />
                        </div>

                        <div>
                            <h2 className="font-semibold text-white">
                                {mode === "create"
                                    ? "Add product"
                                    : "Edit product"}
                            </h2>

                            <p className="mt-0.5 text-xs text-slate-500">
                                {mode === "create"
                                    ? "Create a new product for your store."
                                    : "Update the selected product."}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving || processingImages}
                        aria-label="Close product form"
                        className="cursor-pointer rounded-xl p-2 text-slate-500 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <X size={19} />
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="p-6"
                >
                    {displayedError && (
                        <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {displayedError}
                        </div>
                    )}

                    <div className="space-y-5">
                        <section className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4 sm:p-5">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h3 className="text-sm font-semibold text-white">{t("Product type")}</h3>
                                    <p className="mt-1 text-xs leading-5 text-slate-500">
                                        {t("Choose how this product is fulfilled. The type cannot be changed after creation.")}
                                    </p>
                                </div>
                                {mode === "edit" && (
                                    <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-400">
                                        {t("Locked")}
                                    </span>
                                )}
                            </div>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                {(["Physical", "Digital"] as ProductType[]).map((type) => (
                                    <button
                                        key={type}
                                        type="button"
                                        disabled={mode === "edit"}
                                        onClick={() => setProductType(type)}
                                        className={[
                                            "rounded-xl border p-4 text-left transition disabled:cursor-not-allowed",
                                            productType === type
                                                ? "border-violet-500 bg-violet-500/10"
                                                : "border-slate-800 bg-slate-950/70 hover:border-slate-700",
                                        ].join(" ")}
                                    >
                                        <strong className="block text-sm text-white">
                                            {type === "Physical" ? t("Physical product") : t("Digital product")}
                                        </strong>
                                        <span className="mt-1 block text-xs leading-5 text-slate-500">
                                            {type === "Physical"
                                                ? t("A product that is shipped or delivered to the customer.")
                                                : t("A code or key delivered securely after payment is confirmed.")}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </section>

                        <label className="block">
                            <span className="text-sm font-medium text-slate-300">
                                Product name
                            </span>

                            <input
                                type="text"
                                value={name}
                                onChange={(event) =>
                                    setName(
                                        event.target
                                            .value,
                                    )
                                }
                                maxLength={160}
                                placeholder="Enter product name"
                                autoFocus
                                className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                            />
                        </label>

                        <label className="block">
                            <div className="flex items-baseline justify-between gap-3">
                                <span className="text-sm font-medium text-slate-300">
                                    {t("Category")}
                                </span>
                                <span className="text-xs text-slate-500">
                                    {t("Optional")}
                                </span>
                            </div>

                            <input
                                type="text"
                                list="product-category-options"
                                value={categoryName}
                                onChange={(event) =>
                                    setCategoryName(event.target.value)
                                }
                                maxLength={80}
                                placeholder={String(t("Select or type a new category"))}
                                className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                            />
                            <datalist id="product-category-options">
                                {categories.map((category) => (
                                    <option key={category} value={category} />
                                ))}
                            </datalist>

                            {categories.length > 0 && (
                                <div className="mt-3">
                                    <p className="text-xs font-medium text-slate-400">
                                        {t("Your categories")}
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {categories.map((category) => (
                                            <button
                                                type="button"
                                                key={category}
                                                onClick={() => setCategoryName(category)}
                                                className={[
                                                    "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                                                    categoryName.trim().toLocaleLowerCase() === category.toLocaleLowerCase()
                                                        ? "border-violet-400 bg-violet-500/20 text-violet-100"
                                                        : "border-slate-700 bg-slate-900 text-slate-300 hover:border-violet-400/60 hover:text-white",
                                                ].join(" ")}
                                            >
                                                {category}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {visibleSuggestions.length > 0 && (
                                <div className="mt-3">
                                    <p className="text-xs font-medium text-slate-400">
                                        {t("Suggested for your store")}
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {visibleSuggestions.map((category) => (
                                            <button
                                                type="button"
                                                key={category}
                                                onClick={() => setCategoryName(category)}
                                                className="rounded-full border border-dashed border-slate-600 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-violet-400/70 hover:bg-violet-500/10 hover:text-white"
                                            >
                                                + {category}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <p className="mt-3 text-xs leading-5 text-slate-500">
                                {t("Pick a suggestion, choose one of your categories, or create your own. It is saved when this product is saved.")}
                            </p>
                        </label>

                        <label className="block">
                            <div className="flex justify-between">
                                <span className="text-sm font-medium text-slate-300">
                                    Description
                                </span>

                                <span className="text-xs text-slate-600">
                                    {description.length}
                                    /3000
                                </span>
                            </div>

                            <textarea
                                value={description}
                                onChange={(event) =>
                                    setDescription(
                                        event.target
                                            .value,
                                    )
                                }
                                maxLength={3000}
                                rows={5}
                                placeholder="Describe the product..."
                                className="mt-2 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                            />
                        </label>


                        <section className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                    <h3 className="text-sm font-medium text-slate-300">
                                        {t("Product images")}
                                    </h3>

                                    <p className="mt-1 text-xs leading-5 text-slate-500">
                                        {productType === "Digital"
                                            ? t("Add up to 2 images. The first image is used in product cards and tables.")
                                            : t("Add up to 10 images. The first image is used in product cards and tables.")}
                                    </p>
                                </div>

                                <div className="flex items-center gap-3">
                                    <span className="text-xs text-slate-500">
                                        {totalImageCount}/
                                        {maximumImages}
                                    </span>

                                    <label
                                        className={[
                                            "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition",
                                            saving ||
                                            processingImages ||
                                            totalImageCount >=
                                            maximumImages
                                                ? "cursor-not-allowed border-slate-800 text-slate-600"
                                                : "cursor-pointer border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20",
                                        ].join(" ")}
                                    >
                                        <ImagePlus
                                            size={17}
                                        />

                                        {processingImages
                                            ? "Optimizing..."
                                            : "Add images"}

                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,image/avif"
                                            multiple
                                            disabled={
                                                saving ||
                                                processingImages ||
                                                totalImageCount >=
                                                    maximumImages
                                            }
                                            onChange={
                                                handleImageSelection
                                            }
                                            className="sr-only"
                                        />
                                    </label>
                                </div>
                            </div>

                            {totalImageCount === 0 ? (
                                <label
                                    className={[
                                        "mt-4 flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-950/60 px-6 text-center transition",
                                        saving || processingImages
                                            ? "cursor-not-allowed opacity-60"
                                            : "cursor-pointer hover:border-violet-500/50",
                                    ].join(" ")}
                                >
                                    <ImagePlus
                                        size={28}
                                        className="text-slate-500"
                                    />

                                    <span className="mt-3 text-sm font-medium text-slate-300">
                                        {processingImages
                                            ? "Optimizing selected images..."
                                            : "Select product images"}
                                    </span>

                                    <span className="mt-1 text-xs text-slate-500">
                                        JPG, PNG, WebP or AVIF, up to 8 MB. We recommend 1200 × 1200 px, but images from 480 × 480 px are accepted. Landscape images such as 970 × 600 px are fitted into a {PRODUCT_IMAGE_TARGET_WIDTH} × {PRODUCT_IMAGE_TARGET_HEIGHT} px square without cropping.
                                    </span>

                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/avif"
                                        multiple
                                        disabled={saving || processingImages}
                                        onChange={
                                            handleImageSelection
                                        }
                                        className="sr-only"
                                    />
                                </label>
                            ) : (
                                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {existingImages.map(
                                        (
                                            imageUrl,
                                            index,
                                        ) => (
                                            <div
                                                key={
                                                    imageUrl
                                                }
                                                className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-950"
                                            >
                                                <div className="relative aspect-square overflow-hidden">
                                                    <img
                                                        src={
                                                            imageUrl
                                                        }
                                                        alt={`${name || "Product"} image ${index + 1}`}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-full w-full object-cover"
                                                    />

                                                    <div className="absolute left-2 top-2 flex gap-2">
                                                        {index ===
                                                            0 && (
                                                            <span className="rounded-full bg-violet-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow">
                                                                Primary
                                                            </span>
                                                        )}

                                                        <span className="rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-slate-300 backdrop-blur">
                                                            Saved
                                                        </span>
                                                    </div>
                                                </div>

                                                {onRemoveSavedImage && (
                                                    <div className="flex items-center justify-end border-t border-slate-800 p-2">
                                                        <button
                                                            type="button"
                                                            title={t("Remove saved image")}
                                                            disabled={
                                                                saving ||
                                                                processingImages ||
                                                                removingImageUrl !== null
                                                            }
                                                            onClick={() =>
                                                                void removeSavedImage(imageUrl)
                                                            }
                                                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
                                                        >
                                                            <Trash2 size={15} />
                                                            {removingImageUrl === imageUrl
                                                                ? t("Removing...")
                                                                : t("Remove")}
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ),
                                    )}

                                    {pendingImages.map(
                                        (
                                            image,
                                            index,
                                        ) => {
                                            const absoluteIndex =
                                                existingImages.length +
                                                index;

                                            return (
                                                <div
                                                    key={
                                                        image.id
                                                    }
                                                    className="group overflow-hidden rounded-2xl border border-violet-500/20 bg-slate-950"
                                                >
                                                    <div className="relative aspect-square overflow-hidden">
                                                        <img
                                                            src={
                                                                image.previewUrl
                                                            }
                                                            alt={`${name || "Product"} new image ${index + 1}`}
                                                            className="h-full w-full object-cover"
                                                        />

                                                        <div className="absolute left-2 top-2 flex gap-2">
                                                            {absoluteIndex ===
                                                                0 && (
                                                                <span className="rounded-full bg-violet-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow">
                                                                    Primary
                                                                </span>
                                                            )}

                                                            <span className="rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-medium text-white shadow">
                                                                New
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between gap-2 border-t border-slate-800 p-2">
                                                        <p className="min-w-0 flex-1 truncate px-1 text-xs text-slate-500">
                                                            {
                                                                image
                                                                    .file
                                                                    .name
                                                            }
                                                        </p>

                                                        <div className="flex gap-1">
                                                            <button
                                                                type="button"
                                                                title="Move image left"
                                                                disabled={
                                                                    index ===
                                                                        0 ||
                                                                    saving ||
                                                                    processingImages
                                                                }
                                                                onClick={() =>
                                                                    movePendingImage(
                                                                        index,
                                                                        -1,
                                                                    )
                                                                }
                                                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                                                            >
                                                                <ArrowLeft
                                                                    size={
                                                                        15
                                                                    }
                                                                />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                title="Move image right"
                                                                disabled={
                                                                    index ===
                                                                        pendingImages.length -
                                                                            1 ||
                                                                    saving ||
                                                                    processingImages
                                                                }
                                                                onClick={() =>
                                                                    movePendingImage(
                                                                        index,
                                                                        1,
                                                                    )
                                                                }
                                                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                                                            >
                                                                <ArrowRight
                                                                    size={
                                                                        15
                                                                    }
                                                                />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                title="Remove selected image"
                                                                disabled={
                                                                    saving ||
                                                                    processingImages
                                                                }
                                                                onClick={() =>
                                                                    removePendingImage(
                                                                        image.id,
                                                                    )
                                                                }
                                                                className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
                                                            >
                                                                <Trash2
                                                                    size={
                                                                        15
                                                                    }
                                                                />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        },
                                    )}
                                </div>
                            )}

                            {mode === "edit" &&
                                existingImages.length >
                                    0 && (
                                    <p className="mt-3 text-xs leading-5 text-slate-600">
                                        {t("Remove a saved image to replace it. The first remaining image becomes the primary image.")}
                                    </p>
                                )}
                        </section>

                        {colors.length === 0 ? <>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <label className="block">
                                <span className="text-sm font-medium text-slate-300">
                                    {t("Selling price")}
                                </span>

                                <div className="relative mt-2">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                                        {currencyCode}
                                    </span>

                                    <input
                                        type="number"
                                        value={price}
                                        onChange={(
                                            event,
                                        ) =>
                                            setPrice(
                                                event
                                                    .target
                                                    .value,
                                            )
                                        }
                                        onBlur={() => {
                                            const value = Number(price);

                                            if (price && Number.isFinite(value)) {
                                                setPrice(value.toFixed(2));
                                            }
                                        }}
                                        min="0"
                                        step="0.01"
                                        placeholder="0.00"
                                        className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 pl-14 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                                    />
                                </div>
                            </label>

                            <label className="block">
                                <span className="text-sm font-medium text-slate-300">
                                    {t("Unit cost")}
                                </span>

                                <div className="relative mt-2">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                                        {currencyCode}
                                    </span>

                                    <input
                                        type="number"
                                        value={unitCost}
                                        onChange={(
                                            event,
                                        ) =>
                                            setUnitCost(
                                                event
                                                    .target
                                                    .value,
                                            )
                                        }
                                        onBlur={() => {
                                            const value = Number(unitCost);

                                            if (unitCost && Number.isFinite(value)) {
                                                setUnitCost(value.toFixed(2));
                                            }
                                        }}
                                        min="0"
                                        step="0.01"
                                        placeholder="0.00"
                                        className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 pl-14 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                                    />
                                </div>
                            </label>
                        </div>

                        {unitProfit !== null && (
                            <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-slate-500">
                                        Expected unit profit
                                    </p>

                                    <p
                                        className={[
                                            "mt-1 text-sm font-semibold",
                                            unitProfit >= 0
                                                ? "text-emerald-300"
                                                : "text-rose-300",
                                        ].join(" ")}
                                    >
                                        {formatCurrency(
                                            unitProfit,
                                            currencyCode,
                                        )}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-slate-500">
                                        Expected margin
                                    </p>

                                    <p
                                        className={[
                                            "mt-1 text-sm font-semibold",
                                            marginPercentage !==
                                                null &&
                                            marginPercentage >=
                                                0
                                                ? "text-emerald-300"
                                                : "text-rose-300",
                                        ].join(" ")}
                                    >
                                        {marginPercentage ===
                                        null
                                            ? "—"
                                            : `${marginPercentage.toFixed(
                                                  1,
                                              )}%`}
                                    </p>
                                </div>
                            </div>
                        )}
                        </> : (
                            <section className="rounded-2xl border border-violet-500/25 bg-violet-500/5 p-4 sm:p-5">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h3 className="text-sm font-semibold text-white">{t("Variant pricing")}</h3>
                                        <p className="mt-1 text-xs leading-5 text-slate-400">{t("Set the selling price and unit cost on each color below. Customers will see the matching price when they select a color.")}</p>
                                    </div>
                                    {variantPriceRange && <strong className="rounded-lg bg-slate-950/70 px-3 py-2 text-sm text-violet-200">{t("Price range")}: {formatCurrency(variantPriceRange.minimum, currencyCode)}{variantPriceRange.minimum !== variantPriceRange.maximum ? ` – ${formatCurrency(variantPriceRange.maximum, currencyCode)}` : ""}</strong>}
                                </div>
                            </section>
                        )}

                        {productType === "Physical" ? (
                            <>
                        <label className="block">
                            <span className="text-sm font-medium text-slate-300">
                                {colors.length > 0
                                    ? t("Total color stock")
                                    : t("Stock quantity")}
                            </span>

                            <input
                                type="number"
                                value={
                                    colors.length > 0
                                        ? colorStockTotal
                                        : stockQuantity
                                }
                                disabled={colors.length > 0}
                                onChange={(event) =>
                                    setStockQuantity(
                                        event.target
                                            .value,
                                    )
                                }
                                min="0"
                                step="1"
                                className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                            />
                        </label>

                        <section className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm font-semibold text-white">{t("Colors")}</h3>
                                    <p className="mt-1 text-xs leading-5 text-slate-500">{t("Each color is a sellable variant with its own price, unit cost, stock and gallery. Add product images above, then assign one or more images to each color.")}</p>
                                </div>
                                <button type="button" onClick={() => setColors((current) => current.length >= 20 ? current : [...current, { name: "", hex: nextColorKey(current), sku: null, imageUrls: [], price: Number(price) || 0, unitCost: unitCost.trim() === "" ? null : Number(unitCost) || 0, stockQuantity: 0 }])} className="rounded-lg border border-violet-500/50 px-3 py-2 text-xs font-semibold text-violet-200">{t("Add color")}</button>
                            </div>
                            <div className="mt-4 space-y-3">
                                {colors.map((color, index) => (
                                    <div key={`${color.hex}-${index}`} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                                        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_120px_120px_120px_110px_auto]">
                                            <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-400">{t("Color name")}</span><input value={color.name} onChange={(event) => setColors((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))} maxLength={80} placeholder={t("Color name") as string} className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-violet-500" /></label>
                                            <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-400">{t("Color SKU")}</span><input aria-label={t("Color SKU")} value={color.sku ?? ""} onChange={(event) => setColors((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, sku: event.target.value || null } : item))} maxLength={120} placeholder={t("SKU (optional)") as string} className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-violet-500" /></label>
                                            <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-400">{t("Selling price")} ({currencyCode})</span><input aria-label={t("Color price")} type="number" min="0" step="0.01" value={color.price} onChange={(event) => setColors((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, price: Math.max(0, Number(event.target.value) || 0) } : item))} className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-violet-500" /></label>
                                            <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-400">{t("Unit cost")} ({currencyCode})</span><input aria-label={t("Color unit cost")} type="number" min="0" step="0.01" value={color.unitCost ?? ""} onChange={(event) => setColors((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, unitCost: event.target.value === "" ? null : Math.max(0, Number(event.target.value) || 0) } : item))} placeholder="0.00" className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-violet-500" /></label>
                                            <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-400">{t("Stock quantity")}</span><input aria-label={t("Color stock")} type="number" min="0" step="1" value={color.stockQuantity} onChange={(event) => setColors((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, stockQuantity: Math.max(0, Math.floor(Number(event.target.value) || 0)) } : item))} className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-violet-500" /></label>
                                            <button type="button" onClick={() => setColors((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300" aria-label={t("Remove color")}><Trash2 size={16} /></button>
                                        </div>
                                        {variantImages.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{variantImages.map((image) => <button key={image.url} type="button" onClick={() => toggleVariantImage(index, image.url)} className={["relative h-14 w-14 overflow-hidden rounded-lg border", (color.imageUrls ?? []).includes(image.url) ? "border-violet-400 ring-2 ring-violet-500/30" : "border-slate-700 opacity-65"].join(" ")} title={image.label}><img src={image.previewUrl} alt={image.label} className="h-full w-full object-cover" /></button>)}</div>}
                                        <p className="mt-2 text-[11px] text-slate-500">{t("Select all images that belong to this color. The first selected image is used in the cart and order snapshot.")}</p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4 sm:p-5">
                            <div>
                                <h3 className="text-sm font-semibold text-white">
                                    {t("Shipping details")}
                                </h3>

                                <p className="mt-1 text-xs leading-5 text-slate-500">
                                    {t("Used to calculate delivery prices and handling requirements.")}
                                </p>
                            </div>

                            <div className="mt-5 grid gap-4 sm:grid-cols-3">
                                <label className="block">
                                    <span className="text-xs font-medium text-slate-400">
                                        {t("Width (cm)")}
                                    </span>

                                    <input
                                        type="number"
                                        value={widthCM}
                                        onChange={(event) =>
                                            setWidthCM(event.target.value)
                                        }
                                        min="0.01"
                                        step="0.01"
                                        className="mt-2 h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                                    />
                                </label>

                                <label className="block">
                                    <span className="text-xs font-medium text-slate-400">
                                        {t("Height (cm)")}
                                    </span>

                                    <input
                                        type="number"
                                        value={heightCM}
                                        onChange={(event) =>
                                            setHeightCM(event.target.value)
                                        }
                                        min="0.01"
                                        step="0.01"
                                        className="mt-2 h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                                    />
                                </label>

                                <label className="block">
                                    <span className="text-xs font-medium text-slate-400">
                                        {t("Length (cm)")}
                                    </span>

                                    <input
                                        type="number"
                                        value={lengthCM}
                                        onChange={(event) =>
                                            setLengthCM(event.target.value)
                                        }
                                        min="0.01"
                                        step="0.01"
                                        className="mt-2 h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                                    />
                                </label>
                            </div>

                            <div className="mt-4 grid gap-3 md:grid-cols-3">
                                {[
                                    {
                                        label: t("Fragile"),
                                        description: t("Requires careful handling during delivery."),
                                        checked: fragile,
                                        onChange: setFragile,
                                    },
                                    {
                                        label: t("Allow inspection"),
                                        description: t("The customer may inspect it before accepting delivery."),
                                        checked: allowInspection,
                                        onChange: setAllowInspection,
                                    },
                                    {
                                        label: t("Allow testing"),
                                        description: t("The customer may test it before accepting delivery."),
                                        checked: allowTesting,
                                        onChange: setAllowTesting,
                                    },
                                ].map((option) => (
                                    <label
                                        key={option.label}
                                        className={[
                                            "flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 transition",
                                            option.checked
                                                ? "border-violet-500 bg-violet-500/10"
                                                : "border-slate-800 bg-slate-950/60 hover:border-slate-700",
                                        ].join(" ")}
                                    >
                                        <div>
                                            <span className="text-sm font-medium text-slate-200">
                                                {option.label}
                                            </span>

                                            <p className="mt-1 text-xs leading-5 text-slate-500">
                                                {option.description}
                                            </p>
                                        </div>

                                        <span className="relative mt-0.5 shrink-0">
                                            <input
                                                type="checkbox"
                                                checked={option.checked}
                                                onChange={(event) =>
                                                    option.onChange(event.target.checked)
                                                }
                                                className="peer sr-only"
                                            />

                                            <span className="block h-6 w-10 rounded-full bg-slate-700 transition peer-checked:bg-violet-600" />
                                            <span className="pointer-events-none absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </section>

                            </>
                        ) : (
                            <section className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4 sm:p-5">
                                <div>
                                    <h3 className="text-sm font-semibold text-white">{t("Digital inventory")}</h3>
                                    <p className="mt-1 text-xs leading-5 text-slate-500">
                                        {t("Stock is calculated automatically from unused codes. Codes are encrypted and only revealed after payment is confirmed.")}
                                    </p>
                                </div>
                                {mode === "edit" && product && (
                                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><span className="text-xs text-slate-500">{t("Available")}</span><strong className="mt-1 block text-white">{product.digitalAvailableCodeCount ?? product.stockQuantity}</strong></div>
                                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><span className="text-xs text-slate-500">{t("Reserved")}</span><strong className="mt-1 block text-white">{product.digitalReservedCodeCount ?? 0}</strong></div>
                                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><span className="text-xs text-slate-500">{t("Delivered")}</span><strong className="mt-1 block text-white">{product.digitalDeliveredCodeCount ?? 0}</strong></div>
                                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><span className="text-xs text-slate-500">{t("Revoked")}</span><strong className="mt-1 block text-white">{product.digitalRevokedCodeCount ?? 0}</strong></div>
                                    </div>
                                )}
                                <label className="mt-5 block">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-sm font-medium text-slate-300">{mode === "create" ? t("Codes / keys") : t("Add more codes / keys")}</span>
                                        <span className="text-xs text-slate-500">{digitalCodesText.split(/\r?\n/).map((code) => code.trim()).filter(Boolean).length} {t("codes")}</span>
                                    </div>
                                    <textarea
                                        value={digitalCodesText}
                                        onChange={(event) => setDigitalCodesText(event.target.value)}
                                        rows={7}
                                        spellCheck={false}
                                        autoComplete="off"
                                        placeholder={t("Paste one code per line")}
                                        className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-sm text-white outline-none placeholder:font-sans placeholder:text-slate-600 focus:border-violet-500"
                                    />
                                    <p className="mt-2 text-xs leading-5 text-slate-500">{t("Duplicate codes are rejected. Existing codes are never shown in full again.")}</p>
                                </label>
                                {mode === "edit" && (
                                    <label className="mt-4 flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4 transition hover:border-amber-300/50">
                                        <div>
                                            <span className="text-sm font-semibold text-amber-100">{t("Replace remaining unused codes")}</span>
                                            <p className="mt-1 text-xs leading-5 text-amber-100/60">
                                                {t("This permanently removes only unused codes, then adds the codes above. Reserved and delivered codes stay protected.")}
                                            </p>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={replaceAvailableDigitalCodes}
                                            onChange={(event) => setReplaceAvailableDigitalCodes(event.target.checked)}
                                            className="mt-1 h-4 w-4 shrink-0 rounded border-slate-600 bg-slate-950 text-violet-600 focus:ring-violet-500"
                                        />
                                    </label>
                                )}
                                <label className="mt-5 block">
                                    <div className="flex justify-between gap-3">
                                        <span className="text-sm font-medium text-slate-300">{t("Customer instructions")}</span>
                                        <span className="text-xs text-slate-600">{digitalInstructions.length}/4000</span>
                                    </div>
                                    <textarea
                                        value={digitalInstructions}
                                        onChange={(event) => setDigitalInstructions(event.target.value)}
                                        maxLength={4000}
                                        rows={5}
                                        placeholder={t("Explain how to redeem the code, region restrictions, or other instructions.")}
                                        className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                                    />
                                </label>
                            </section>
                        )}

                        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/40 p-4 transition hover:border-slate-700">
                            <div>
                                <span className="text-sm font-medium text-slate-300">
                                    Featured product
                                </span>

                                <p className="mt-1 text-xs leading-5 text-slate-500">
                                    Prioritize this product in featured storefront sections.
                                </p>
                            </div>

                            <span className="relative shrink-0">
                                <input
                                    type="checkbox"
                                    checked={featured}
                                    onChange={(event) =>
                                        setFeatured(
                                            event.target.checked,
                                        )
                                    }
                                    className="peer sr-only"
                                />

                                <span className="block h-7 w-12 rounded-full bg-slate-700 transition peer-checked:bg-violet-600 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet-400" />

                                <span className="pointer-events-none absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                            </span>
                        </label>

                        {mode === "edit" && (
                            <label className="block">
                                <span className="text-sm font-medium text-slate-300">
                                    Status
                                </span>

                                <select
                                    value={
                                        productStatus
                                    }
                                    onChange={(
                                        event,
                                    ) =>
                                        setProductStatus(
                                            event
                                                .target
                                                .value as ProductStatus,
                                        )
                                    }
                                    className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                                >
                                    <option value="Draft">
                                        Draft
                                    </option>

                                    <option value="Active">
                                        Active
                                    </option>

                                    <option value="Archived">
                                        Archived
                                    </option>
                                </select>
                            </label>
                        )}
                    </div>

                    <div className="mt-7 flex justify-end gap-3 border-t border-slate-800 pt-6">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving || processingImages}
                            className="cursor-pointer rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={saving || processingImages}
                            className="cursor-pointer rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {processingImages
                                ? "Optimizing images..."
                                : saving
                                  ? "Saving..."
                                  : mode ===
                                    "create"
                                  ? "Create product"
                                  : "Save changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    useAuth,
} from "@clerk/react";

import {
    ChevronLeft,
    ChevronRight,
    Eye,
    Package,
    Pencil,
    Plus,
    Star,
    Trash2,
} from "lucide-react";

import AppLayout from "../Components/layout/AppLayout/AppLayout";
import DeleteProductModal from "../Components/products/DeleteProductModal";
import ProductDetailsModal from "../Components/products/productDetailsModal";

import ProductFormModal, {
    PENDING_COLOR_IMAGE_PREFIX,
    type ProductFormValues,
} from "../Components/products/ProductFormModal";

import {
    useMerchant,
} from "../Context/MerchantContext";

import { useI18n } from "../i18n/I18nProvider";

import {
    createProduct,
    deleteProduct,
    getProduct,
    getProductCategories,
    getProducts,
    updateProduct,
    type PaginationResponse,
    type Product,
    type ProductColor,
    type ProductCategory,
} from "../services/productApi";

import type {
    MerchantCategory,
} from "../services/merchantApi";

import {
    deleteProductImage,
    uploadProductImages,
} from "../services/productImageApi";

function isPendingColorImage(
    imageUrl: string,
): boolean {
    return imageUrl.startsWith(
        PENDING_COLOR_IMAGE_PREFIX,
    );
}

function colorsForInitialSave(
    colors: ProductColor[],
): ProductColor[] {
    return colors.map((color) => ({
        ...color,
        imageUrls: (color.imageUrls ?? []).filter(
            (imageUrl) => !isPendingColorImage(imageUrl),
        ),
    }));
}

function resolveUploadedColorImages(
    colors: ProductColor[],
    pendingImages: ProductFormValues["pendingImageFiles"],
    uploadedImages: Array<{ publicUrl: string }>,
): ProductColor[] {
    const imageUrlByPendingId = new Map(
        pendingImages.map((image, index) => [
            image.id,
            uploadedImages[index]?.publicUrl,
        ]),
    );

    return colors.map((color) => {
        return {
            ...color,
            imageUrls: (color.imageUrls ?? []).flatMap((imageUrl) => {
                if (!isPendingColorImage(imageUrl)) return [imageUrl];
                const pendingId = imageUrl.slice(PENDING_COLOR_IMAGE_PREFIX.length);
                const uploadedImage = imageUrlByPendingId.get(pendingId);
                return uploadedImage ? [uploadedImage] : [];
            }),
        };
    });
}

const PRODUCT_CATEGORY_SUGGESTIONS: Record<MerchantCategory, string[]> = {
    ELECTRONICS: ["Smartphones", "Laptops", "Tablets", "Audio", "Accessories"],
    FASHION: ["Clothing", "Shoes", "Bags", "Accessories"],
    BEAUTY: ["Skincare", "Makeup", "Haircare", "Fragrance"],
    HEALTH_AND_WELLNESS: ["Supplements", "Fitness", "Personal care", "Wellness"],
    HOME_AND_GARDEN: ["Furniture", "Home decor", "Kitchen", "Garden"],
    FOOD_AND_BEVERAGE: ["Groceries", "Snacks", "Beverages", "Coffee & tea"],
    SPORTS_AND_FITNESS: ["Fitness equipment", "Sportswear", "Outdoor", "Accessories"],
    BOOKS_AND_MEDIA: ["Books", "Stationery", "Media", "Gifts"],
    DIGITAL_PRODUCTS: ["Games", "Software", "Gift cards", "Digital codes"],
    SOFTWARE: ["Subscriptions", "Licenses", "Templates", "Tools"],
    SERVICES: ["Consultations", "Bookings", "Packages", "Memberships"],
    AUTOMOTIVE: ["Parts", "Accessories", "Car care", "Electronics"],
    JEWELRY_AND_ACCESSORIES: ["Jewelry", "Watches", "Bags", "Accessories"],
    TOYS_AND_GAMES: ["Toys", "Games", "Collectibles", "Educational"],
    PET_SUPPLIES: ["Food", "Toys", "Grooming", "Accessories"],
    ARTS_AND_CRAFTS: ["Art supplies", "Handmade", "Home decor", "Gifts"],
    OTHER: ["New arrivals", "Best sellers", "Accessories", "Gifts"],
};

function statusClass(
    status: Product["productStatus"],
): string {
    switch (status) {
        case "Active":
            return "border-emerald-500/20 bg-emerald-500/10 text-emerald-300";

        case "Archived":
            return "border-slate-600 bg-slate-800 text-slate-400";

        default:
            return "border-amber-500/20 bg-amber-500/10 text-amber-300";
    }
}

function getMarginPercentage(
    product: Product,
): number | null {
    if (
        product.unitCost == null ||
        product.price <= 0
    ) {
        return null;
    }

    return (
        ((product.price - product.unitCost) /
            product.price) *
        100
    );
}

function ProductMarginCell({
    product,
}: {
    product: Product;
}) {
    const margin =
        getMarginPercentage(product);

    if (margin === null) {
        return (
            <span className="text-sm text-slate-600">
                —
            </span>
        );
    }

    return (
        <span
            className={[
                "text-sm font-medium",
                margin >= 0
                    ? "text-emerald-300"
                    : "text-rose-300",
            ].join(" ")}
        >
            {margin.toFixed(1)}%
        </span>
    );
}

export default function ProductsPage() {
    const { t } = useI18n();
    const { getToken } = useAuth();

    const {
        activeMerchant,
    } = useMerchant();

    const [pagination, setPagination] =
        useState<
            PaginationResponse<Product>
        >({
            content: [],
            page: 0,
            size: 10,
            totalElements: 0,
            totalPages: 0,
            first: true,
            last: true,
            hasNext: false,
            hasPrevious: false,
        });

    const [categories, setCategories] =
        useState<ProductCategory[]>([]);

    const categoriesRequestRef =
        useRef<number | null>(null);

    const [page, setPage] =
        useState(0);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState<string | null>(null);

    const [formMode, setFormMode] =
        useState<"create" | "edit" | null>(
            null,
        );

    const [selectedProduct, setSelectedProduct] =
        useState<Product | null>(null);

    const [viewProduct, setViewProduct] =
        useState<Product | null>(null);

    const [deleteTarget, setDeleteTarget] =
        useState<Product | null>(null);

    const [saving, setSaving] =
        useState(false);

    const [deleting, setDeleting] =
        useState(false);

    const [actionError, setActionError] =
        useState<string | null>(null);

    const loadedRequestRef =
        useRef<string | null>(null);

    const pageSize = 10;

    const loadProducts =
        useCallback(
            async (
                force = false,
            ) => {
                if (!activeMerchant) {
                    return;
                }

                const requestKey =
                    `${activeMerchant.id}:${page}:${pageSize}`;

                if (
                    !force &&
                    loadedRequestRef.current ===
                        requestKey
                ) {
                    return;
                }

                loadedRequestRef.current =
                    requestKey;

                try {
                    setLoading(true);
                    setError(null);

                    const result =
                        await getProducts(
                            getToken,
                            activeMerchant.id,
                            page,
                            pageSize,
                        );

                    setPagination(result);
                } catch (exception) {
                    loadedRequestRef.current =
                        null;

                    setError(
                        exception instanceof Error
                            ? exception.message
                            : "Could not load products.",
                    );
                } finally {
                    setLoading(false);
                }
            },
            [
                activeMerchant?.id,
                page,
                getToken,
            ],
        );

    useEffect(() => {
        void loadProducts();
    }, [loadProducts]);

    useEffect(() => {
        if (!activeMerchant || categoriesRequestRef.current === activeMerchant.id) {
            return;
        }

        categoriesRequestRef.current = activeMerchant.id;
        void getProductCategories(getToken, activeMerchant.id)
            .then(setCategories)
            .catch(() => {
                categoriesRequestRef.current = null;
            });
    }, [activeMerchant?.id, getToken]);

    if (!activeMerchant) {
        return null;
    }

    const merchant = activeMerchant;

    function formatCurrency(
        value: number,
    ) {
        try {
            return new Intl.NumberFormat(
                "en-US",
                {
                    style: "currency",
                    currency:
                        merchant.currencyCode,
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                },
            ).format(value);
        } catch {
            return `${value.toFixed(2)} ${merchant.currencyCode}`;
        }
    }

    function formatDate(
        value: string,
    ) {
        return new Date(
            value,
        ).toLocaleDateString(
            "en-US",
            {
                year: "numeric",
                month: "short",
                day: "numeric",
            },
        );
    }

    function openCreate() {
        setSelectedProduct(null);
        setActionError(null);
        setFormMode("create");
    }

    function openEdit(
        product: Product,
    ) {
        setViewProduct(null);
        setSelectedProduct(product);
        setActionError(null);
        setFormMode("edit");
    }

    async function openView(
        productId: number,
    ) {
        try {
            setActionError(null);

            const product =
                await getProduct(
                    getToken,
                    merchant.id,
                    productId,
                );

            setViewProduct(product);
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not load the product.",
            );
        }
    }

    async function handleFormSubmit(
        values: ProductFormValues,
    ) {
        try {
            setSaving(true);
            setActionError(null);

            let shouldReloadCurrentPage =
                true;

            let imageUploadWarning:
                string | null = null;

            if (formMode === "create") {
                const createdProduct =
                    await createProduct(
                        getToken,
                        merchant.id,
                        {
                            name: values.name,
                            categoryName: values.categoryName,
                            description:
                                values.description,
                            price: values.price,
                            unitCost:
                                values.unitCost,
                            productType: values.productType,
                            digitalDeliveryType: values.digitalDeliveryType,
                            digitalInstructions: values.digitalInstructions,
                            digitalCodes: values.digitalCodes,
                            stockQuantity: values.stockQuantity,
                            widthCM: values.widthCM,
                            heightCM: values.heightCM,
                            lengthCM: values.lengthCM,
                            fragile: values.fragile,
                            allowInspection: values.allowInspection,
                            allowTesting: values.allowTesting,
                            featured: values.featured,
                            colors: colorsForInitialSave(
                                values.colors,
                            ),
                        },
                    );

                if (
                    values.imageFiles.length >
                    0
                ) {
                    try {
                        const uploadedImages = await uploadProductImages(
                            getToken,
                            merchant.id,
                            createdProduct.id,
                            values.imageFiles,
                        );
                        if (values.colors.some((color) => color.imageUrls.some(isPendingColorImage))) {
                            await updateProduct(
                                getToken,
                                merchant.id,
                                createdProduct.id,
                                {
                                    colors: resolveUploadedColorImages(
                                        values.colors,
                                        values.pendingImageFiles,
                                        uploadedImages,
                                    ),
                                },
                            );
                        }
                    } catch (uploadError) {
                        imageUploadWarning =
                            uploadError instanceof
                            Error
                                ? `Product created, but image upload failed: ${uploadError.message}`
                                : "Product created, but one or more images could not be uploaded.";
                    }
                }

                if (page !== 0) {
                    shouldReloadCurrentPage =
                        false;
                    setPage(0);
                }
            } else if (
                formMode === "edit" &&
                selectedProduct
            ) {
                await updateProduct(
                    getToken,
                    merchant.id,
                    selectedProduct.id,
                    {
                        name: values.name,
                        categoryName: values.categoryName,
                        description: values.description,
                        price: values.price,
                        unitCost: values.unitCost,
                        productType: values.productType,
                        digitalDeliveryType: values.digitalDeliveryType,
                        digitalInstructions: values.digitalInstructions,
                        digitalCodes: values.digitalCodes,
                        replaceAvailableDigitalCodes: values.replaceAvailableDigitalCodes,
                        ...(values.productType === "Physical"
                            ? {
                                  stockQuantity: values.stockQuantity,
                                  widthCM: values.widthCM,
                                  heightCM: values.heightCM,
                                  lengthCM: values.lengthCM,
                                  fragile: values.fragile,
                                  allowInspection: values.allowInspection,
                                  allowTesting: values.allowTesting,
                              }
                            : {}),
                        productStatus: values.productStatus,
                        featured: values.featured,
                        colors: colorsForInitialSave(
                            values.colors,
                        ),
                    },
                );

                if (
                    values.imageFiles.length >
                    0
                ) {
                    try {
                        const uploadedImages = await uploadProductImages(
                            getToken,
                            merchant.id,
                            selectedProduct.id,
                            values.imageFiles,
                        );
                        if (values.colors.some((color) => color.imageUrls.some(isPendingColorImage))) {
                            await updateProduct(
                                getToken,
                                merchant.id,
                                selectedProduct.id,
                                {
                                    colors: resolveUploadedColorImages(
                                        values.colors,
                                        values.pendingImageFiles,
                                        uploadedImages,
                                    ),
                                },
                            );
                        }
                    } catch (uploadError) {
                        imageUploadWarning =
                            uploadError instanceof
                            Error
                                ? `Product updated, but image upload failed: ${uploadError.message}`
                                : "Product updated, but one or more images could not be uploaded.";
                    }
                }
            }

            setFormMode(null);
            setSelectedProduct(null);

            // A newly typed category is created by the same product-save transaction.
            // Refresh the lightweight category list so it is immediately reusable.
            void getProductCategories(getToken, merchant.id)
                .then(setCategories)
                .catch(() => undefined);

            loadedRequestRef.current =
                null;

            if (shouldReloadCurrentPage) {
                await loadProducts(true);
            }

            if (imageUploadWarning) {
                setError(
                    imageUploadWarning,
                );
            }
        } catch (exception) {
            setActionError(
                exception instanceof Error
                    ? String(t(exception.message))
                    : String(t("Could not save the product.")),
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleRemoveSavedImage(
        imageUrl: string,
        colors: ProductColor[],
    ): Promise<string[]> {
        if (!selectedProduct) {
            throw new Error("Product not found.");
        }

        /*
         * The colour selection is still local to the edit modal. Persist it
         * before deleting so the server validates the latest selection,
         * rather than the selection that existed when the modal opened.
         */
        await updateProduct(
            getToken,
            merchant.id,
            selectedProduct.id,
            {
                colors: colorsForInitialSave(colors),
            },
        );

        const result = await deleteProductImage(
            getToken,
            merchant.id,
            selectedProduct.id,
            imageUrl,
        );

        setPagination((current) => current
            ? {
                ...current,
                content: current.content.map((product) =>
                    product.id === selectedProduct.id
                        ? { ...product, images: result.images }
                        : product,
                ),
            }
            : current,
        );

        return result.images;
    }

    async function handleDelete() {
        if (!deleteTarget) {
            return;
        }

        try {
            setDeleting(true);
            setActionError(null);

            await deleteProduct(
                getToken,
                merchant.id,
                deleteTarget.id,
            );

            setDeleteTarget(null);

            if (
                pagination.content.length ===
                    1 &&
                page > 0
            ) {
                loadedRequestRef.current =
                    null;

                setPage(
                    (current) =>
                        current - 1,
                );

                return;
            }

            loadedRequestRef.current =
                null;

            await loadProducts(true);
        } catch (exception) {
            setActionError(
                exception instanceof Error
                    ? exception.message
                    : "Could not delete the product.",
            );
        } finally {
            setDeleting(false);
        }
    }

    return (
        <AppLayout
            title="Products"
            subtitle={`${pagination.totalElements} products`}
            contentMode="workspace"
        >
            <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <div className="w-full min-w-0">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <h1 className="text-2xl font-bold text-white">
                                Products
                            </h1>

                            <p className="mt-1 text-sm text-slate-500">
                                Manage your store
                                products, pricing and
                                inventory.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={openCreate}
                            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                        >
                            <Plus size={18} />
                            Add product
                        </button>
                    </div>

                    {error && (
                        <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {error}
                        </div>
                    )}

                    <section className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
                        {loading ? (
                            <div className="flex min-h-72 items-center justify-center text-sm text-slate-500">
                                Loading products...
                            </div>
                        ) : pagination.content.length ===
                          0 ? (
                            <div className="flex min-h-96 flex-col items-center justify-center px-6 text-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
                                    <Package
                                        size={28}
                                    />
                                </div>

                                <h2 className="mt-5 font-semibold text-white">
                                    No products yet
                                </h2>

                                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                                    Create your first
                                    product to begin
                                    building your store
                                    catalog.
                                </p>

                                <button
                                    type="button"
                                    onClick={openCreate}
                                    className="mt-6 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
                                >
                                    <Plus
                                        size={17}
                                    />
                                    Add first product
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="data-table-scroll overflow-x-auto">
                                    <table className="data-table w-full min-w-[1240px] table-fixed">
                                        <colgroup>
                                            <col className="w-[24%]" />
                                            <col className="w-[10%]" />
                                            <col className="w-[10%]" />
                                            <col className="w-[9%]" />
                                            <col className="w-[7%]" />
                                            <col className="w-[9%]" />
                                            <col className="w-[10%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[9%]" />
                                        </colgroup>
                                        <thead className="border-b border-slate-800 bg-slate-950/40">
                                            <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                <th className="px-6 py-4">
                                                    Product
                                                </th>

                                                <th className="px-6 py-4">
                                                    Price
                                                </th>

                                                <th className="px-6 py-4">
                                                    Unit Cost
                                                </th>

                                                <th className="px-6 py-4">
                                                    Margin
                                                </th>

                                                <th className="px-6 py-4">
                                                    Stock
                                                </th>

                                                <th className="px-6 py-4">
                                                    Status
                                                </th>

                                                <th className="px-6 py-4">
                                                    Featured
                                                </th>

                                                <th className="px-6 py-4">
                                                    Updated
                                                </th>

                                                <th className="px-6 py-4 text-end">
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-800">
                                            {pagination.content.map(
                                                (
                                                    product,
                                                ) => (
                                                    <tr
                                                        key={
                                                            product.id
                                                        }
                                                        className="transition hover:bg-slate-800/30"
                                                    >
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-800 text-slate-500">
                                                                    {product.images?.[0] ? (
                                                                        <img
                                                                            src={
                                                                                product.images[0]
                                                                            }
                                                                            alt={`${product.name} thumbnail`}
                                                                            loading="lazy"
                                                                            decoding="async"
                                                                            className="h-full w-full object-cover"
                                                                        />
                                                                    ) : (
                                                                        <Package
                                                                            size={
                                                                                19
                                                                            }
                                                                        />
                                                                    )}
                                                                </div>

                                                                <div className="min-w-0">
                                                                    <p className="max-w-72 truncate text-sm font-medium text-white">
                                                                        {
                                                                            product.name
                                                                        }
                                                                    </p>

                                                                    <div className="mt-1 flex items-center gap-2">
                                                                        <span className={[
                                                                            "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                                                                            product.productType === "Digital"
                                                                                ? "border-violet-500/20 bg-violet-500/10 text-violet-300"
                                                                                : "border-sky-500/20 bg-sky-500/10 text-sky-300",
                                                                        ].join(" ")}>
                                                                            {t(product.productType)}
                                                                        </span>
                                                                        <p className="max-w-56 truncate text-xs text-slate-500">
                                                                            {product.description}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        <td className="px-6 py-4 text-sm font-medium text-white">
                                                            {formatCurrency(
                                                                product.price,
                                                            )}
                                                        </td>

                                                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-300">
                                                            {product.unitCost == null
                                                                ? "Not set"
                                                                : formatCurrency(
                                                                    product.unitCost,
                                                                )}
                                                        </td>

                                                        <td className="whitespace-nowrap px-6 py-4">
                                                            <ProductMarginCell
                                                                product={product}
                                                            />
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <span
                                                                className={
                                                                    product.stockQuantity ===
                                                                    0
                                                                        ? "text-sm font-medium text-rose-300"
                                                                        : product.stockQuantity <=
                                                                            5
                                                                          ? "text-sm font-medium text-amber-300"
                                                                          : "text-sm text-slate-300"
                                                                }
                                                            >
                                                                {product.productType === "Digital"
                                                                    ? t(`${product.stockQuantity} codes`)
                                                                    : product.stockQuantity}
                                                            </span>
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <span
                                                                className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusClass(
                                                                    product.productStatus,
                                                                )}`}
                                                            >
                                                                {
                                                                    product.productStatus
                                                                }
                                                            </span>
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            {product.featured ? (
                                                                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/20 bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-300">
                                                                    <Star
                                                                        size={13}
                                                                        fill="currentColor"
                                                                    />
                                                                    Featured
                                                                </span>
                                                            ) : (
                                                                <span className="text-sm text-slate-600">
                                                                    —
                                                                </span>
                                                            )}
                                                        </td>

                                                        <td className="px-6 py-4 text-sm text-slate-400">
                                                            {formatDate(
                                                                product.updatedAt,
                                                            )}
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <div className="flex justify-end gap-1">
                                                                <button
                                                                    type="button"
                                                                    title="View product"
                                                                    onClick={() => {
                                                                        void openView(
                                                                            product.id,
                                                                        );
                                                                    }}
                                                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-700 hover:text-white cursor-pointer"
                                                                >
                                                                    <Eye
                                                                        size={
                                                                            17
                                                                        }
                                                                    />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    title="Edit product"
                                                                    onClick={() =>
                                                                        openEdit(
                                                                            product,
                                                                        )
                                                                    }
                                                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-violet-500/10 hover:text-violet-300 cursor-pointer"
                                                                >
                                                                    <Pencil
                                                                        size={
                                                                            17
                                                                        }
                                                                    />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    title="Delete product"
                                                                    onClick={() => {
                                                                        setActionError(
                                                                            null,
                                                                        );

                                                                        setDeleteTarget(
                                                                            product,
                                                                        );
                                                                    }}
                                                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
                                                                >
                                                                    <Trash2
                                                                        size={
                                                                            17
                                                                        }
                                                                    />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ),
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="flex flex-col justify-between gap-4 border-t border-slate-800 px-6 py-4 sm:flex-row sm:items-center">
                                    <p className="text-sm text-slate-500">
                                        Page{" "}
                                        {pagination.page +
                                            1}{" "}
                                        of{" "}
                                        {Math.max(
                                            pagination.totalPages,
                                            1,
                                        )}
                                    </p>

                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            disabled={
                                                !pagination.hasPrevious
                                            }
                                            onClick={() =>
                                                setPage(
                                                    (
                                                        current,
                                                    ) =>
                                                        Math.max(
                                                            current -
                                                                1,
                                                            0,
                                                        ),
                                                )
                                            }
                                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <ChevronLeft
                                                size={
                                                    16
                                                }
                                            />
                                            Previous
                                        </button>

                                        <button
                                            type="button"
                                            disabled={
                                                !pagination.hasNext
                                            }
                                            onClick={() =>
                                                setPage(
                                                    (
                                                        current,
                                                    ) =>
                                                        current +
                                                        1,
                                                )
                                            }
                                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Next
                                            <ChevronRight
                                                size={
                                                    16
                                                }
                                            />
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </main>

            {formMode && (
                <ProductFormModal
                    mode={formMode}
                    product={
                        selectedProduct
                    }
                    currencyCode={
                        merchant.currencyCode
                    }
                    categories={categories.map((category) => category.name)}
                    suggestedCategories={PRODUCT_CATEGORY_SUGGESTIONS[merchant.category] ?? []}
                    saving={saving}
                    error={actionError}
                    onClose={() => {
                        if (!saving) {
                            setFormMode(
                                null,
                            );

                            setSelectedProduct(
                                null,
                            );

                            setActionError(
                                null,
                            );
                        }
                    }}
                    onSubmit={
                        handleFormSubmit
                    }
                    onRemoveSavedImage={
                        formMode === "edit"
                            ? handleRemoveSavedImage
                            : undefined
                    }
                />
            )}

            {viewProduct && (
                <ProductDetailsModal
                    product={viewProduct}
                    currencyCode={
                        merchant.currencyCode
                    }
                    onClose={() =>
                        setViewProduct(null)
                    }
                    onEdit={() =>
                        openEdit(
                            viewProduct,
                        )
                    }
                />
            )}

            {deleteTarget && (
                <DeleteProductModal
                    product={deleteTarget}
                    deleting={deleting}
                    error={actionError}
                    onClose={() => {
                        if (!deleting) {
                            setDeleteTarget(
                                null,
                            );

                            setActionError(
                                null,
                            );
                        }
                    }}
                    onConfirm={
                        handleDelete
                    }
                />
            )}
        </AppLayout>
    );
}

import {
    Archive,
    Boxes,
    Package,
    X,
} from "lucide-react";

import type {
    Product,
} from "../../services/productApi";

import { useI18n } from "../../i18n/I18nProvider";

import InventoryStatusBadge from "./InventoryStatusBadge";

interface ProductDetailsModalProps {
    product: Product;
    currencyCode: string;
    onClose: () => void;
    onEdit: () => void;
}

export default function ProductDetailsModal({
    product,
    currencyCode,
    onClose,
    onEdit,
}: ProductDetailsModalProps) {
    const { t } = useI18n();
    const variants = product.colors ?? [];

    function formatCurrency(
        value: number,
    ) {
        try {
            return new Intl.NumberFormat(
                "en-US",
                {
                    style: "currency",
                    currency:
                        currencyCode,
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                },
            ).format(value);
        } catch {
            return `${value.toFixed(2)} ${currencyCode}`;
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-8 backdrop-blur-sm">
            <div className="flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-700 bg-[#0b0f1a] shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
                    <div>
                        <h2 className="font-semibold text-white">
                            Product details
                        </h2>

                        <p className="mt-0.5 text-xs text-slate-500">
                            View product information
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-800 hover:text-white cursor-pointer"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="overflow-y-auto p-6">
                    <div className="flex items-start gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
                            <Package size={27} />
                        </div>

                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-3">
                                <h1 className="text-xl font-semibold text-white">
                                    {product.name}
                                </h1>

                                <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
                                    {product.productStatus}
                                </span>
                                <span className={[
                                    "rounded-full border px-2.5 py-1 text-xs font-medium",
                                    product.productType === "Digital"
                                        ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
                                        : "border-sky-500/30 bg-sky-500/10 text-sky-300",
                                ].join(" ")}>
                                    {product.productType}
                                </span>
                                {product.category?.name && (
                                    <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200">
                                        {product.category.name}
                                    </span>
                                )}
                            </div>

                            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-400">
                                {product.description}
                            </p>
                        </div>
                    </div>

                    <div className="mt-7 grid gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                            <div className="flex items-center gap-2 text-slate-500">
                                <Archive size={17} />

                                <p className="text-xs">
                                    Price
                                </p>
                            </div>

                            <p className="mt-2 text-lg font-semibold text-white">
                                {formatCurrency(
                                    product.price,
                                )}
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
                            <p className="text-xs text-slate-500">
                                Unit cost
                            </p>

                            <p className="mt-1 font-semibold text-white">
                                {product.unitCost === null
                                    ? "Not provided"
                                    : formatCurrency(
                                        product.unitCost,
                                    )}
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
                            <p className="text-xs text-slate-500">
                                Expected unit profit
                            </p>

                            <p
                                className={[
                                    "mt-1 font-semibold",
                                    product.unitCost === null
                                        ? "text-slate-500"
                                        : product.price -
                                            product.unitCost >=
                                        0
                                        ? "text-emerald-300"
                                        : "text-red-300",
                                ].join(" ")}
                            >
                                {product.unitCost === null
                                    ? "Cost not provided"
                                    : formatCurrency(
                                        product.price -
                                            product.unitCost,
                                    )}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                            <div className="flex items-center gap-2 text-slate-500">
                                <Boxes size={17} />

                                <p className="text-xs">
                                    Stock
                                </p>
                            </div>

                            <p className="mt-2 text-lg font-semibold text-white">
                                {product.stockQuantity}{" "}
                                {product.productType === "Digital" ? t("codes available") : t("units")}
                            </p>

                            <div className="mt-2">
                                <InventoryStatusBadge
                                    stockQuantity={product.stockQuantity}
                                />
                            </div>
                        </div>
                    </div>

                    {variants.length > 0 && (
                        <section className="mt-5 rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <p className="text-sm font-semibold text-violet-200">
                                        {t("Variants")}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-400">
                                        {t("Each variant has its own price, unit cost, stock and images.")}
                                    </p>
                                </div>
                                <span className="rounded-full border border-violet-400/20 bg-violet-400/10 px-2.5 py-1 text-xs font-semibold text-violet-200">
                                    {variants.length} {t("variants")}
                                </span>
                            </div>

                            <div className="mt-4 space-y-3">
                                {variants.map((variant) => {
                                    const expectedProfit = variant.unitCost === null
                                        ? null
                                        : variant.price - variant.unitCost;
                                    const primaryImage = variant.imageUrls?.[0] ?? null;

                                    return (
                                        <article
                                            key={`${variant.hex}:${variant.name}`}
                                            className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                                        >
                                            <div className="flex min-w-0 items-start gap-3">
                                                {primaryImage ? (
                                                    <img
                                                        src={primaryImage}
                                                        alt={variant.name}
                                                        className="h-12 w-12 shrink-0 rounded-xl border border-slate-700 object-cover"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <span
                                                        className="h-12 w-12 shrink-0 rounded-xl border border-slate-600 shadow-inner"
                                                        style={{ backgroundColor: variant.hex }}
                                                        title={variant.name}
                                                    />
                                                )}

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span
                                                            className="h-3 w-3 shrink-0 rounded-full border border-white/30"
                                                            style={{ backgroundColor: variant.hex }}
                                                            aria-hidden="true"
                                                        />
                                                        <h3 className="truncate text-sm font-semibold text-white">
                                                            {variant.name}
                                                        </h3>
                                                        {variant.sku && (
                                                            <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                                                                {variant.sku}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {primaryImage
                                                            ? `${variant.imageUrls.length} ${t("variant images")}`
                                                            : t("No variant image assigned")}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                                <div className="rounded-lg bg-slate-900/70 px-2.5 py-2">
                                                    <p className="text-[11px] text-slate-500">{t("Selling price")}</p>
                                                    <p className="mt-1 text-xs font-semibold text-white">{formatCurrency(variant.price)}</p>
                                                </div>
                                                <div className="rounded-lg bg-slate-900/70 px-2.5 py-2">
                                                    <p className="text-[11px] text-slate-500">{t("Unit cost")}</p>
                                                    <p className="mt-1 text-xs font-semibold text-white">
                                                        {variant.unitCost === null ? t("Not provided") : formatCurrency(variant.unitCost)}
                                                    </p>
                                                </div>
                                                <div className="rounded-lg bg-slate-900/70 px-2.5 py-2">
                                                    <p className="text-[11px] text-slate-500">{t("Expected unit profit")}</p>
                                                    <p className={[
                                                        "mt-1 text-xs font-semibold",
                                                        expectedProfit === null
                                                            ? "text-slate-500"
                                                            : expectedProfit >= 0
                                                                ? "text-emerald-300"
                                                                : "text-red-300",
                                                    ].join(" ")}>
                                                        {expectedProfit === null ? t("Not provided") : formatCurrency(expectedProfit)}
                                                    </p>
                                                </div>
                                                <div className="rounded-lg bg-slate-900/70 px-2.5 py-2">
                                                    <p className="text-[11px] text-slate-500">{t("Stock")}</p>
                                                    <p className={[
                                                        "mt-1 text-xs font-semibold",
                                                        variant.stockQuantity > 0 ? "text-white" : "text-amber-300",
                                                    ].join(" ")}>
                                                        {variant.stockQuantity} {t("units")}
                                                    </p>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {product.productType === "Digital" ? (
                        <div className="mt-5 rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4">
                            <p className="text-xs font-medium text-violet-300">{t("Digital delivery")}</p>
                            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {[
                                    ["Available", product.digitalAvailableCodeCount],
                                    ["Reserved", product.digitalReservedCodeCount],
                                    ["Delivered", product.digitalDeliveredCodeCount],
                                    ["Revoked", product.digitalRevokedCodeCount],
                                ].map(([label, value]) => (
                                    <div key={String(label)} className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-3">
                                        <p className="text-[11px] text-slate-500">{t(String(label))}</p>
                                        <p className="mt-1 text-sm font-semibold text-white">{Number(value)}</p>
                                    </div>
                                ))}
                            </div>
                            {product.digitalInstructions && (
                                <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                                    <p className="text-xs text-slate-500">{t("Customer instructions")}</p>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{product.digitalInstructions}</p>
                                </div>
                            )}
                        </div>
                    ) : (
                    <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                        <p className="text-xs font-medium text-slate-400">
                            Shipping details
                        </p>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-slate-500">
                                    Dimensions
                                </p>
                                <p className="mt-1 text-sm font-semibold text-white">
                                    {product.widthCM} × {product.heightCM} × {product.lengthCM} cm
                                </p>
                            </div>

                            <div className="grid grid-cols-3 gap-2 text-center">
                                {[
                                    ["Fragile", product.fragile],
                                    ["Inspection", product.allowInspection],
                                    ["Testing", product.allowTesting],
                                ].map(([label, enabled]) => (
                                    <div
                                        key={String(label)}
                                        className="rounded-xl border border-slate-800 bg-slate-950/60 px-2 py-3"
                                    >
                                        <p className="text-[11px] text-slate-500">
                                            {String(label)}
                                        </p>
                                        <p
                                            className={[
                                                "mt-1 text-xs font-semibold",
                                                enabled
                                                    ? "text-emerald-300"
                                                    : "text-slate-500",
                                            ].join(" ")}
                                        >
                                            {enabled ? "Yes" : "No"}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    )}

                    <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                        <p className="text-xs text-slate-500">
                            Last updated
                        </p>

                        <p className="mt-1 text-sm text-slate-300">
                            {new Date(
                                product.updatedAt,
                            ).toLocaleString()}
                        </p>
                    </div>

                    <div className="mt-7 flex justify-end gap-3 border-t border-slate-800 pt-6">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
                        >
                            Close
                        </button>

                        <button
                            type="button"
                            onClick={onEdit}
                            className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 cursor-pointer"
                        >
                            Edit product
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

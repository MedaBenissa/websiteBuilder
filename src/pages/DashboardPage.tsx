import {
    AlertTriangle,
    ArrowDownRight,
    ArrowRight,
    ArrowUpRight,
    Boxes,
    CircleDollarSign,
    CircleGauge,
    Package,
    PackageCheck,
    RefreshCw,
    ShoppingBag,
    Store,
    TrendingUp,
    Truck,
    WalletCards,
    type LucideIcon,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Link,
} from "react-router";

import {
    useAuth,
} from "@clerk/react";

import AppLayout from "../Components/layout/AppLayout/AppLayout";
import SalesOverviewCard from "../Components/Dashboard/SalesOverviewCard";

import {
    useCurrentUser,
} from "../Context/CurrentUserContext";

import {
    useMerchant,
} from "../Context/MerchantContext";

import {
    useI18n,
} from "../i18n/I18nProvider";

import {
    getDashboardSummary,
    type DashboardInventoryItem,
    type DashboardMetric,
    type DashboardRecentOrder,
    type DashboardStatusCount,
    type DashboardSummary,
    type DashboardTopProduct,
} from "../services/dashboardApi";
import {
    getBillingSummary,
    type BillingSummary,
} from "../services/subscriptionApi";

type DashboardDays = 7 | 30 | 90;

type AttentionTone =
    | "rose"
    | "amber"
    | "violet"
    | "cyan";

interface AttentionItem {
    key: string;
    title: string;
    description: string;
    count?: number;
    to: string;
    tone: AttentionTone;
    icon: LucideIcon;
}

interface MetricCardProps {
    title: string;
    value: string;
    description: string;
    metric: DashboardMetric | null;
    icon: LucideIcon;
    loading: boolean;
}

const PERIOD_OPTIONS: DashboardDays[] = [7, 30, 90];

const attentionToneClass: Record<AttentionTone, string> = {
    rose: "border-[#D98A16]/45 bg-[#D98A16]/[0.08] text-[#F6C36E]",
    amber: "border-[#D98A16]/45 bg-[#D98A16]/[0.08] text-[#F6C36E]",
    violet: "border-[#D98A16]/45 bg-[#D98A16]/[0.08] text-[#F6C36E]",
    cyan: "border-slate-700 bg-white/[0.035] text-slate-200",
};

function formatCurrency(
    value: number,
    currencyCode: string,
    locale: "ar" | "en",
): string {
    try {
        return new Intl.NumberFormat(
            locale === "ar" ? "ar-LY" : "en-US",
            {
                style: "currency",
                currency: currencyCode,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            },
        ).format(value);
    } catch {
        return `${currencyCode} ${value.toFixed(2)}`;
    }
}

function formatDateTime(
    value: string | null,
    locale: "ar" | "en",
): string {
    if (!value) {
        return "—";
    }

    return new Date(value).toLocaleString(
        locale === "ar" ? "ar-LY" : "en-GB",
        {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
        },
    );
}

function titleCase(value: string): string {
    return value
        .replaceAll("_", "-")
        .split("-")
        .filter(Boolean)
        .map(
            (part) =>
                part.charAt(0).toUpperCase() +
                part.slice(1).toLowerCase(),
        )
        .join(" ");
}

function statusCount(
    values: DashboardStatusCount[],
    status: string,
): number {
    const normalized = status.toLowerCase();

    return (
        values.find(
            (value) =>
                value.status.toLowerCase() === normalized,
        )?.count ?? 0
    );
}

function MetricChange({
    metric,
}: {
    metric: DashboardMetric | null;
}) {
    const { t } = useI18n();

    if (!metric) {
        return (
            <span className="text-xs text-slate-600">
                {t("Comparison unavailable")}
            </span>
        );
    }

    const change = metric.percentageChange;
    const positive = change > 0;
    const negative = change < 0;
    const Icon = positive
        ? ArrowUpRight
        : negative
          ? ArrowDownRight
          : CircleGauge;

    return (
        <span
            className={[
                "inline-flex items-center gap-1 text-xs font-semibold",
                positive || negative
                    ? "text-[#F6C36E]"
                    : "text-slate-400",
            ].join(" ")}
        >
            <Icon size={13} />
            {Math.abs(change).toFixed(1)}%
            <span className="font-normal text-slate-400">
                {t("vs previous period")}
            </span>
        </span>
    );
}

function MetricCard({
    title,
    value,
    description,
    metric,
    icon: Icon,
    loading,
}: MetricCardProps) {
    const { t } = useI18n();

    return (
        <article className="group relative overflow-hidden rounded-2xl border border-[#163651] bg-[#0B1F33] p-5 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:border-[#D98A16]/60 hover:shadow-black/20">
            <div className="absolute inset-x-5 top-0 h-px bg-[#D98A16]/60 opacity-0 transition group-hover:opacity-100" />

            <div className="relative flex items-start justify-between gap-4">
                <div
                    className="grid h-11 w-11 place-items-center rounded-xl border border-[#D98A16]/45 bg-[#D98A16]/10 text-[#F6C36E]"
                >
                    <Icon size={20} strokeWidth={1.8} />
                </div>

                <span className="rounded-md border border-[#D98A16]/35 bg-transparent px-2 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-[#F6C36E]">
                    {t("KPI")}
                </span>
            </div>

            <p className="relative mt-5 text-sm font-medium text-slate-300">
                {t(title)}
            </p>

            <p className="relative mt-1 text-2xl font-bold tracking-tight text-white">
                {loading ? "—" : value}
            </p>

            <p className="relative mt-2 min-h-5 text-xs leading-5 text-slate-400">
                {t(description)}
            </p>

            <div className="relative mt-3 border-t border-white/10 pt-3">
                <MetricChange metric={metric} />
            </div>
        </article>
    );
}

function AttentionPanel({
    items,
}: {
    items: AttentionItem[];
}) {
    const { t } = useI18n();

    return (
        <article className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <AlertTriangle
                            size={18}
                            className={
                                items.length > 0
                                    ? "text-[#F6C36E]"
                                    : "text-slate-300"
                            }
                        />
                        <h2 className="font-semibold text-white">
                            {t("Needs your attention")}
                        </h2>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                        {items.length > 0
                            ? t("Resolve these items to keep the store running smoothly.")
                            : t("There are no urgent issues right now.")}
                    </p>
                </div>

                <span className="grid h-7 min-w-7 place-items-center rounded-md border border-slate-700 bg-slate-950/45 px-1.5 text-xs font-black text-slate-300">
                    {items.length}
                </span>
            </div>

            {items.length === 0 ? (
                <div className="mt-5 flex min-h-28 items-center justify-center rounded-2xl border border-dashed border-[#D98A16]/35 bg-[#D98A16]/[0.045] px-6 text-center">
                    <div>
                        <PackageCheck
                            size={24}
                            className="mx-auto text-[#F6C36E]"
                        />
                        <p className="mt-3 text-sm font-semibold text-slate-200">
                            {t("Everything looks healthy")}
                        </p>
                    </div>
                </div>
            ) : (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {items.map((item) => {
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.key}
                                to={item.to}
                                className={`group flex items-start gap-3 rounded-2xl border p-4 transition hover:-translate-y-0.5 ${attentionToneClass[item.tone]}`}
                            >
                                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-current/15 bg-black/10">
                                    <Icon size={18} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-3">
                                        <p className="text-sm font-semibold">
                                            {item.title}
                                        </p>
                                        {item.count !== undefined && (
                                            <span className="grid h-5 min-w-5 place-items-center rounded-md bg-black/15 px-1 text-[10px] font-black">
                                                {item.count}
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1 text-xs leading-5 opacity-65">
                                        {item.description}
                                    </p>
                                </div>

                                <ArrowRight
                                    size={15}
                                    className="mt-1 shrink-0 opacity-55 transition group-hover:translate-x-0.5 group-hover:opacity-100 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                                />
                            </Link>
                        );
                    })}
                </div>
            )}
        </article>
    );
}

function StatusBreakdown({
    title,
    description,
    statuses,
    icon: Icon,
}: {
    title: string;
    description: string;
    statuses: DashboardStatusCount[];
    icon: LucideIcon;
}) {
    const { t } = useI18n();
    const total = statuses.reduce(
        (sum, value) => sum + value.count,
        0,
    );

    return (
        <article className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <Icon size={18} strokeWidth={1.8} className="text-[#F6C36E]" />
                        <h2 className="font-semibold text-white">
                            {t(title)}
                        </h2>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                        {t(description)}
                    </p>
                </div>
                <span className="grid h-7 min-w-7 place-items-center rounded-md border border-[#D98A16]/35 bg-[#D98A16]/10 px-1.5 text-xs font-black text-[#F6C36E]">
                    {total}
                </span>
            </div>

            <div className="mt-5 space-y-3">
                {statuses.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-800 px-4 py-8 text-center text-sm text-slate-600">
                        {t("No status data yet")}
                    </p>
                ) : (
                    statuses.map((value) => {
                        const percentage = total > 0
                            ? (value.count / total) * 100
                            : 0;
                        return (
                            <div key={value.status}>
                                <div className="flex items-center justify-between gap-3 text-xs">
                                    <span className="font-medium text-slate-300">
                                        {t(titleCase(value.status))}
                                    </span>
                                    <span className="font-semibold text-slate-500">
                                        {value.count}
                                    </span>
                                </div>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                                    <div
                                        className="h-full rounded-full bg-[#D98A16]"
                                        style={{ width: `${Math.max(percentage, value.count > 0 ? 3 : 0)}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </article>
    );
}

function RecentOrdersCard({
    orders,
    currencyCode,
}: {
    orders: DashboardRecentOrder[];
    currencyCode: string;
}) {
    const { locale, t } = useI18n();

    return (
        <article className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/65">
            <header className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-5 sm:px-6">
                <div>
                    <h2 className="font-semibold text-white">
                        {t("Recent orders")}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        {t("The latest customer activity across your store.")}
                    </p>
                </div>
                <Link
                    to="/orders"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#F6C36E] transition hover:text-white"
                >
                    {t("View all")}
                    <ArrowRight size={14} className="rtl:rotate-180" />
                </Link>
            </header>

            {orders.length === 0 ? (
                <div className="grid min-h-60 place-items-center px-6 text-center">
                    <div>
                        <ShoppingBag
                            size={24}
                            className="mx-auto text-slate-600"
                        />
                        <p className="mt-3 text-sm font-medium text-slate-400">
                            {t("No orders yet")}
                        </p>
                    </div>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px]">
                        <thead className="bg-slate-950/35 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
                            <tr>
                                <th className="px-5 py-3 text-start sm:px-6">
                                    {t("Order")}
                                </th>
                                <th className="px-4 py-3 text-start">
                                    {t("Customer")}
                                </th>
                                <th className="px-4 py-3 text-start">
                                    {t("Total")}
                                </th>
                                <th className="px-4 py-3 text-start">
                                    {t("Status")}
                                </th>
                                <th className="px-4 py-3 text-start">
                                    {t("Darb shipment")}
                                </th>
                                <th className="px-5 py-3 text-end sm:px-6">
                                    {t("Created")}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                            {orders.map((order) => (
                                <tr
                                    key={order.id}
                                    className="transition hover:bg-slate-800/30"
                                >
                                    <td className="px-5 py-4 sm:px-6">
                                        <Link
                                            to="/orders"
                                            className="font-mono text-sm font-semibold text-white hover:text-[#F6C36E]"
                                        >
                                            #{String(order.id).padStart(6, "0")}
                                        </Link>
                                    </td>
                                    <td className="max-w-48 truncate px-4 py-4 text-sm text-slate-300">
                                        {order.customerName || t("Customer")}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-white">
                                        {formatCurrency(
                                            order.totalAmount,
                                            currencyCode,
                                            locale,
                                        )}
                                    </td>
                                    <td className="px-4 py-4">
                                        <span className="inline-flex rounded-full border border-slate-700 bg-slate-950/45 px-2.5 py-1 text-xs font-semibold text-slate-300">
                                            {t(titleCase(order.orderStatus))}
                                        </span>
                                    </td>
                                    <td className="px-4 py-4">
                                        <span className="inline-flex rounded-md border border-[#D98A16]/35 bg-[#D98A16]/10 px-2.5 py-1 text-xs font-bold text-[#F6C36E]">
                                            {t(titleCase(order.darbStatus))}
                                        </span>
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-4 text-end text-xs text-slate-500 sm:px-6">
                                        {formatDateTime(order.createdAt, locale)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </article>
    );
}

function InventoryHealthCard({
    summary,
}: {
    summary: DashboardSummary;
}) {
    const { t } = useI18n();
    const inventory = summary.inventory;

    return (
        <article className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <Boxes size={18} strokeWidth={1.8} className="text-[#F6C36E]" />
                        <h2 className="font-semibold text-white">
                            {t("Inventory health")}
                        </h2>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                        {t("Products that may need restocking.")}
                    </p>
                </div>
                <Link
                    to="/products"
                    className="text-xs font-semibold text-[#F6C36E] hover:text-white"
                >
                    {t("Manage")}
                </Link>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
                {[
                    [t("Active"), inventory.activeProducts, "text-white"],
                    [t("Low stock"), inventory.lowStockProducts, "text-[#F6C36E]"],
                    [t("Out of stock"), inventory.outOfStockProducts, "text-slate-300"],
                ].map(([label, count, style]) => (
                    <div
                        key={String(label)}
                        className="rounded-xl border border-slate-800 bg-slate-950/35 px-3 py-3 text-center"
                    >
                        <p className={`text-xl font-bold ${style}`}>
                            {Number(count).toLocaleString()}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-600">
                            {label}
                        </p>
                    </div>
                ))}
            </div>

            <div className="mt-5 space-y-2">
                {inventory.alerts.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#D98A16]/35 bg-[#D98A16]/[0.045] px-4 py-6 text-center text-sm text-slate-200">
                        {t("Stock levels look healthy")}
                    </div>
                ) : (
                    inventory.alerts.map((item: DashboardInventoryItem) => (
                        <Link
                            key={item.id}
                            to="/products"
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/30 px-3 py-3 transition hover:border-slate-700"
                        >
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-slate-300">
                                    {item.name}
                                </p>
                                <p className="mt-1 text-xs text-slate-600">
                                    {t(item.status === "OUT_OF_STOCK" ? "Out of stock" : "Low stock")}
                                </p>
                            </div>
                            <span
                                className={[
                                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-bold",
                                    item.status === "OUT_OF_STOCK"
                                        ? "bg-rose-500/10 text-rose-300"
                                        : "bg-[#D98A16]/10 text-[#F6C36E]",
                                ].join(" ")}
                            >
                                {item.stockQuantity}
                            </span>
                        </Link>
                    ))
                )}
            </div>
        </article>
    );
}

function TopProductsCard({
    products,
    currencyCode,
}: {
    products: DashboardTopProduct[];
    currencyCode: string;
}) {
    const { locale, t } = useI18n();

    return (
        <article className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <TrendingUp size={18} strokeWidth={1.8} className="text-[#F6C36E]" />
                        <h2 className="font-semibold text-white">
                            {t("Top products")}
                        </h2>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                        {t("Best-selling products in the selected period.")}
                    </p>
                </div>
                <Link
                    to="/products"
                    className="text-xs font-semibold text-[#F6C36E] hover:text-white"
                >
                    {t("View products")}
                </Link>
            </div>

            <div className="mt-5 space-y-2">
                {products.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-800 px-4 py-8 text-center text-sm text-slate-600">
                        {t("Product sales will appear here after orders are placed.")}
                    </div>
                ) : (
                    products.map((product, index) => (
                        <div
                            key={product.productId}
                            className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/30 px-3 py-3"
                        >
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#D98A16]/35 bg-[#D98A16]/10 text-sm font-bold text-[#F6C36E]">
                                {index + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-300">
                                    {product.productName}
                                </p>
                                <p className="mt-1 text-xs text-slate-600">
                                    {product.unitsSold} {t("sold")} · {t("Stock")} {product.stockQuantity ?? "—"}
                                </p>
                            </div>
                            <p className="shrink-0 text-sm font-semibold text-white">
                                {formatCurrency(
                                    product.revenue,
                                    currencyCode,
                                    locale,
                                )}
                            </p>
                        </div>
                    ))
                )}
            </div>
        </article>
    );
}

function CommerceHealthCard({
    summary,
}: {
    summary: DashboardSummary;
}) {
    const { locale, t } = useI18n();
    const storefrontPublished =
        summary.storefront.status.toLowerCase() === "published";
    const darbConnected =
        summary.darb.connectionStatus.toLowerCase() === "connected";

    return (
        <article className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 sm:p-6">
            <div>
                <div className="flex items-center gap-2">
                    <CircleGauge size={18} strokeWidth={1.8} className="text-[#F6C36E]" />
                    <h2 className="font-semibold text-white">
                        {t("Commerce health")}
                    </h2>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                    {t("Storefront and delivery integration status.")}
                </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/35 p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Store size={17} strokeWidth={1.8} className="text-[#F6C36E]" />
                            <p className="text-sm font-semibold text-slate-200">
                                {t("Storefront")}
                            </p>
                        </div>
                        <span
                            className={[
                                "rounded-md px-2.5 py-1 text-[10px] font-bold",
                                storefrontPublished
                                    ? "border border-[#D98A16]/45 bg-[#D98A16]/10 text-[#F6C36E]"
                                    : "border border-slate-700 bg-slate-800/70 text-slate-300",
                            ].join(" ")}
                        >
                            {t(titleCase(summary.storefront.status))}
                        </span>
                    </div>
                    <dl className="mt-4 space-y-2 text-xs">
                        <div className="flex justify-between gap-3">
                            <dt className="text-slate-600">{t("Theme")}</dt>
                            <dd className="text-slate-400">
                                {summary.storefront.themePreset
                                    ? t(titleCase(summary.storefront.themePreset))
                                    : "—"}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-slate-600">{t("Last published")}</dt>
                            <dd className="text-end text-slate-400">
                                {formatDateTime(summary.storefront.publishedAt, locale)}
                            </dd>
                        </div>
                    </dl>
                    <Link
                        to="/store"
                        className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#F6C36E] hover:text-white"
                    >
                        {summary.storefront.hasUnpublishedChanges
                            ? t("Review unpublished changes")
                            : t("Manage storefront")}
                        <ArrowRight size={13} className="rtl:rotate-180" />
                    </Link>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-950/35 p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Truck size={17} strokeWidth={1.8} className="text-[#F6C36E]" />
                            <p className="text-sm font-semibold text-slate-200">
                                {t("Darb Assabil")}
                            </p>
                        </div>
                        <span
                            className={[
                                "rounded-md px-2.5 py-1 text-[10px] font-bold",
                                darbConnected
                                    ? "border border-[#D98A16]/45 bg-[#D98A16]/10 text-[#F6C36E]"
                                    : "border border-slate-700 bg-slate-800/70 text-slate-400",
                            ].join(" ")}
                        >
                            {t(titleCase(summary.darb.connectionStatus))}
                        </span>
                    </div>
                    <dl className="mt-4 space-y-2 text-xs">
                        <div className="flex justify-between gap-3">
                            <dt className="text-slate-600">{t("Active shipments")}</dt>
                            <dd className="font-semibold text-slate-300">
                                {summary.darb.activeShipments}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-slate-600">{t("Failed shipments")}</dt>
                            <dd className="font-semibold text-rose-300">
                                {summary.darb.failedShipments}
                            </dd>
                        </div>
                    </dl>
                    <Link
                        to="/merchant/integrations"
                        className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#F6C36E] hover:text-white"
                    >
                        {t("Integration settings")}
                        <ArrowRight size={13} className="rtl:rotate-180" />
                    </Link>
                </div>
            </div>
        </article>
    );
}

export default function DashboardPage() {
    const { currentUser } = useCurrentUser();
    const { activeMerchant } = useMerchant();
    const { getToken } = useAuth();
    const { locale, t } = useI18n();

    const merchantId = activeMerchant?.id ?? null;
    const [days, setDays] = useState<DashboardDays>(30);
    const [summary, setSummary] =
        useState<DashboardSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [billingSummary, setBillingSummary] = useState<BillingSummary | null>(null);
    const loadedRequestRef = useRef<string | null>(null);

    useEffect(() => {
        if (merchantId === null) { setBillingSummary(null); return; }
        let cancelled = false;
        void getBillingSummary(getToken, merchantId)
            .then((value) => { if (!cancelled) setBillingSummary(value); })
            .catch(() => { if (!cancelled) setBillingSummary(null); });
        return () => { cancelled = true; };
    }, [merchantId, getToken]);

    const loadDashboard = useCallback(
        async (force = false) => {
            if (merchantId === null) {
                setSummary(null);
                setLoading(false);
                return;
            }

            const requestKey = `${merchantId}:${days}`;

            if (!force && loadedRequestRef.current === requestKey) {
                return;
            }

            loadedRequestRef.current = requestKey;
            setLoading(true);
            setError(null);

            try {
                const result = await getDashboardSummary(
                    getToken,
                    merchantId,
                    days,
                );
                setSummary(result);
            } catch (exception) {
                loadedRequestRef.current = null;
                setError(
                    exception instanceof Error
                        ? exception.message
                        : t("Could not load dashboard analytics."),
                );
            } finally {
                setLoading(false);
            }
        },
        [days, getToken, merchantId, t],
    );

    useEffect(() => {
        void loadDashboard();
    }, [loadDashboard]);

    const attentionItems = useMemo<AttentionItem[]>(() => {
        if (!summary) {
            return [];
        }

        const items: AttentionItem[] = [];
        const pendingOrders = statusCount(
            summary.orderStatuses,
            "Pending",
        );

        if (pendingOrders > 0) {
            items.push({
                key: "pending-orders",
                title: t("Orders waiting for confirmation"),
                description: t("Review new orders and confirm the ones ready to process."),
                count: pendingOrders,
                to: "/orders",
                tone: "violet",
                icon: ShoppingBag,
            });
        }

        const bankTransfersAwaitingReview = statusCount(
            summary.paymentStatuses,
            "AwaitingReview",
        );

        if (bankTransfersAwaitingReview > 0) {
            items.push({
                key: "bank-transfer-review",
                title: t("Bank transfers awaiting review"),
                description: t("Check the merchant bank account and confirm payment before sending these orders to Darb."),
                count: bankTransfersAwaitingReview,
                to: "/orders",
                tone: "cyan",
                icon: WalletCards,
            });
        }

        if (summary.darb.failedShipments > 0) {
            items.push({
                key: "darb-failed",
                title: t("Darb shipments failed"),
                description: t("Open Orders to retry or review failed shipment attempts."),
                count: summary.darb.failedShipments,
                to: "/orders",
                tone: "rose",
                icon: Truck,
            });
        }

        const stockIssues =
            summary.inventory.lowStockProducts +
            summary.inventory.outOfStockProducts;

        if (stockIssues > 0) {
            items.push({
                key: "stock",
                title: t("Products need restocking"),
                description: t("Low or unavailable inventory may prevent customers from ordering."),
                count: stockIssues,
                to: "/products",
                tone: "amber",
                icon: Package,
            });
        }

        if (
            summary.storefront.status.toLowerCase() !== "published" ||
            summary.storefront.hasUnpublishedChanges
        ) {
            items.push({
                key: "storefront",
                title: summary.storefront.status.toLowerCase() === "published"
                    ? t("Storefront changes are unpublished")
                    : t("Storefront is not published"),
                description: t("Review the website and publish when it is ready for customers."),
                to: "/store",
                tone: "cyan",
                icon: Store,
            });
        }

        if (!summary.grossProfitComplete) {
            items.push({
                key: "costs",
                title: t("Some product costs are missing"),
                description: t("Add unit costs to calculate accurate gross profit."),
                to: "/products",
                tone: "amber",
                icon: CircleDollarSign,
            });
        }

        return items.slice(0, 6);
    }, [summary, t]);

    if (!activeMerchant) {
        return null;
    }

    const merchant = activeMerchant;
    const displayName = currentUser?.firstName ?? t("there");
    const totalProducts = summary?.inventory.totalProducts ?? 0;
    const currentOrders = summary?.orders.current ?? 0;
    const hasOrders = currentOrders > 0;

    return (
        <AppLayout
            title={merchant.name}
            subtitle={`/${merchant.slug}`}
            contentMode="workspace"
        >
            <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                {billingSummary?.status === "Trialing" && (
                    <Link to="/merchant/billing" className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-violet-500/25 bg-violet-500/10 px-4 py-3 text-sm text-violet-100 transition hover:bg-violet-500/15">
                        <span><strong>{t("Your 2-month free trial is active.")}</strong> {t("Trial ends")} {new Date(billingSummary.trialEndsAt).toLocaleDateString()}.</span>
                        <span className="shrink-0 font-semibold text-violet-300">{t("View billing")}</span>
                    </Link>
                )}
                {billingSummary?.status === "Expired" && (
                    <Link to="/merchant/billing" className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100 transition hover:bg-rose-500/15">
                        <span><strong>Your subscription expired.</strong> Your storefront is unavailable until you renew.</span>
                        <span className="shrink-0 font-semibold text-rose-200">Renew now</span>
                    </Link>
                )}
                {error && (
                    <div className="mb-5 flex items-start justify-between gap-4 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => void loadDashboard(true)}
                            className="shrink-0 font-semibold text-rose-100 underline underline-offset-4"
                        >
                            {t("Retry")}
                        </button>
                    </div>
                )}

                <section className="overflow-hidden rounded-3xl border border-[#163651] border-s-4 border-s-[#D98A16] bg-[#0B1F33] p-6 shadow-2xl shadow-black/15 sm:p-8">
                    <div className="flex flex-col justify-between gap-8 xl:flex-row xl:items-center">
                        <div className="max-w-3xl">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-2 rounded-md border border-[#D98A16]/45 bg-[#D98A16]/10 px-3 py-1 text-xs font-bold text-[#F6C36E]">
                                    <span className="h-1.5 w-1.5 rounded-sm bg-[#D98A16]" />
                                    {t(titleCase(merchant.status))}
                                </span>
                                {summary?.storefront.status && (
                                    <span className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-slate-300">
                                        {t("Storefront")}: {t(titleCase(summary.storefront.status))}
                                    </span>
                                )}
                            </div>

                            <p className="mt-6 text-sm font-bold text-[#F6C36E]">
                                {t("Welcome")}, {displayName}
                            </p>
                            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                                {hasOrders
                                    ? t("Your commerce overview")
                                    : t("Your store is ready to grow")}
                            </h1>
                            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
                                {totalProducts > 0
                                    ? `${totalProducts.toLocaleString()} ${t("products in your catalog")} · ${Math.round(currentOrders).toLocaleString()} ${t("orders in this period")}`
                                    : t("Your commerce workspace has been created. Start by adding the products you want to sell.")}
                            </p>

                            <div className="mt-7 flex flex-wrap gap-3">
                                <Link
                                    to={hasOrders ? "/orders" : "/products"}
                                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#D98A16] px-5 text-sm font-bold text-[#0B1F33] shadow-lg shadow-black/15 transition hover:bg-[#F6C36E]"
                                >
                                    {hasOrders
                                        ? t("Manage orders")
                                        : t("Add first product")}
                                    <ArrowRight size={17} className="rtl:rotate-180" />
                                </Link>
                                <Link
                                    to="/store"
                                    className="inline-flex min-h-11 items-center rounded-xl border border-white/20 bg-white/[0.04] px-5 text-sm font-semibold text-slate-200 transition hover:border-[#D98A16]/60 hover:text-white"
                                >
                                    {t("Manage storefront")}
                                </Link>
                            </div>
                        </div>

                        <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#07131F] p-4 sm:p-5">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                                        {t("Dashboard period")}
                                    </p>
                                    <p className="mt-1 text-sm text-slate-400">
                                        {t("Compare this period with the previous matching period.")}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => void loadDashboard(true)}
                                    disabled={loading}
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 px-3 text-xs font-semibold text-slate-200 transition hover:border-[#D98A16]/60 hover:bg-white/[0.06] disabled:opacity-50"
                                >
                                    <RefreshCw
                                        size={14}
                                        className={loading ? "animate-spin" : ""}
                                    />
                                    {t("Refresh")}
                                </button>
                            </div>

                            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-black/20 p-1">
                                {PERIOD_OPTIONS.map((option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        onClick={() => setDays(option)}
                                        className={[
                                            "min-h-10 rounded-lg text-xs font-semibold transition",
                                            days === option
                                                ? "rounded-lg bg-[#D98A16] text-[#0B1F33] shadow-sm"
                                                : "rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-slate-100",
                                        ].join(" ")}
                                    >
                                        {option} {t("days")}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        title="Revenue"
                        value={formatCurrency(summary?.revenue.current ?? 0, merchant.currencyCode, locale)}
                        description="Paid, non-cancelled orders"
                        metric={summary?.revenue ?? null}
                        icon={WalletCards}
                        loading={loading && !summary}
                    />
                    <MetricCard
                        title="Gross profit"
                        value={formatCurrency(summary?.grossProfit.current ?? 0, merchant.currencyCode, locale)}
                        description={summary?.grossProfitComplete === false
                            ? "Some product costs are missing"
                            : "Revenue after product costs"}
                        metric={summary?.grossProfit ?? null}
                        icon={TrendingUp}
                        loading={loading && !summary}
                    />
                    <MetricCard
                        title="Orders"
                        value={Math.round(summary?.orders.current ?? 0).toLocaleString()}
                        description="Non-cancelled orders in this period"
                        metric={summary?.orders ?? null}
                        icon={ShoppingBag}
                        loading={loading && !summary}
                    />
                    <MetricCard
                        title="Average order value"
                        value={formatCurrency(summary?.averageOrderValue.current ?? 0, merchant.currencyCode, locale)}
                        description="Average value of paid orders"
                        metric={summary?.averageOrderValue ?? null}
                        icon={CircleDollarSign}
                        loading={loading && !summary}
                    />
                </section>

                {summary && (
                    <>
                        <section className="mt-6">
                            <AttentionPanel items={attentionItems} />
                        </section>

                        <section className="mt-6 grid gap-6 xl:grid-cols-[1.55fr_0.8fr]">
                            <SalesOverviewCard
                                currencyCode={merchant.currencyCode}
                                days={summary.days}
                                data={summary.performance}
                            />
                            <div className="grid gap-6">
                                <StatusBreakdown
                                    title="Order status"
                                    description="Current order workflow across the store."
                                    statuses={summary.orderStatuses}
                                    icon={ShoppingBag}
                                />
                                <StatusBreakdown
                                    title="Darb shipment status"
                                    description="Latest known delivery states from Darb Assabil."
                                    statuses={summary.darbStatuses}
                                    icon={Truck}
                                />
                            </div>
                        </section>

                        <section className="mt-6">
                            <RecentOrdersCard
                                orders={summary.recentOrders}
                                currencyCode={merchant.currencyCode}
                            />
                        </section>

                        <section className="mt-6 grid gap-6 xl:grid-cols-3">
                            <InventoryHealthCard summary={summary} />
                            <TopProductsCard
                                products={summary.topProducts}
                                currencyCode={merchant.currencyCode}
                            />
                            <CommerceHealthCard summary={summary} />
                        </section>
                    </>
                )}

                {!summary && loading && (
                    <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, index) => (
                            <div
                                key={index}
                                className="flex h-48 animate-pulse flex-col justify-between rounded-2xl border border-[#163651] bg-[#0B1F33] p-5"
                            ><span className="h-10 w-10 rounded-xl bg-white/10" /><span className="h-3 w-2/3 rounded bg-white/10" /><span className="text-xs font-medium text-slate-500">{t("Loading dashboard...")}</span></div>
                        ))}
                    </section>
                )}
            </main>
        </AppLayout>
    );
}

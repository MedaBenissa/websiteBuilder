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
    CircleAlert,
    Eye,
    FileSpreadsheet,
    LoaderCircle,
    Mail,
    Phone,
    RefreshCw,
    Send,
    ShoppingBag,
    Truck,
    StickyNote,
    UserRound,
} from "lucide-react";

import AppLayout from "../Components/layout/AppLayout/AppLayout";
import CreateDarbShipmentModal from "../Components/orders/CreateDarbShipmentModal";
import OrderDetailsModal from "../Components/orders/OrderDetailsModal";

import {
    useMerchant,
} from "../Context/MerchantContext";
import {
    useI18n,
} from "../i18n/I18nProvider";

import {
    approveBankTransferPayment,
    cancelOrder,
    createDarbAssabilShipment,
    getAllOrders,
    getOrder,
    syncDarbAssabilShipment,
    getOrders,
    rejectBankTransferPayment,
    updateOrderStatus,
    updatePaymentStatus,
    type Order,
    type OrderStatus,
    type PaginationResponse,
    type PaymentStatus,
} from "../services/orderApi";

import {
    exportDateStamp,
    exportRowsToExcel,
} from "../utils/excelExport";

const PAGE_SIZE = 10;

/**
 * These fields should also be present in the backend summary converter.
 * They remain optional here so an older backend response still renders.
 */
type OrderTableRecord = Order & {
    customerId?: number | null;
    customerPhone?: string | null;
    notes?: string | null;
    subtotal?: number;
    shippingAmount?: number;
    updatedAt?: string;
};

function orderStatusClass(
    status: Order["orderStatus"],
): string {
    switch (status) {
        case "Confirmed":
            return "border-blue-500/20 bg-blue-500/10 text-blue-300";
        case "Completed":
            return "border-emerald-500/20 bg-emerald-500/10 text-emerald-300";
        case "Cancelled":
            return "border-rose-500/20 bg-rose-500/10 text-rose-300";
        default:
            return "border-amber-500/20 bg-amber-500/10 text-amber-300";
    }
}

function paymentStatusClass(
    status: Order["paymentStatus"],
): string {
    switch (status) {
        case "Paid":
            return "border-emerald-500/20 bg-emerald-500/10 text-emerald-300";
        case "AwaitingReview":
            return "border-cyan-500/20 bg-cyan-500/10 text-cyan-300";
        case "Failed":
            return "border-rose-500/20 bg-rose-500/10 text-rose-300";
        case "Refunded":
            return "border-violet-500/20 bg-violet-500/10 text-violet-300";
        case "Cancelled":
            return "border-slate-500/30 bg-slate-500/10 text-slate-300";
        default:
            return "border-amber-500/20 bg-amber-500/10 text-amber-300";
    }
}

function shipmentStatusClass(status: string): string {
    switch (status) {
        case "Created":
            return "border-emerald-500/20 bg-emerald-500/10 text-emerald-300";
        case "Failed":
            return "border-rose-500/20 bg-rose-500/10 text-rose-300";
        case "Creating":
            return "border-sky-500/20 bg-sky-500/10 text-sky-300";
        default:
            return "border-slate-700 bg-slate-800/70 text-slate-400";
    }
}

function formatOrderNumber(
    orderId: number,
): string {
    return `#${orderId
        .toString()
        .padStart(6, "0")}`;
}

function formatDateTime(value: string): {
    date: string;
    time: string;
} {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return {
            date: "Unknown date",
            time: "",
        };
    }

    return {
        date: date.toLocaleDateString(
            "en-US",
            {
                year: "numeric",
                month: "short",
                day: "numeric",
            },
        ),
        time: date.toLocaleTimeString(
            "en-US",
            {
                hour: "2-digit",
                minute: "2-digit",
            },
        ),
    };
}

export default function OrdersPage() {
    const { getToken } = useAuth();
    const { activeMerchant } = useMerchant();
    const { t } = useI18n();

    const merchantId =
        activeMerchant?.id ?? null;

    const [pagination, setPagination] =
        useState<PaginationResponse<Order>>({
            content: [],
            page: 0,
            size: PAGE_SIZE,
            totalElements: 0,
            totalPages: 0,
            first: true,
            last: true,
            hasNext: false,
            hasPrevious: false,
        });
    const [page, setPage] = useState(0);
    const [loading, setLoading] =
        useState(true);
    const [exporting, setExporting] =
        useState(false);
    const [error, setError] =
        useState<string | null>(null);
    const [selectedOrder, setSelectedOrder] =
        useState<Order | null>(null);
    const [loadingOrderId, setLoadingOrderId] =
        useState<number | null>(null);
    const [updatingOrder, setUpdatingOrder] =
        useState(false);
    const [actionError, setActionError] =
        useState<string | null>(null);
    const [sendingOrderId, setSendingOrderId] =
        useState<number | null>(null);
    const [syncingOrderId, setSyncingOrderId] =
        useState<number | null>(null);
    const [shipmentError, setShipmentError] =
        useState<string | null>(null);
    const [shipmentNotice, setShipmentNotice] =
        useState<string | null>(null);
    const [
        darbConfirmationOrder,
        setDarbConfirmationOrder,
    ] = useState<Order | null>(null);

    const loadedRequestRef =
        useRef<string | null>(null);
    const previousMerchantIdRef =
        useRef<number | null>(null);

    useEffect(() => {
        if (merchantId === null) {
            return;
        }

        if (
            previousMerchantIdRef.current ===
            merchantId
        ) {
            return;
        }

        previousMerchantIdRef.current =
            merchantId;
        loadedRequestRef.current = null;
        setPage(0);
        setPagination({
            content: [],
            page: 0,
            size: PAGE_SIZE,
            totalElements: 0,
            totalPages: 0,
            first: true,
            last: true,
            hasNext: false,
            hasPrevious: false,
        });
    }, [merchantId]);

    const loadOrders = useCallback(
        async (force = false, silent = false) => {
            if (merchantId === null) {
                return;
            }

            const requestKey =
                `${merchantId}:${page}:${PAGE_SIZE}`;

            if (
                !force &&
                loadedRequestRef.current ===
                    requestKey
            ) {
                return;
            }

            loadedRequestRef.current = requestKey;

            try {
                if (!silent) setLoading(true);
                setError(null);

                const result = await getOrders(
                    getToken,
                    merchantId,
                    page,
                    PAGE_SIZE,
                );

                setPagination(result);
            } catch (exception) {
                loadedRequestRef.current = null;
                setError(
                    exception instanceof Error
                        ? exception.message
                        : "Could not load orders.",
                );
            } finally {
                if (!silent) setLoading(false);
            }
        },
        [getToken, merchantId, page],
    );

    useEffect(() => {
        void loadOrders();
    }, [loadOrders]);

    const hasPendingEzonePayment = pagination.content.some(
        (order) =>
            order.paymentMethod === "EzonePay" &&
            ["Pending", "AwaitingReview"].includes(order.paymentStatus),
    );

    useEffect(() => {
        if (!hasPendingEzonePayment || document.visibilityState !== "visible") {
            return;
        }

        const intervalId = window.setInterval(() => {
            if (document.visibilityState !== "visible") return;
            loadedRequestRef.current = null;
            void loadOrders(true, true);
        }, 5_000);

        return () => window.clearInterval(intervalId);
    }, [hasPendingEzonePayment, loadOrders]);


    async function openOrder(orderId: number) {
        if (merchantId === null) {
            return;
        }

        try {
            setError(null);
            setActionError(null);
            setLoadingOrderId(orderId);

            const order = await getOrder(
                getToken,
                merchantId,
                orderId,
            );

            setSelectedOrder(order);
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not load the order.",
            );
        } finally {
            setLoadingOrderId(null);
        }
    }

    function requestDarbShipment(
        order: Order,
    ) {
        setShipmentError(null);
        setShipmentNotice(null);
        setDarbConfirmationOrder(order);
    }

    async function handleSendToDarb(
        order: Order,
    ): Promise<boolean> {
        if (merchantId === null) {
            return false;
        }

        try {
            setSendingOrderId(order.id);
            setShipmentError(null);
            setShipmentNotice(null);

            const updatedOrder =
                await createDarbAssabilShipment(
                    getToken,
                    merchantId,
                    order.id,
                );

            updateOrderInTable(updatedOrder);

            if (
                selectedOrder?.id ===
                updatedOrder.id
            ) {
                setSelectedOrder(updatedOrder);
            }

            return true;
        } catch (exception) {
            setShipmentError(
                t("Could not create the Darb Assabil shipment."),
            );

            loadedRequestRef.current = null;
            await loadOrders(true);

            return false;
        } finally {
            setSendingOrderId(null);
        }
    }

    async function handleSyncDarbShipment(
        order: Order,
    ) {
        if (merchantId === null) {
            return;
        }

        try {
            setSyncingOrderId(order.id);
            setShipmentError(null);
            setShipmentNotice(null);

            const updatedOrder =
                await syncDarbAssabilShipment(
                    getToken,
                    merchantId,
                    order.id,
                );

            updateOrderInTable(updatedOrder);

            if (
                selectedOrder?.id ===
                updatedOrder.id
            ) {
                setSelectedOrder(updatedOrder);
            }

            if (
                order.orderStatus !== "Cancelled" &&
                updatedOrder.orderStatus === "Cancelled"
            ) {
                setShipmentNotice(
                    t(
                        "The Darb shipment was cancelled or deleted, so the local order was cancelled and its stock was restored.",
                    ),
                );
            } else {
                setShipmentNotice(
                    t("Darb shipment status updated."),
                );
            }
        } catch (exception) {
            setShipmentError(
                t("Could not update the Darb shipment status."),
            );
        } finally {
            setSyncingOrderId(null);
        }
    }

    async function confirmDarbShipment() {
        if (darbConfirmationOrder === null) {
            return;
        }

        const created =
            await handleSendToDarb(
                darbConfirmationOrder,
            );

        if (created) {
            setDarbConfirmationOrder(null);
        }
    }

    if (!activeMerchant) {
        return null;
    }

    const merchant = activeMerchant;

    function formatCurrency(value: number): string {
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

    function updateOrderInTable(
        updatedOrder: Order,
    ) {
        setPagination((current) => ({
            ...current,
            content: current.content.map(
                (order) =>
                    order.id === updatedOrder.id
                        ? {
                              ...order,
                              ...updatedOrder,
                              items: order.items,
                          }
                        : order,
            ),
        }));
    }

    async function handleOrderStatusChange(
        newStatus: OrderStatus,
    ) {
        if (
            merchantId === null ||
            selectedOrder === null
        ) {
            return;
        }

        try {
            setUpdatingOrder(true);
            setActionError(null);

            const updatedOrder =
                await updateOrderStatus(
                    getToken,
                    merchantId,
                    selectedOrder.id,
                    newStatus,
                );

            setSelectedOrder(updatedOrder);
            updateOrderInTable(updatedOrder);
        } catch (exception) {
            setActionError(
                exception instanceof Error
                    ? exception.message
                    : "Could not update order status.",
            );
        } finally {
            setUpdatingOrder(false);
        }
    }

    async function handlePaymentStatusChange(
        newStatus: PaymentStatus,
    ): Promise<boolean> {
        if (
            merchantId === null ||
            selectedOrder === null
        ) {
            return false;
        }

        try {
            setUpdatingOrder(true);
            setActionError(null);

            const updatedOrder =
                await updatePaymentStatus(
                    getToken,
                    merchantId,
                    selectedOrder.id,
                    newStatus,
                );

            setSelectedOrder(updatedOrder);
            updateOrderInTable(updatedOrder);
            return true;
        } catch (exception) {
            setActionError(
                exception instanceof Error
                    ? exception.message
                    : "Could not update payment status.",
            );
            return false;
        } finally {
            setUpdatingOrder(false);
        }
    }

    async function handleApproveBankTransfer(): Promise<boolean> {
        if (merchantId === null || selectedOrder === null) {
            return false;
        }

        try {
            setUpdatingOrder(true);
            setActionError(null);
            const updatedOrder = await approveBankTransferPayment(
                getToken,
                merchantId,
                selectedOrder.id,
            );
            setSelectedOrder(updatedOrder);
            updateOrderInTable(updatedOrder);
            return true;
        } catch (exception) {
            setActionError(
                exception instanceof Error
                    ? t(exception.message)
                    : t("Could not approve the bank transfer."),
            );
            return false;
        } finally {
            setUpdatingOrder(false);
        }
    }

    async function handleRejectBankTransfer(): Promise<boolean> {
        if (merchantId === null || selectedOrder === null) {
            return false;
        }

        try {
            setUpdatingOrder(true);
            setActionError(null);
            const updatedOrder = await rejectBankTransferPayment(
                getToken,
                merchantId,
                selectedOrder.id,
            );
            setSelectedOrder(updatedOrder);
            updateOrderInTable(updatedOrder);
            return true;
        } catch (exception) {
            setActionError(
                exception instanceof Error
                    ? t(exception.message)
                    : t("Could not reject the bank transfer."),
            );
            return false;
        } finally {
            setUpdatingOrder(false);
        }
    }

    async function handleCancelOrder(): Promise<boolean> {
        if (
            merchantId === null ||
            selectedOrder === null
        ) {
            return false;
        }

        try {
            setUpdatingOrder(true);
            setActionError(null);

            const updatedOrder =
                await cancelOrder(
                    getToken,
                    merchantId,
                    selectedOrder.id,
                );

            setSelectedOrder(updatedOrder);
            updateOrderInTable(updatedOrder);
            return true;
        } catch (exception) {
            setActionError(
                exception instanceof Error
                    ? exception.message
                    : "Could not cancel the order.",
            );
            return false;
        } finally {
            setUpdatingOrder(false);
        }
    }

    async function handleExportOrders() {
        if (merchantId === null || exporting) {
            return;
        }

        try {
            setExporting(true);
            setError(null);

            const orders = await getAllOrders(
                getToken,
                merchantId,
            );

            exportRowsToExcel({
                fileName: `orders-${exportDateStamp()}.xls`,
                sheetName: "Orders",
                rows: orders,
                columns: [
                    {
                        header: "Order number",
                        value: (order) => formatOrderNumber(order.id),
                    },
                    {
                        header: "Created at",
                        value: (order) => new Date(order.createdAt),
                    },
                    {
                        header: "Customer name",
                        value: (order) => order.customerName,
                    },
                    {
                        header: "Email",
                        value: (order) => order.customerEmail,
                    },
                    {
                        header: "Phone",
                        value: (order) => order.customerPhone ?? "",
                    },
                    {
                        header: "Products",
                        value: (order) =>
                            order.items
                                .map(
                                    (item) =>
                                        `${item.productName}${item.colorName ? ` (${item.colorName})` : ""} × ${item.quantity}`,
                                )
                                .join("; "),
                    },
                    {
                        header: "Subtotal",
                        value: (order) => order.subtotal,
                    },
                    {
                        header: "Delivery",
                        value: (order) => order.shippingAmount,
                    },
                    {
                        header: "Total",
                        value: (order) => order.totalAmount,
                    },
                    {
                        header: "Currency",
                        value: (order) =>
                            order.shippingCurrency ?? merchant.currencyCode,
                    },
                    {
                        header: "Payment method",
                        value: (order) => order.paymentMethod,
                    },
                    {
                        header: "Payment status",
                        value: (order) => order.paymentStatus,
                    },
                    {
                        header: "Order status",
                        value: (order) => order.orderStatus,
                    },
                    {
                        header: "Shipping provider",
                        value: (order) => order.shippingProvider ?? "",
                    },
                    {
                        header: "Destination city",
                        value: (order) => order.destinationCity ?? "",
                    },
                    {
                        header: "Destination area",
                        value: (order) => order.destinationArea ?? "",
                    },
                    {
                        header: "Destination address",
                        value: (order) => order.destinationAddress ?? "",
                    },
                    {
                        header: "Darb status",
                        value: (order) =>
                            order.darbAssabilShipment?.remoteStatus ??
                            order.darbAssabilShipment?.status ??
                            "Not sent",
                    },
                    {
                        header: "Darb reference",
                        value: (order) =>
                            order.darbAssabilShipment?.remoteReference ?? "",
                    },
                    {
                        header: "Notes",
                        value: (order) => order.notes ?? "",
                    },
                ],
            });
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : t("Could not export orders."),
            );
        } finally {
            setExporting(false);
        }
    }

    return (
        <AppLayout
            title="Orders"
            subtitle={`${pagination.totalElements} orders`}
            contentMode="workspace"
        >
            <main className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <div className="w-full max-w-none">
                    <div className="overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-slate-900/95 via-slate-950/80 to-violet-950/20 px-5 py-5 shadow-xl shadow-black/15 sm:px-6">
                        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-violet-400/20 bg-violet-500/10 text-violet-300">
                                    <ShoppingBag size={20} />
                                </div>
                                <div className="min-w-0">
                                    <h1 className="text-2xl font-bold tracking-tight text-white">
                                        {t("Orders")}
                                    </h1>
                                    <p className="mt-1 text-sm text-slate-400">
                                        {t("Review customers, payments, delivery and order progress in one place.")}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <span className="inline-flex min-h-10 items-center rounded-xl border border-slate-700/80 bg-slate-950/45 px-3 text-xs font-semibold text-slate-400">
                                    {pagination.totalElements} {t("orders")}
                                </span>

                                <button
                                    type="button"
                                    disabled={loading || exporting}
                                    onClick={() => void handleExportOrders()}
                                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 text-sm font-semibold text-emerald-200 shadow-sm transition hover:border-emerald-400/50 hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {exporting ? (
                                        <LoaderCircle
                                            size={15}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <FileSpreadsheet size={15} />
                                    )}
                                    {exporting
                                        ? t("Exporting...")
                                        : t("Export to Excel")}
                                </button>

                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={() => {
                                        loadedRequestRef.current = null;
                                        void loadOrders(true);
                                    }}
                                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 text-sm font-semibold text-slate-200 shadow-sm transition hover:border-violet-400/30 hover:bg-violet-500/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <RefreshCw
                                        size={15}
                                        className={
                                            loading
                                                ? "animate-spin"
                                                : ""
                                        }
                                    />
                                    {t("Refresh")}
                                </button>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {error}
                        </div>
                    )}
                    {shipmentError && (
                        <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {shipmentError}
                        </div>
                    )}

                    {shipmentNotice && (
                        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm leading-6 text-emerald-200">
                            <Truck
                                size={17}
                                className="mt-0.5 shrink-0"
                            />
                            <span>{shipmentNotice}</span>
                        </div>
                    )}

                    <section className="mt-5 overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-950/35 shadow-2xl shadow-black/15">
                        {loading &&
                        pagination.content.length === 0 ? (
                            <div className="flex min-h-72 items-center justify-center gap-2 text-sm text-slate-500">
                                <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                />
                                Loading orders...
                            </div>
                        ) : pagination.content.length === 0 ? (
                            <div className="flex min-h-96 flex-col items-center justify-center px-6 text-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
                                    <ShoppingBag size={28} />
                                </div>
                                <h2 className="mt-5 font-semibold text-white">
                                    No orders yet
                                </h2>
                                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                                    Orders appear here after customers complete storefront checkout.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="data-table-scroll overflow-x-auto">
                                    <table className="data-table w-full min-w-[1480px] table-fixed">
                                        <colgroup>
                                            <col className="w-[7%]" />
                                            <col className="w-[13%]" />
                                            <col className="w-[14%]" />
                                            <col className="w-[10%]" />
                                            <col className="w-[16%]" />
                                            <col className="w-[10%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[9%]" />
                                            <col className="w-[9%]" />
                                        </colgroup>
                                        <thead className="sticky top-0 z-10 border-b border-slate-800/90 bg-[#080d1b]/95 backdrop-blur-xl">
                                            <tr className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                                                <th className="px-6 py-4">{t("Order")}</th>
                                                <th className="px-6 py-4">{t("Customer")}</th>
                                                <th className="px-6 py-4">{t("Contact")}</th>
                                                <th className="px-6 py-4">{t("Amounts")}</th>
                                                <th className="px-6 py-4">{t("Order note")}</th>
                                                <th className="px-6 py-4">{t("Status")}</th>
                                                <th className="min-w-48 px-6 py-4 text-center align-middle">
                                                    {t("Darb shipment")}
                                                </th>
                                                <th className="px-6 py-4">{t("Created")}</th>
                                                <th className="px-6 py-4 text-center">{t("Actions")}</th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-800/75">
                                            {pagination.content.map(
                                                (order) => {
                                                    const row =
                                                        order as OrderTableRecord;
                                                    const created =
                                                        formatDateTime(
                                                            order.createdAt,
                                                        );
                                                    const subtotal =
                                                        typeof row.subtotal === "number"
                                                            ? row.subtotal
                                                            : order.totalAmount;
                                                    const shipping =
                                                        typeof row.shippingAmount === "number"
                                                            ? row.shippingAmount
                                                            : 0;
                                                    const note =
                                                        row.notes?.trim() ||
                                                        "No order note";
                                                    const shipmentStatus =
                                                        order.darbAssabilShipment?.status ??
                                                        "NotSent";
                                                    const retryDarb =
                                                        shipmentStatus === "Failed";
                                                    const remoteDarbStatus =
                                                        order.darbAssabilShipment?.remoteStatus
                                                            ?.trim()
                                                            .toLowerCase() ??
                                                        null;
                                                    const darbStatusLabel =
                                                        shipmentStatus === "Creating"
                                                            ? "Ready to send"
                                                            : shipmentStatus === "Created"
                                                            ? remoteDarbStatus
                                                                ? remoteDarbStatus
                                                                      .split("-")
                                                                      .map(
                                                                          (part) =>
                                                                              part
                                                                                  ? part[0].toUpperCase() +
                                                                                    part.slice(1)
                                                                                  : part,
                                                                      )
                                                                      .join(" ")
                                                                : "Created"
                                                            : shipmentStatus;

                                                    return (
                                                        <tr
                                                            key={order.id}
                                                            className="group transition-colors hover:bg-slate-800/45"
                                                        >
                                                            <td className="px-6 py-5 align-middle">
                                                                <p className="text-sm font-semibold text-white">
                                                                    {formatOrderNumber(order.id)}
                                                                </p>
                                                                <p className="mt-1 text-xs text-slate-500">
                                                                    {row.customerId
                                                                        ? `Customer #${row.customerId}`
                                                                        : "Storefront order"}
                                                                </p>
                                                            </td>

                                                            <td className="px-6 py-5 align-middle">
                                                                <div className="flex items-start gap-3">
                                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                                                                        <UserRound size={17} />
                                                                    </div>
                                                                    <div>
                                                                        <p className="max-w-56 truncate text-sm font-medium text-white">
                                                                            {order.customerName}
                                                                        </p>
                                                                        <p className="mt-1 max-w-60 truncate text-xs text-slate-500">
                                                                            {row.customerId
                                                                                ? `${t("Customer")} #${row.customerId}`
                                                                                : t("Storefront customer")}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            <td className="px-6 py-5 align-middle text-sm text-slate-400">
                                                                <p className="flex items-center gap-2">
                                                                    <Mail size={14} className="text-slate-600" />
                                                                    <span className="max-w-56 truncate">
                                                                        {order.customerEmail}
                                                                    </span>
                                                                </p>
                                                                <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                                                                    <Phone size={14} className="text-slate-600" />
                                                                    {row.customerPhone || "No phone"}
                                                                </p>
                                                            </td>

                                                            <td className="px-6 py-5 align-middle">
                                                                <div className="inline-flex min-w-36 flex-col rounded-2xl border border-slate-800/90 bg-slate-950/40 px-3 py-2.5">
                                                                    <p className="whitespace-nowrap text-sm font-bold text-white">
                                                                        {formatCurrency(order.totalAmount)}
                                                                    </p>
                                                                    <div className="mt-1.5 flex flex-col gap-0.5 text-[11px] text-slate-500">
                                                                        <span className="whitespace-nowrap">
                                                                            {t("Subtotal")} {formatCurrency(subtotal)}
                                                                        </span>
                                                                        <span className="whitespace-nowrap text-slate-600">
                                                                            {t("Shipping")} {formatCurrency(shipping)}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            <td className="px-6 py-5 align-middle">
                                                                <div className="flex max-w-64 items-start gap-2 rounded-xl border border-transparent px-2 py-2 text-sm text-slate-400 transition group-hover:border-slate-700/60 group-hover:bg-slate-950/30">
                                                                    <StickyNote
                                                                        size={15}
                                                                        className="mt-0.5 shrink-0 text-slate-600"
                                                                    />
                                                                    <span className="line-clamp-2">
                                                                        {note}
                                                                    </span>
                                                                </div>
                                                            </td>

                                                            <td className="px-6 py-5 align-middle">
                                                                <div className="flex flex-col items-start gap-2">
                                                                    <span
                                                                        className={`inline-flex min-h-7 items-center rounded-full border px-3 text-xs font-semibold ${orderStatusClass(
                                                                            order.orderStatus,
                                                                        )}`}
                                                                    >
                                                                        {t(order.orderStatus)}
                                                                    </span>
                                                                    <span
                                                                        className={`inline-flex min-h-7 items-center rounded-full border px-3 text-xs font-semibold ${paymentStatusClass(
                                                                            order.paymentStatus,
                                                                        )}`}
                                                                    >
                                                                        {t(order.paymentMethod)}: {t(order.paymentStatus)}
                                                                    </span>
                                                                </div>
                                                            </td>

                                                            <td className="min-w-48 px-6 py-5 align-middle text-center">
                                                                {order.shippingProvider === "DARB_ASSABIL" ? (
                                                                    <div className="mx-auto flex min-h-24 w-full max-w-52 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-800/80 bg-slate-950/35 px-3 py-3 text-center shadow-inner shadow-black/10">
                                                                        <span
                                                                            className={`inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-center text-xs font-semibold ${shipmentStatusClass(
                                                                                shipmentStatus,
                                                                            )}`}
                                                                        >
                                                                            {shipmentStatus === "Creating" ? (
                                                                                <LoaderCircle
                                                                                    size={13}
                                                                                    className="animate-spin"
                                                                                />
                                                                            ) : shipmentStatus === "Failed" ? (
                                                                                <CircleAlert size={13} />
                                                                            ) : (
                                                                                <Truck size={13} />
                                                                            )}
                                                                            {t(darbStatusLabel)}
                                                                        </span>

                                                                        {order.darbAssabilShipment?.remoteReference && (
                                                                            <span
                                                                                dir="ltr"
                                                                                className="mx-auto block max-w-44 truncate text-center font-mono text-xs text-slate-500"
                                                                                title={order.darbAssabilShipment.remoteReference}
                                                                            >
                                                                                {order.darbAssabilShipment.remoteReference}
                                                                            </span>
                                                                        )}

                                                                        {shipmentStatus === "Created" && (
                                                                            <button
                                                                                type="button"
                                                                                title={t("Sync Darb status")}
                                                                                disabled={syncingOrderId === order.id}
                                                                                onClick={() =>
                                                                                    void handleSyncDarbShipment(order)
                                                                                }
                                                                                className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/35 px-2.5 text-xs font-semibold text-slate-400 transition hover:border-cyan-500/35 hover:bg-cyan-500/10 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-50"
                                                                            >
                                                                                <RefreshCw
                                                                                    size={12}
                                                                                    className={
                                                                                        syncingOrderId === order.id
                                                                                            ? "animate-spin"
                                                                                            : ""
                                                                                    }
                                                                                />
                                                                                {t("Sync status")}
                                                                            </button>
                                                                        )}

                                                                    </div>
                                                                ) : (
                                                                    <div className="mx-auto flex min-h-24 w-full max-w-52 items-center justify-center rounded-2xl border border-dashed border-slate-800/70 bg-slate-950/20 text-center">
                                                                        <span className="text-xs text-slate-600">
                                                                            {t("Not Darb")}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </td>

                                                            <td className="whitespace-nowrap px-6 py-5 align-middle">
                                                                <div className="inline-flex min-w-28 flex-col rounded-xl border border-slate-800/70 bg-slate-950/25 px-3 py-2">
                                                                    <p className="text-sm font-medium text-slate-200">
                                                                        {created.date}
                                                                    </p>
                                                                    <p className="mt-1 text-xs text-slate-500">
                                                                        {created.time}
                                                                    </p>
                                                                </div>
                                                            </td>

                                                            <td className="px-4 py-4 align-middle">
                                                                <div className="flex min-h-14 items-center justify-center gap-2">
                                                                    {order.shippingProvider === "DARB_ASSABIL" &&
                                                                        order.orderStatus !== "Cancelled" &&
                                                                        order.orderStatus !== "Completed" &&
                                                                        (order.paymentMethod !== "BankTransfer" ||
                                                                            order.paymentStatus === "Paid") &&
                                                                        (order.paymentMethod !== "EzonePay" ||
                                                                            order.paymentStatus === "Paid") &&
                                                                        shipmentStatus !== "Created" && (
                                                                            <button
                                                                                type="button"
                                                                                disabled={sendingOrderId === order.id}
                                                                                onClick={() => requestDarbShipment(order)}
                                                                                title={
                                                                                    retryDarb
                                                                                          ? t("Retry Darb")
                                                                                          : t("Send to Darb")
                                                                                }
                                                                                aria-label={
                                                                                    retryDarb
                                                                                        ? t("Retry Darb")
                                                                                        : t("Send to Darb")
                                                                                }
                                                                                className={`group inline-flex h-10 min-w-[82px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold shadow-lg transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${
                                                                                    retryDarb
                                                                                        ? "border-rose-400/35 bg-rose-500/10 text-rose-100 shadow-rose-950/20 hover:border-rose-300/60 hover:bg-rose-500/20 focus-visible:ring-rose-400/50"
                                                                                        : "border-cyan-400/35 bg-gradient-to-r from-cyan-500/15 to-sky-500/10 text-cyan-100 shadow-cyan-950/20 hover:border-cyan-300/60 hover:from-cyan-500/25 hover:to-sky-500/20 focus-visible:ring-cyan-400/50"
                                                                                }`}
                                                                            >
                                                                                {sendingOrderId === order.id ? (
                                                                                    <LoaderCircle
                                                                                        size={15}
                                                                                        className="animate-spin"
                                                                                    />
                                                                                ) : retryDarb ? (
                                                                                    <RefreshCw
                                                                                        size={15}
                                                                                        className="transition-transform group-hover:rotate-[-35deg]"
                                                                                    />
                                                                                ) : (
                                                                                    <Send
                                                                                        size={15}
                                                                                        className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                                                                                    />
                                                                                )}
                                                                                {retryDarb
                                                                                    ? t("Retry")
                                                                                    : t("Send")}
                                                                            </button>
                                                                        )}

                                                                    <button
                                                                        type="button"
                                                                        title={t("View order")}
                                                                        aria-label={t("View order")}
                                                                        disabled={loadingOrderId === order.id}
                                                                        onClick={() => void openOrder(order.id)}
                                                                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/30 text-slate-300 transition hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-violet-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/40 disabled:cursor-not-allowed disabled:opacity-50"
                                                                    >
                                                                        {loadingOrderId === order.id ? (
                                                                            <LoaderCircle
                                                                                size={15}
                                                                                className="animate-spin"
                                                                            />
                                                                        ) : (
                                                                            <Eye size={16} />
                                                                        )}
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                },
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="flex flex-col justify-between gap-4 border-t border-slate-800 px-6 py-4 sm:flex-row sm:items-center">
                                    <p className="text-sm text-slate-500">
                                        Page {pagination.page + 1} of {Math.max(pagination.totalPages, 1)}
                                    </p>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            disabled={!pagination.hasPrevious}
                                            onClick={() =>
                                                setPage((current) =>
                                                    Math.max(current - 1, 0),
                                                )
                                            }
                                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <ChevronLeft size={16} />
                                            Previous
                                        </button>
                                        <button
                                            type="button"
                                            disabled={!pagination.hasNext}
                                            onClick={() =>
                                                setPage((current) => current + 1)
                                            }
                                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Next
                                            <ChevronRight size={16} />
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </main>

            <CreateDarbShipmentModal
                open={darbConfirmationOrder !== null}
                orderNumber={
                    darbConfirmationOrder
                        ? formatOrderNumber(
                              darbConfirmationOrder.id,
                          )
                        : ""
                }
                retry={
                    darbConfirmationOrder
                        ?.darbAssabilShipment
                        ?.status === "Failed"
                }
                paymentMethod={
                    darbConfirmationOrder?.paymentMethod ?? null
                }
                paymentStatus={
                    darbConfirmationOrder?.paymentStatus ?? null
                }
                submitting={
                    darbConfirmationOrder !== null &&
                    sendingOrderId ===
                        darbConfirmationOrder.id
                }
                error={shipmentError}
                onCancel={() => {
                    if (sendingOrderId === null) {
                        setDarbConfirmationOrder(null);
                        setShipmentError(null);
                    }
                }}
                onConfirm={() => {
                    void confirmDarbShipment();
                }}
            />

            {selectedOrder && (
                <OrderDetailsModal
                    order={selectedOrder}
                    merchantId={merchant.id}
                    merchantName={merchant.name}
                    currencyCode={merchant.currencyCode}
                    isUpdating={updatingOrder}
                    actionError={actionError}
                    onOrderStatusChange={handleOrderStatusChange}
                    onPaymentStatusChange={handlePaymentStatusChange}
                    onCancelOrder={handleCancelOrder}
                    onApproveBankTransfer={handleApproveBankTransfer}
                    onRejectBankTransfer={handleRejectBankTransfer}
                    onClose={() => {
                        setSelectedOrder(null);
                        setActionError(null);
                    }}
                />
            )}
        </AppLayout>
    );
}

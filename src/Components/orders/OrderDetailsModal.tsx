import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@clerk/react";

import {
    AlertTriangle,
    CheckCircle2,
    Copy,
    Landmark,
    LoaderCircle,
    Mail,
    Phone,
    Printer,
    ReceiptText,
    RefreshCw,
    Image as ImageIcon,
    ServerCog,
    X,
    XCircle,
} from "lucide-react";

import { useI18n } from "../../i18n/I18nProvider";
import { ApiError } from "../../services/apiClient";
import {
    getErpNextOrderSync,
    retryErpNextOrderSync,
    type ErpNextOrderSync,
} from "../../services/erpNextApi";

import {
    getOrderPaymentProof,
    type Order,
    type OrderStatus,
    type PaymentStatus,
} from "../../services/orderApi";

import {
    printOrderReceipt,
} from "../../utils/orderReceipt";

import {
    getMerchantPaymentSettings,
    type MerchantPaymentSettings,
} from "../../services/paymentSettingsApi";

interface OrderDetailsModalProps {
    order: Order;
    merchantId: number;
    merchantName: string;
    currencyCode: string;
    isUpdating: boolean;
    actionError: string | null;
    onOrderStatusChange: (
        status: OrderStatus,
    ) => Promise<void>;
    onPaymentStatusChange: (
        status: PaymentStatus,
    ) => Promise<boolean>;
    onCancelOrder: () => Promise<boolean>;
    onApproveBankTransfer: () => Promise<boolean>;
    onRejectBankTransfer: () => Promise<boolean>;
    onClose: () => void;
}

function formatOrderNumber(
    orderId: number,
): string {
    return `#${orderId
        .toString()
        .padStart(6, "0")}`;
}

export default function OrderDetailsModal({
    order,
    merchantId,
    merchantName,
    currencyCode,
    isUpdating,
    actionError,
    onOrderStatusChange,
    onPaymentStatusChange,
    onCancelOrder,
    onApproveBankTransfer,
    onRejectBankTransfer,
    onClose,
}: OrderDetailsModalProps) {
    const { getToken } = useAuth();
    const { locale, t } = useI18n();
    const [erpSync, setErpSync] = useState<ErpNextOrderSync | null>(null);
    const [erpSyncLoading, setErpSyncLoading] = useState(true);
    const [erpSyncRetrying, setErpSyncRetrying] = useState(false);
    const [erpSyncNotLinked, setErpSyncNotLinked] = useState(false);
    const [erpSyncError, setErpSyncError] = useState<string | null>(null);
    const [paymentSettings, setPaymentSettings] =
        useState<MerchantPaymentSettings | null>(null);
    const [paymentSettingsLoading, setPaymentSettingsLoading] =
        useState(false);
    const [paymentSettingsError, setPaymentSettingsError] =
        useState<string | null>(null);
    const [bankDetailsCopied, setBankDetailsCopied] =
        useState(false);
    const [paymentProofUrl, setPaymentProofUrl] =
        useState<string | null>(null);
    const [paymentProofLoading, setPaymentProofLoading] =
        useState(false);
    const [paymentProofError, setPaymentProofError] =
        useState<string | null>(null);

    const hasDigitalItems = order.items.some(
        (item) => item.productType === "Digital",
    );
    const paymentProofPresent =
        order.paymentProofAvailable || paymentProofUrl !== null;

    const loadErpSync = useCallback(async () => {
        setErpSyncLoading(true);
        setErpSyncError(null);
        try {
            const result = await getErpNextOrderSync(getToken, merchantId, order.id);
            setErpSync(result);
            setErpSyncNotLinked(false);
        } catch (exception) {
            if (exception instanceof ApiError && exception.status === 404) {
                setErpSync(null);
                setErpSyncNotLinked(true);
            } else {
                setErpSyncError(exception instanceof Error ? exception.message : t("Could not load ERPNext synchronization status."));
            }
        } finally {
            setErpSyncLoading(false);
        }
    }, [getToken, merchantId, order.id, t]);

    useEffect(() => {
        void loadErpSync();
    }, [loadErpSync, order.orderStatus, order.paymentStatus]);

    useEffect(() => {
        let cancelled = false;

        setPaymentSettings(null);
        setPaymentSettingsError(null);

        if (order.paymentMethod !== "BankTransfer") {
            setPaymentSettingsLoading(false);
            return () => {
                cancelled = true;
            };
        }

        setPaymentSettingsLoading(true);

        void getMerchantPaymentSettings(getToken, merchantId)
            .then((settings) => {
                if (!cancelled) {
                    setPaymentSettings(settings);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setPaymentSettingsError(
                        t("Could not load the bank details."),
                    );
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setPaymentSettingsLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [getToken, merchantId, order.paymentMethod, t]);

    useEffect(() => {
        let cancelled = false;
        let objectUrl: string | null = null;

        setPaymentProofUrl(null);
        setPaymentProofError(null);

        if (order.paymentMethod !== "BankTransfer" || !order.paymentProofAvailable) {
            setPaymentProofLoading(false);
            return () => {
                cancelled = true;
            };
        }

        setPaymentProofLoading(true);
        void getOrderPaymentProof(getToken, merchantId, order.id)
            .then((blob) => {
                if (cancelled) return;
                objectUrl = URL.createObjectURL(blob);
                setPaymentProofUrl(objectUrl);
            })
            .catch(() => {
                if (!cancelled) {
                    setPaymentProofError(t("Could not load the payment proof."));
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setPaymentProofLoading(false);
                }
            });

        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [getToken, merchantId, order.id, order.paymentMethod, order.paymentProofAvailable, t]);

    async function refreshPaymentProof() {
        if (order.paymentMethod !== "BankTransfer" || paymentProofLoading) {
            return;
        }

        setPaymentProofLoading(true);
        setPaymentProofError(null);
        try {
            const blob = await getOrderPaymentProof(getToken, merchantId, order.id);
            const nextUrl = URL.createObjectURL(blob);
            setPaymentProofUrl((current) => {
                if (current) URL.revokeObjectURL(current);
                return nextUrl;
            });
        } catch (exception) {
            setPaymentProofError(
                exception instanceof ApiError && exception.status === 400
                    ? t("The customer has not uploaded a payment proof yet.")
                    : t("Could not load the payment proof."),
            );
        } finally {
            setPaymentProofLoading(false);
        }
    }

    async function copyBankDetails() {
        if (!paymentSettings?.bankTransferEnabled) {
            return;
        }

        const lines = [
            `${t("Bank name")}: ${paymentSettings.bankName ?? "-"}`,
            `${t("Account holder name")}: ${paymentSettings.accountHolderName ?? "-"}`,
            paymentSettings.accountNumber
                ? `${t("Account number")}: ${paymentSettings.accountNumber}`
                : null,
            paymentSettings.iban
                ? `IBAN: ${paymentSettings.iban}`
                : null,
            `${t("Amount")}: ${formatCurrency(order.amountDueNow)}`,
            `${t("Order")}: ${formatOrderNumber(order.id)}`,
        ].filter((line): line is string => Boolean(line));

        try {
            const value = lines.join("\n");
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
            setPaymentSettingsError(
                t("Bank details could not be copied."),
            );
        }
    }

    async function retryErpSync() {
        setErpSyncRetrying(true);
        setErpSyncError(null);
        try {
            setErpSync(await retryErpNextOrderSync(getToken, merchantId, order.id));
            setErpSyncNotLinked(false);
        } catch (exception) {
            setErpSyncError(exception instanceof Error ? exception.message : t("Could not retry ERPNext synchronization."));
        } finally {
            setErpSyncRetrying(false);
        }
    }

    function formatErpSyncDate(value: string | null): string {
        if (!value) return t("Not yet");
        return new Intl.DateTimeFormat(locale === "ar" ? "ar-LY-u-nu-latn" : "en-US", {
            dateStyle: "medium",
            timeStyle: "short",
        }).format(new Date(value));
    }
    function formatCurrency(
        value: number,
    ): string {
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

    function formatDateTime(
        value: string,
    ): string {
        return new Date(
            value,
        ).toLocaleString(
            "en-US",
            {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            },
        );
    }

    const allCostsKnown =
        order.items.every(
            (item) =>
                item.unitCost !== null,
        );

    const costOfGoodsSold =
        order.items.reduce(
            (total, item) =>
                total +
                (item.unitCost ?? 0) *
                    item.quantity,
            0,
        );

    const grossProfit =
        allCostsKnown
            ? order.subtotal -
              costOfGoodsSold
            : null;

    const [showCancelConfirmation, setShowCancelConfirmation] =
        useState(false);

    const [showRefundConfirmation, setShowRefundConfirmation] =
        useState(false);

    const hasCreatedDarbShipment =
        order.darbAssabilShipment?.status === "Created";

    const canCancelOrder =
        (
            order.orderStatus === "Pending" ||
            order.orderStatus === "Confirmed"
        ) &&
        order.paymentStatus !== "Paid" &&
        order.paymentStatus !== "Refunded" &&
        order.paymentStatus !== "Cancelled";

    const paidOrderRequiresRefund =
        order.paymentStatus === "Paid" &&
        order.orderStatus !== "Cancelled";

    async function confirmCancellation() {
        const cancelled =
            await onCancelOrder();

        if (cancelled) {
            setShowCancelConfirmation(false);
        }
    }

    async function confirmRefund() {
        const refunded =
            await onPaymentStatusChange(
                "Refunded",
            );

        if (refunded) {
            setShowRefundConfirmation(false);
        }
    }

    function printReceipt() {
        const opened = printOrderReceipt(
            {
                storeName: merchantName,
                orderId: order.id,
                createdAt: order.createdAt,
                customerName: order.customerName,
                customerEmail: order.customerEmail,
                customerPhone: order.customerPhone,
                items: order.items.map((item) => ({
                    name: item.productName,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    lineTotal: item.lineTotal,
                })),
                subtotal: order.subtotal,
                shippingAmount: order.shippingAmount,
                totalAmount: order.totalAmount,
                amountDueNow: order.amountDueNow,
                cashDueOnDelivery: order.cashDueOnDelivery,
                currency: currencyCode,
                paymentMethod: order.paymentMethod,
                paymentStatus: order.paymentStatus,
                orderStatus: order.orderStatus,
                destinationCity: order.destinationCity,
                destinationArea: order.destinationArea,
                destinationAddress: order.destinationAddress,
                notes: order.notes,
            },
            locale,
        );

        if (!opened) {
            window.alert(
                t("Allow pop-ups to print or save the receipt."),
            );
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-8 backdrop-blur-sm">
            <div className="max-h-full w-full max-w-5xl overflow-y-auto rounded-3xl border border-slate-700 bg-[#0b0f1a] shadow-2xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                            <ReceiptText size={21} />
                        </div>

                        <div>
                            <h2 className="font-semibold text-white">
                                Order{" "}
                                {formatOrderNumber(
                                    order.id,
                                )}
                            </h2>

                            <p className="mt-0.5 text-xs text-slate-500">
                                Created{" "}
                                {formatDateTime(
                                    order.createdAt,
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={printReceipt}
                            className="inline-flex items-center gap-2 rounded-xl border border-violet-500/25 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20"
                        >
                            <Printer size={16} />
                            <span className="hidden sm:inline">
                                {t("Print / Save PDF")}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-800 hover:text-white"
                        >
                            <X size={19} />
                        </button>
                    </div>
                </div>

                <div className="space-y-6 p-6">
                    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                            <p className="text-xs uppercase tracking-wide text-slate-500">
                                Revenue
                            </p>

                            <p className="mt-2 text-lg font-bold text-white">
                                {formatCurrency(
                                    order.subtotal,
                                )}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                            <p className="text-xs uppercase tracking-wide text-slate-500">
                                COGS
                            </p>

                            <p className="mt-2 text-lg font-bold text-white">
                                {allCostsKnown
                                    ? formatCurrency(
                                          costOfGoodsSold,
                                      )
                                    : "Incomplete"}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                            <p className="text-xs uppercase tracking-wide text-slate-500">
                                Gross profit
                            </p>

                            <p
                                className={[
                                    "mt-2 text-lg font-bold",
                                    grossProfit ===
                                    null
                                        ? "text-slate-500"
                                        : grossProfit >=
                                            0
                                          ? "text-emerald-300"
                                          : "text-rose-300",
                                ].join(" ")}
                            >
                                {grossProfit ===
                                null
                                    ? "Incomplete"
                                    : formatCurrency(
                                          grossProfit,
                                      )}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                            <p className="text-xs uppercase tracking-wide text-slate-500">
                                Total
                            </p>

                            <p className="mt-2 text-lg font-bold text-white">
                                {formatCurrency(
                                    order.totalAmount,
                                )}
                            </p>
                        </div>
                    </section>

                    {!allCostsKnown && (
                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
                            Gross profit is incomplete
                            because one or more order
                            items do not have a unit
                            cost.
                        </div>
                    )}

                    <section className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-5">
                            <h3 className="font-semibold text-white">
                                Customer
                            </h3>

                            <p className="mt-4 text-sm font-medium text-slate-200">
                                {order.customerName}
                            </p>

                            <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                                <Mail size={15} />

                                <span className="truncate">
                                    {order.customerEmail}
                                </span>
                            </div>

                            <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                                <Phone size={15} />

                                <span>
                                    {order.customerPhone}
                                </span>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-5">
                            <div className="flex items-center justify-between gap-3">
                                <h3 className="font-semibold text-white">
                                    Status management
                                </h3>

                                {isUpdating && (
                                    <div className="flex items-center gap-2 text-xs text-slate-400">
                                        <LoaderCircle
                                            size={14}
                                            className="animate-spin"
                                        />
                                        Updating...
                                    </div>
                                )}
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                <div>
                                    <p className="text-xs text-slate-500">
                                        Order
                                    </p>

                                    <p className="mt-1 text-sm font-medium text-white">
                                        {order.orderStatus}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-slate-500">
                                        Payment
                                    </p>

                                    <p className="mt-1 text-sm font-medium text-white">
                                        {order.paymentStatus}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-slate-500">
                                        {t("Payment method")}
                                    </p>

                                    <p className="mt-1 text-sm font-medium text-white">
                                        {t(order.paymentMethod)}
                                    </p>
                                </div>
                            </div>

                            {actionError && (
                                <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
                                    {actionError}
                                </div>
                            )}

                            <div className="mt-5 border-t border-slate-800 pt-4">
                                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                                    Order actions
                                </p>

                                <div className="mt-3 flex flex-wrap gap-2">
                                    {order.orderStatus === "Pending" && (
                                        <button
                                            type="button"
                                            disabled={isUpdating}
                                            onClick={() => {
                                                void onOrderStatusChange(
                                                    "Confirmed",
                                                );
                                            }}
                                            className="pointer-events-auto cursor-pointer rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-sm font-medium text-blue-300 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            Confirm order
                                        </button>
                                    )}

                                    {order.orderStatus === "Confirmed" && (
                                        <button
                                            type="button"
                                            disabled={isUpdating}
                                            onClick={() => {
                                                void onOrderStatusChange(
                                                    "Completed",
                                                );
                                            }}
                                            className="pointer-events-auto cursor-pointer rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            Complete order
                                        </button>
                                    )}

                                    {canCancelOrder && (
                                        <button
                                            type="button"
                                            disabled={isUpdating}
                                            onClick={() => {
                                                setShowCancelConfirmation(true);
                                            }}
                                            className="pointer-events-auto cursor-pointer rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {t("Cancel order")}
                                        </button>
                                    )}
                                </div>

                                {paidOrderRequiresRefund && (
                                    <p className="mt-3 text-sm leading-6 text-amber-300">
                                        This order is paid. Refund the payment
                                        instead of cancelling it directly.
                                    </p>
                                )}

                                {order.orderStatus === "Cancelled" && (
                                    <p className="mt-3 text-sm text-slate-500">
                                        This order is cancelled. Its product
                                        quantities have already been returned
                                        to stock.
                                    </p>
                                )}
                            </div>

                            <div className="mt-5 border-t border-slate-800 pt-4">
                                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                                    Payment actions
                                </p>

                                <div className="mt-3 flex flex-wrap gap-2">
                                    {order.paymentMethod === "Cash" &&
                                        order.orderStatus !== "Cancelled" &&
                                        order.paymentStatus === "Pending" && (
                                        <>
                                            <button
                                                type="button"
                                                disabled={isUpdating}
                                                onClick={() => {
                                                    void onPaymentStatusChange(
                                                        "Paid",
                                                    );
                                                }}
                                                className="pointer-events-auto cursor-pointer rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                Mark as paid
                                            </button>

                                            <button
                                                type="button"
                                                disabled={isUpdating}
                                                onClick={() => {
                                                    void onPaymentStatusChange(
                                                        "Failed",
                                                    );
                                                }}
                                                className="pointer-events-auto cursor-pointer rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                Mark as failed
                                            </button>
                                        </>
                                    )}

                                    {order.paymentMethod === "Cash" &&
                                        order.orderStatus !== "Cancelled" &&
                                        order.paymentStatus === "Failed" && (
                                        <>
                                            <button
                                                type="button"
                                                disabled={isUpdating}
                                                onClick={() => {
                                                    void onPaymentStatusChange(
                                                        "Pending",
                                                    );
                                                }}
                                                className="pointer-events-auto cursor-pointer rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-300 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                Reset to pending
                                            </button>

                                            <button
                                                type="button"
                                                disabled={isUpdating}
                                                onClick={() => {
                                                    void onPaymentStatusChange(
                                                        "Paid",
                                                    );
                                                }}
                                                className="pointer-events-auto cursor-pointer rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                Mark as paid
                                            </button>
                                        </>
                                    )}

                                    {order.paymentMethod === "BankTransfer" &&
                                        order.orderStatus !== "Cancelled" &&
                                        (order.paymentStatus === "AwaitingReview" ||
                                            order.paymentStatus === "Failed") && (
                                            <>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        isUpdating ||
                                                        (hasDigitalItems && !paymentProofPresent)
                                                    }
                                                    title={
                                                        hasDigitalItems && !order.paymentProofAvailable
                                                            ? t("A payment proof is required before approving a digital bank-transfer order.")
                                                            : undefined
                                                    }
                                                    onClick={() => {
                                                        void onApproveBankTransfer();
                                                    }}
                                                    className="pointer-events-auto inline-flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <CheckCircle2 size={15} />
                                                    {t("Confirm payment received")}
                                                </button>

                                                {order.paymentStatus === "AwaitingReview" && (
                                                    <button
                                                        type="button"
                                                        disabled={isUpdating}
                                                        onClick={() => {
                                                            void onRejectBankTransfer();
                                                        }}
                                                        className="pointer-events-auto inline-flex cursor-pointer items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        <XCircle size={15} />
                                                        {t("Mark payment not received")}
                                                    </button>
                                                )}
                                            </>
                                        )}

                                    {order.paymentMethod === "BankTransfer" &&
                                        order.paymentStatus === "AwaitingReview" && (
                                            <p className="w-full text-sm leading-6 text-amber-300">
                                                {t("Verify the transfer in the merchant bank account before confirming payment.")}
                                            </p>
                                        )}

                                    {order.paymentMethod === "BankTransfer" &&
                                        hasDigitalItems &&
                                        !paymentProofPresent &&
                                        order.paymentStatus !== "Paid" && (
                                            <p className="w-full rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-sm leading-6 text-amber-200">
                                                {t("A payment proof is required before approving a digital bank-transfer order.")}
                                            </p>
                                        )}

                                    {order.paymentMethod === "BankTransfer" &&
                                        order.paymentStatus === "Failed" && (
                                            <p className="w-full text-sm leading-6 text-rose-300">
                                                {t("Payment was marked as not received. You can confirm it later after checking the bank account.")}
                                            </p>
                                        )}

                                    {order.paymentMethod === "EzonePay" && (
                                        <p className="w-full text-sm leading-6 text-cyan-300">
                                            {t("Ezone Pay controls this payment status through signed provider webhooks. Manual payment changes are disabled.")}
                                        </p>
                                    )}

                                    {order.paymentStatus === "Paid" &&
                                        order.paymentMethod !== "EzonePay" && (
                                        <button
                                            type="button"
                                            disabled={isUpdating}
                                            onClick={() => {
                                                setShowRefundConfirmation(true);
                                            }}
                                            className="pointer-events-auto cursor-pointer rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-sm font-medium text-violet-300 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            Refund payment
                                        </button>
                                    )}

                                    {order.paymentStatus === "Refunded" && (
                                        <p className="text-sm text-slate-500">
                                            The payment has been refunded.
                                            The order is cancelled and stock
                                            has already been restored.
                                        </p>
                                    )}

                                    {order.paymentStatus === "Cancelled" && (
                                        <p className="text-sm text-slate-500">
                                            Payment was cancelled because no
                                            payment is expected for this order.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {order.paymentMethod === "BankTransfer" && (
                        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/40">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
                                <div className="flex items-center gap-3">
                                    <Landmark size={19} className="text-cyan-300" />
                                    <div>
                                        <h3 className="font-semibold text-white">
                                            {t("Bank transfer details")}
                                        </h3>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            {t("The customer receives these details at checkout. Confirm the transfer in the bank account before preparing delivery.")}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    disabled={
                                        paymentSettingsLoading ||
                                        !paymentSettings?.bankTransferEnabled
                                    }
                                    onClick={() => void copyBankDetails()}
                                    className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-sm font-medium text-cyan-200 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Copy size={15} />
                                    {bankDetailsCopied
                                        ? t("Bank details copied")
                                        : t("Copy all bank details")}
                                </button>
                            </div>

                            <div className="p-5">
                                {paymentSettingsLoading ? (
                                    <div className="flex min-h-32 items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/50 text-sm text-slate-500">
                                        <LoaderCircle size={18} className="animate-spin" />
                                        {t("Loading bank details...")}
                                    </div>
                                ) : paymentSettingsError ? (
                                    <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                                        {paymentSettingsError}
                                    </div>
                                ) : paymentSettings?.bankTransferEnabled ? (
                                    <>
                                        <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm leading-6 text-amber-200">
                                            {hasDigitalItems
                                                ? t("Digital bank-transfer orders require a payment proof. Review the image below and verify the transfer in your bank account before approving payment.")
                                                : t("Verify the transfer in the merchant bank account before confirming payment.")}
                                        </div>
                                        <dl className="grid gap-3 sm:grid-cols-2">
                                            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                                <dt className="text-xs text-slate-500">{t("Bank name")}</dt>
                                                <dd className="mt-1 font-semibold text-white">
                                                    {paymentSettings.bankName ?? t("Not provided")}
                                                </dd>
                                            </div>
                                            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                                <dt className="text-xs text-slate-500">{t("Account holder name")}</dt>
                                                <dd className="mt-1 font-semibold text-white">
                                                    {paymentSettings.accountHolderName ?? t("Not provided")}
                                                </dd>
                                            </div>
                                            {paymentSettings.accountNumber && (
                                                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                                    <dt className="text-xs text-slate-500">{t("Account number")}</dt>
                                                    <dd className="mt-1 break-all font-semibold text-white" dir="ltr">
                                                        {paymentSettings.accountNumber}
                                                    </dd>
                                                </div>
                                            )}
                                            {paymentSettings.iban && (
                                                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                                    <dt className="text-xs text-slate-500">IBAN</dt>
                                                    <dd className="mt-1 break-all font-semibold text-white" dir="ltr">
                                                        {paymentSettings.iban}
                                                    </dd>
                                                </div>
                                            )}
                                            <div className="rounded-xl border border-violet-500/20 bg-violet-500/10 p-4 sm:col-span-2">
                                                <dt className="text-xs text-violet-300">{t("Expected transfer amount")}</dt>
                                                <dd className="mt-1 text-xl font-bold text-white">
                                                    {formatCurrency(order.amountDueNow)}
                                                </dd>
                                            </div>
                                        </dl>
                                    </>
                                ) : (
                                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
                                        {t("Bank transfer details are not currently configured.")}
                                    </div>
                                )}
                            </div>

                            <div className="border-t border-slate-800 px-5 py-5">
                                <div className="mb-4 flex items-center gap-3">
                                    <ImageIcon size={19} className="text-violet-300" />
                                    <div>
                                        <h3 className="font-semibold text-white">{t("Customer payment proof")}</h3>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            {hasDigitalItems
                                                ? t("Required for digital bank-transfer orders before payment can be approved.")
                                                : t("Optional evidence supplied by the customer for this bank transfer.")}
                                        </p>
                                    </div>
                                </div>

                                {paymentProofLoading ? (
                                    <div className="flex min-h-48 items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950/50 text-sm text-slate-500">
                                        <LoaderCircle size={18} className="animate-spin" />
                                        {t("Loading payment proof...")}
                                    </div>
                                ) : paymentProofError ? (
                                    <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                                        {paymentProofError}
                                    </div>
                                ) : paymentProofUrl ? (
                                    <a
                                        href={paymentProofUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="group block overflow-hidden rounded-xl border border-slate-800 bg-black/20"
                                    >
                                        <img
                                            src={paymentProofUrl}
                                            alt={t("Customer payment proof")}
                                            className="max-h-[520px] w-full object-contain transition group-hover:opacity-95"
                                        />
                                        <div className="flex items-center justify-between gap-3 border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
                                            <span className="truncate">{order.paymentProofFileName ?? t("Payment proof")}</span>
                                            <span>{t("Open full image")}</span>
                                        </div>
                                    </a>
                                ) : (
                                    <div className={[
                                        "rounded-xl border px-4 py-4 text-sm leading-6",
                                        hasDigitalItems
                                            ? "border-amber-500/20 bg-amber-500/10 text-amber-200"
                                            : "border-slate-800 bg-slate-950/50 text-slate-500",
                                    ].join(" ")}>
                                        <p>
                                            {hasDigitalItems
                                                ? t("The customer has not uploaded a payment proof yet. Payment approval is disabled until one is submitted.")
                                                : t("No payment proof was uploaded for this order.")}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => void refreshPaymentProof()}
                                            disabled={paymentProofLoading}
                                            className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/35 px-3 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                                        >
                                            <RefreshCw size={14} className={paymentProofLoading ? "animate-spin" : ""} />
                                            {t("Refresh payment proof")}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </section>
                    )}

                    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/40">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
                            <div className="flex items-center gap-3">
                                <ServerCog size={19} className="text-violet-300" />
                                <div>
                                    <h3 className="font-semibold text-white">{t("ERPNext synchronization")}</h3>
                                    <p className="mt-0.5 text-xs text-slate-500">{t("Track the accounting and fulfillment documents created for this order.")}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {erpSync && (
                                    <span className={[
                                        "rounded-full border px-2.5 py-1 text-xs font-semibold",
                                        erpSync.status === "Synced"
                                            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                                            : erpSync.status === "Failed"
                                              ? "border-rose-500/20 bg-rose-500/10 text-rose-300"
                                              : "border-amber-500/20 bg-amber-500/10 text-amber-300",
                                    ].join(" ")}>{t(erpSync.status)}</span>
                                )}
                                <button
                                    type="button"
                                    onClick={() => erpSync?.status === "Failed" ? void retryErpSync() : void loadErpSync()}
                                    disabled={erpSyncLoading || erpSyncRetrying || erpSyncNotLinked}
                                    className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <RefreshCw size={14} className={(erpSyncLoading || erpSyncRetrying) ? "animate-spin" : ""} />
                                    {t(erpSync?.status === "Failed" ? "Retry sync" : "Refresh")}
                                </button>
                            </div>
                        </div>

                        {erpSyncLoading && !erpSync ? (
                            <div className="flex items-center gap-2 px-5 py-5 text-sm text-slate-500">
                                <LoaderCircle size={16} className="animate-spin" />
                                {t("Loading ERPNext synchronization...")}
                            </div>
                        ) : erpSyncNotLinked ? (
                            <p className="px-5 py-5 text-sm text-slate-500">{t("This order is not linked to ERPNext.")}</p>
                        ) : erpSync ? (
                            <div className="p-5">
                                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                    {([
                                        ["Sales order", erpSync.remoteSalesOrderName],
                                        ["Delivery note", erpSync.remoteDeliveryNoteName],
                                        ["Sales invoice", erpSync.remoteSalesInvoiceName],
                                        ["Payment entry", erpSync.remotePaymentEntryName],
                                    ] satisfies Array<[string, string | null]>).map(([label, value]) => (
                                        <div key={label} className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                                            <p className="text-xs text-slate-500">{t(label)}</p>
                                            <p className="mt-1 truncate text-sm font-medium text-white" title={value ?? undefined}>{value ?? t("Not yet")}</p>
                                        </div>
                                    ))}
                                </div>
                                <p className="mt-3 text-xs text-slate-500">
                                    {t("Last synchronized")}: {formatErpSyncDate(erpSync.lastSyncedAt)}
                                </p>
                                {(erpSync.errorMessage || erpSyncError) && (
                                    <div className="mt-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                                        {erpSync.errorMessage ?? erpSyncError}
                                    </div>
                                )}
                            </div>
                        ) : erpSyncError ? (
                            <div className="px-5 py-5 text-sm text-rose-300">{erpSyncError}</div>
                        ) : null}
                    </section>

                    <section className="overflow-hidden rounded-2xl border border-slate-800">
                        <div className="border-b border-slate-800 bg-slate-950/40 px-5 py-4">
                            <h3 className="font-semibold text-white">
                                Order items
                            </h3>
                        </div>

                        <div className="data-table-scroll overflow-x-auto">
                            <table className="data-table w-full min-w-[760px] table-fixed">
                                <colgroup>
                                    <col className="w-[34%]" />
                                    <col className="w-[12%]" />
                                    <col className="w-[18%]" />
                                    <col className="w-[18%]" />
                                    <col className="w-[18%]" />
                                </colgroup>
                                <thead className="border-b border-slate-800 bg-slate-950/30">
                                    <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        <th className="px-5 py-3">
                                            Product
                                        </th>

                                        <th className="px-5 py-3">
                                            Quantity
                                        </th>

                                        <th className="px-5 py-3">
                                            Unit price
                                        </th>

                                        <th className="px-5 py-3">
                                            Unit cost
                                        </th>

                                        <th className="px-5 py-3 text-end">
                                            Line total
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-800">
                                    {order.items.map(
                                        (item) => (
                                            <tr
                                                key={
                                                    item.id
                                                }
                                            >
                                                <td className="px-5 py-4">
                                                    <p className="text-sm font-medium text-white">
                                                        {
                                                            item.productName
                                                        }
                                                    </p>

                                                    {item.colorName ? (
                                                        <p className="mt-1 text-xs text-slate-400">
                                                            Color: {" "}
                                                            <span
                                                                className="me-1 inline-block size-2.5 rounded-full align-middle ring-1 ring-white/30"
                                                                style={{
                                                                    backgroundColor:
                                                                        item.colorHex ??
                                                                        "transparent",
                                                                }}
                                                            />
                                                            {
                                                                item.colorName
                                                            }
                                                        </p>
                                                    ) : null}

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        Product ID:{" "}
                                                        {
                                                            item.productId
                                                        }
                                                    </p>
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-300">
                                                    {
                                                        item.quantity
                                                    }
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-300">
                                                    {formatCurrency(
                                                        item.unitPrice,
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-300">
                                                    {item.unitCost ===
                                                    null
                                                        ? "Not set"
                                                        : formatCurrency(
                                                              item.unitCost,
                                                          )}
                                                </td>

                                                <td className="px-5 py-4 text-end text-sm font-semibold text-white">
                                                    {formatCurrency(
                                                        item.lineTotal,
                                                    )}
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="space-y-2 border-t border-slate-800 bg-slate-950/30 px-5 py-4">
                            <div className="flex justify-between gap-4 text-sm">
                                <span className="text-slate-500">
                                    Subtotal
                                </span>

                                <span className="font-medium text-slate-200">
                                    {formatCurrency(
                                        order.subtotal,
                                    )}
                                </span>
                            </div>

                            <div className="flex justify-between gap-4 text-sm">
                                <span className="text-slate-500">
                                    Shipping
                                </span>

                                <span className="font-medium text-slate-200">
                                    {formatCurrency(
                                        order.shippingAmount,
                                    )}
                                </span>
                            </div>

                            <div className="flex justify-between gap-4 border-t border-slate-800 pt-3">
                                <span className="font-semibold text-white">
                                    Total
                                </span>

                                <span className="text-lg font-bold text-white">
                                    {formatCurrency(
                                        order.totalAmount,
                                    )}
                                </span>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            {showCancelConfirmation && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cancel-order-title"
                    onClick={() => {
                        if (!isUpdating) {
                            setShowCancelConfirmation(false);
                        }
                    }}
                >
                    <div
                        className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0b0f1a] p-6 shadow-2xl"
                        onClick={(event) => {
                            event.stopPropagation();
                        }}
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">
                                <AlertTriangle size={21} />
                            </div>

                            <div>
                                <h3
                                    id="cancel-order-title"
                                    className="font-semibold text-white"
                                >
                                    {t("Cancel this order?")}
                                </h3>

                                <p className="mt-2 text-sm leading-6 text-slate-400">
                                    {hasCreatedDarbShipment
                                        ? t(
                                              "The Darb shipment will be cancelled first. After Darb confirms the cancellation, the local order will be cancelled and its product quantities returned to stock.",
                                          )
                                        : t(
                                              "The order will be cancelled and its product quantities returned to stock. This action cannot be undone.",
                                          )}
                                </p>
                            </div>
                        </div>

                        {actionError && (
                            <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
                                {actionError}
                            </div>
                        )}

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => {
                                    setShowCancelConfirmation(false);
                                }}
                                className="cursor-pointer rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {t("Keep order")}
                            </button>

                            <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => {
                                    void confirmCancellation();
                                }}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isUpdating && (
                                    <LoaderCircle
                                        size={16}
                                        className="animate-spin"
                                    />
                                )}

                                {t("Yes, cancel order")}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {showRefundConfirmation && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="refund-order-title"
                    onClick={() => {
                        if (!isUpdating) {
                            setShowRefundConfirmation(false);
                        }
                    }}
                >
                    <div
                        className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0b0f1a] p-6 shadow-2xl"
                        onClick={(event) => {
                            event.stopPropagation();
                        }}
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                                <AlertTriangle size={21} />
                            </div>

                            <div>
                                <h3
                                    id="refund-order-title"
                                    className="font-semibold text-white"
                                >
                                    Refund this payment?
                                </h3>

                                <p className="mt-2 text-sm leading-6 text-slate-400">
                                    Refunding order {formatOrderNumber(order.id)}
                                    will mark the payment as refunded, cancel the
                                    order and return its product quantities to
                                    stock. This action cannot be undone.
                                </p>
                            </div>
                        </div>

                        {actionError && (
                            <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
                                {actionError}
                            </div>
                        )}

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => {
                                    setShowRefundConfirmation(false);
                                }}
                                className="cursor-pointer rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Keep payment
                            </button>

                            <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => {
                                    void confirmRefund();
                                }}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isUpdating && (
                                    <LoaderCircle
                                        size={16}
                                        className="animate-spin"
                                    />
                                )}

                                Yes, refund payment
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

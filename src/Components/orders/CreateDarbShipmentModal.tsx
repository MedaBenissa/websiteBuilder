import {
    CircleAlert,
    LoaderCircle,
    Truck,
    X,
} from "lucide-react";
import {
    useEffect,
} from "react";

import {
    useI18n,
} from "../../i18n/I18nProvider";

interface CreateDarbShipmentModalProps {
    open: boolean;
    orderNumber: string;
    retry: boolean;
    paymentMethod: "Cash" | "BankTransfer" | "EzonePay" | null;
    paymentStatus: string | null;
    submitting: boolean;
    error: string | null;
    onCancel: () => void;
    onConfirm: () => void;
}

export default function CreateDarbShipmentModal({
    open,
    orderNumber,
    retry,
    paymentMethod,
    paymentStatus,
    submitting,
    error,
    onCancel,
    onConfirm,
}: CreateDarbShipmentModalProps) {
    const { t } = useI18n();
    const unconfirmedBankTransfer =
        paymentMethod === "BankTransfer" &&
        paymentStatus !== "Paid";
    const unconfirmedEzonePay =
        paymentMethod === "EzonePay" &&
        paymentStatus !== "Paid";

    useEffect(() => {
        if (!open) {
            return;
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (
                event.key === "Escape" &&
                !submitting
            ) {
                onCancel();
            }
        }

        window.addEventListener(
            "keydown",
            handleKeyDown,
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown,
            );
        };
    }, [
        onCancel,
        open,
        submitting,
    ]);

    if (!open) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-[120] grid place-items-center bg-slate-950/80 p-4 backdrop-blur-md"
            role="presentation"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !submitting
                ) {
                    onCancel();
                }
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-darb-shipment-title"
                aria-describedby="create-darb-shipment-description"
                className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-700/80 bg-[#0b1020] shadow-2xl shadow-black/60"
            >
                <header className="relative overflow-hidden border-b border-slate-800 px-5 py-5 sm:px-6">
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 via-transparent to-violet-500/10" />

                    <div className="relative flex items-start justify-between gap-4">
                        <div className="flex min-w-0 items-start gap-3">
                            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-200 shadow-lg shadow-cyan-950/30">
                                <Truck size={22} />
                            </div>

                            <div className="min-w-0">
                                <h2
                                    id="create-darb-shipment-title"
                                    className="text-lg font-bold text-white sm:text-xl"
                                >
                                    {retry
                                        ? t("Retry Darb Assabil shipment?")
                                        : t("Create Darb Assabil shipment?")}
                                </h2>
                                <p
                                    id="create-darb-shipment-description"
                                    className="mt-2 text-sm leading-6 text-slate-400"
                                >
                                    {t("Send this order to Darb Assabil using the saved delivery details.")}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            aria-label={t("Close")}
                            disabled={submitting}
                            onClick={onCancel}
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-700/70 text-slate-400 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </header>

                <div className="space-y-4 px-5 py-5 sm:px-6">
                    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/55 px-4 py-3">
                        <span className="text-sm text-slate-400">
                            {t("Order")}
                        </span>
                        <strong
                            dir="ltr"
                            className="rounded-lg bg-slate-800 px-3 py-1.5 font-mono text-sm text-white"
                        >
                            {orderNumber}
                        </strong>
                    </div>

                    {unconfirmedBankTransfer && (
                        <div className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-4 text-sm leading-6 text-amber-100">
                            <CircleAlert
                                size={19}
                                className="mt-0.5 shrink-0 text-amber-300"
                            />
                            <div>
                                <strong className="font-semibold text-amber-200">
                                    {t("Bank-transfer shipment")}
                                </strong>
                                <p className="mt-1 text-amber-100/85">
                                    {t("This shipment will be created before payment is confirmed. Darb Assabil will receive a note that payment is by bank transfer and that the product amount must not be collected from the customer. Verify the transfer before preparing or releasing the order.")}
                                </p>
                            </div>
                        </div>
                    )}


                    {unconfirmedEzonePay && (
                        <div className="flex items-start gap-3 rounded-2xl border border-rose-400/25 bg-rose-400/10 px-4 py-4 text-sm leading-6 text-rose-100">
                            <CircleAlert
                                size={19}
                                className="mt-0.5 shrink-0 text-rose-300"
                            />
                            <div>
                                <strong className="font-semibold text-rose-200">
                                    {t("Ezone Pay payment pending")}
                                </strong>
                                <p className="mt-1 text-rose-100/85">
                                    {t("The shipment can only be created after Ezone Pay confirms the product payment. Delivery will still be collected in cash from the receiver.")}
                                </p>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div
                            role="alert"
                            className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm leading-6 text-rose-200"
                        >
                            {error}
                        </div>
                    )}
                </div>

                <footer className="flex flex-col-reverse gap-3 border-t border-slate-800 bg-slate-950/35 px-5 py-5 sm:flex-row sm:justify-end sm:px-6">
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={onCancel}
                        className="min-h-11 rounded-xl border border-slate-700 px-5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {t("Cancel")}
                    </button>

                    <button
                        type="button"
                        disabled={submitting || unconfirmedEzonePay}
                        onClick={onConfirm}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cyan-300/25 bg-gradient-to-r from-cyan-500 to-sky-500 px-5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-950/30 transition hover:from-cyan-400 hover:to-sky-400 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                        {submitting ? (
                            <LoaderCircle
                                size={17}
                                className="animate-spin"
                            />
                        ) : (
                            <Truck size={17} />
                        )}

                        {submitting
                            ? t("Creating shipment...")
                            : retry
                                ? t("Retry shipment")
                                : t("Create shipment")}
                    </button>
                </footer>
            </section>
        </div>
    );
}

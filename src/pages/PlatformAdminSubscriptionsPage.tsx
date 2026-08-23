import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { Link } from "react-router";
import { Check, ChevronLeft, ChevronRight, LoaderCircle, RefreshCw, X } from "lucide-react";

import {
    getAdminSubscriptionPaymentHistory,
    getAdminSubscriptionPlans,
    getPlatformBankDetails,
    getSubscriptionPaymentProof,
    getSubscriptionPaymentsForReview,
    reviewSubscriptionPayment,
    updatePlatformBankDetails,
    updateSubscriptionPlan,
    type AdminSubscriptionPaymentPage,
    type BankDetails,
    type SubscriptionPayment,
    type SubscriptionPlan,
} from "../services/subscriptionApi";

const emptyBankDetails: BankDetails = {
    bankName: "",
    accountHolder: "",
    accountNumber: "",
    iban: "",
    instructions: "",
};

const PAYMENT_HISTORY_PAGE_SIZE = 20;
const emptyPaymentHistory: AdminSubscriptionPaymentPage = {
    items: [],
    page: 0,
    size: PAYMENT_HISTORY_PAGE_SIZE,
    totalItems: 0,
    totalPages: 0,
};

function planPriceDrafts(plans: SubscriptionPlan[]) {
    return Object.fromEntries(
        plans.map((plan) => [
            plan.code,
            plan.price.toFixed(2),
        ]),
    ) as Record<string, string>;
}

export default function PlatformAdminSubscriptionsPage() {
    const { getToken } = useAuth();
    const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
    const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
    const [payments, setPayments] = useState<SubscriptionPayment[]>([]);
    const [paymentHistory, setPaymentHistory] = useState<AdminSubscriptionPaymentPage>(emptyPaymentHistory);
    const [bankDetails, setBankDetails] = useState<BankDetails>(emptyBankDetails);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState<string | null>(null);
    const initialLoadStarted = useRef(false);

    const load = async () => {
        setLoading(true);
        setError(null);

        try {
            const [nextPlans, nextPayments, nextBankDetails, nextHistory] =
                await Promise.all([
                    getAdminSubscriptionPlans(getToken),
                    getSubscriptionPaymentsForReview(getToken),
                    getPlatformBankDetails(getToken),
                    getAdminSubscriptionPaymentHistory(getToken, 0, PAYMENT_HISTORY_PAGE_SIZE),
                ]);

            setPlans(nextPlans);
            setPriceDrafts(planPriceDrafts(nextPlans));
            setPayments(nextPayments);
            setBankDetails(nextBankDetails);
            setPaymentHistory(nextHistory);
        } catch (reason) {
            setError(
                reason instanceof Error
                    ? reason.message
                    : "Platform administrator access is required.",
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (initialLoadStarted.current) return;
        initialLoadStarted.current = true;
        void load();
    }, [getToken]);

    async function refreshPayments(page = paymentHistory.page) {
        setBusy("refresh-payments");
        setError(null);

        try {
            const [nextPayments, nextHistory] = await Promise.all([
                getSubscriptionPaymentsForReview(getToken),
                getAdminSubscriptionPaymentHistory(getToken, page, PAYMENT_HISTORY_PAGE_SIZE),
            ]);
            setPayments(nextPayments);
            setPaymentHistory(nextHistory);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not refresh subscription payments.");
        } finally {
            setBusy(null);
        }
    }

    const hasPriceChanges = plans.some(
        (plan) => (priceDrafts[plan.code] ?? plan.price.toFixed(2)) !== plan.price.toFixed(2),
    );

    async function savePlanPrices() {
        const changedPlans = plans.filter(
            (plan) => (priceDrafts[plan.code] ?? plan.price.toFixed(2)) !== plan.price.toFixed(2),
        );

        if (changedPlans.length === 0) {
            setSuccess("There are no plan-price changes to save.");
            return;
        }

        const updates: Array<{ plan: SubscriptionPlan; price: number }> = [];

        for (const plan of changedPlans) {
            const rawPrice = priceDrafts[plan.code]?.trim() ?? "";
            const price = Number(rawPrice);

            if (!rawPrice || !Number.isFinite(price) || price < 0) {
                setError(`Enter a valid price for ${plan.name}.`);
                setSuccess(null);
                return;
            }

            updates.push({ plan, price });
        }

        setBusy("plans");
        setError(null);
        setSuccess(null);

        try {
            const savedPlans = await Promise.all(
                updates.map(({ plan, price }) =>
                    updateSubscriptionPlan(getToken, plan.code, price),
                ),
            );
            const savedByCode = new Map(
                savedPlans.map((plan) => [plan.code, plan]),
            );
            const nextPlans = plans.map(
                (plan) => savedByCode.get(plan.code) ?? plan,
            );

            setPlans(nextPlans);
            setPriceDrafts(planPriceDrafts(nextPlans));
            setSuccess("Plan prices saved successfully.");
        } catch (reason) {
            setError(
                reason instanceof Error
                    ? reason.message
                    : "Could not update plan prices.",
            );
        } finally {
            setBusy(null);
        }
    }

    async function review(payment: SubscriptionPayment, action: "approve" | "reject") {
        setBusy(`payment-${payment.id}`);
        setError(null);
        setSuccess(null);

        try {
            await reviewSubscriptionPayment(getToken, payment.id, action);
            await refreshPayments(paymentHistory.page);
            setSuccess(
                action === "approve"
                    ? "Subscription payment approved."
                    : "Subscription payment rejected.",
            );
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not review payment.");
        } finally {
            setBusy(null);
        }
    }

    async function viewProof(payment: SubscriptionPayment) {
        setBusy(`proof-${payment.id}`);
        setError(null);

        try {
            const blob = await getSubscriptionPaymentProof(getToken, payment.id);
            const url = URL.createObjectURL(blob);
            window.open(url, "_blank", "noopener,noreferrer");
            window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not load payment proof.");
        } finally {
            setBusy(null);
        }
    }

    async function saveBankDetails() {
        setBusy("bank");
        setError(null);
        setSuccess(null);

        try {
            const saved = await updatePlatformBankDetails(getToken, bankDetails);
            setBankDetails(saved);
            setSuccess("Bank details saved successfully.");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not save bank details.");
        } finally {
            setBusy(null);
        }
    }

    return (
        <main className="min-h-screen bg-[#070a13] px-4 py-8 text-slate-100 sm:px-8">
            <div className="mx-auto max-w-6xl space-y-8">
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold text-violet-300">Platform operations</p>
                        <h1 className="mt-1 text-3xl font-bold text-white">Subscriptions</h1>
                        <p className="mt-2 text-slate-400">Manage plan pricing and approve merchant bank-transfer proofs.</p>
                    </div>
                    <Link to="/platform-admin/overview" className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-bold text-slate-100 transition hover:border-violet-400 hover:bg-slate-800">Merchant overview</Link>
                </header>

                {error && (
                    <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-100">
                        {error}
                    </p>
                )}
                {success && (
                    <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-100">
                        {success}
                    </p>
                )}

                {loading ? (
                    <div className="flex min-h-64 items-center justify-center text-slate-400">
                        <LoaderCircle className="animate-spin" />
                    </div>
                ) : (
                    <>
                        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold">Plans</h2>
                                    <p className="mt-1 text-sm text-slate-400">Edit prices, then save all changes when you are ready.</p>
                                </div>
                                <button
                                    type="button"
                                    disabled={busy !== null || !hasPriceChanges}
                                    onClick={() => void savePlanPrices()}
                                    className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {busy === "plans" ? "Saving prices..." : "Save plan prices"}
                                </button>
                            </div>

                            <div className="mt-4 grid gap-4 md:grid-cols-2">
                                {plans.map((plan) => (
                                    <div key={plan.code} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                                        <p className="font-semibold text-white">{plan.name}</p>
                                        <p className="text-sm text-slate-400">{plan.durationMonths} months</p>
                                        <label className="mt-3 block text-xs text-slate-400">
                                            Price ({plan.currency})
                                            <input
                                                value={priceDrafts[plan.code] ?? plan.price.toFixed(2)}
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                disabled={busy !== null}
                                                onChange={(event) => {
                                                    setPriceDrafts((current) => ({
                                                        ...current,
                                                        [plan.code]: event.target.value,
                                                    }));
                                                    setSuccess(null);
                                                }}
                                                className="mt-1 block w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                                            />
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                            <h2 className="text-lg font-bold">Platform bank-transfer details</h2>
                            <p className="mt-1 text-sm text-slate-400">These details are shown to merchants when they choose to pay their subscription by bank transfer.</p>
                            <div className="mt-4 grid gap-3 md:grid-cols-2">
                                {([
                                    ["bankName", "Bank name"],
                                    ["accountHolder", "Account holder"],
                                    ["accountNumber", "Account number"],
                                    ["iban", "IBAN"],
                                ] as const).map(([key, label]) => (
                                    <label key={key} className="text-sm text-slate-300">
                                        {label}
                                        <input
                                            value={bankDetails[key]}
                                            disabled={busy !== null}
                                            onChange={(event) => {
                                                setBankDetails((current) => ({
                                                    ...current,
                                                    [key]: event.target.value,
                                                }));
                                                setSuccess(null);
                                            }}
                                            className="mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                                        />
                                    </label>
                                ))}
                            </div>
                            <label className="mt-3 block text-sm text-slate-300">
                                Transfer instructions
                                <textarea
                                    value={bankDetails.instructions}
                                    disabled={busy !== null}
                                    onChange={(event) => {
                                        setBankDetails((current) => ({
                                            ...current,
                                            instructions: event.target.value,
                                        }));
                                        setSuccess(null);
                                    }}
                                    className="mt-1 block min-h-24 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                                />
                            </label>
                            <button
                                type="button"
                                disabled={busy !== null}
                                onClick={() => void saveBankDetails()}
                                className="mt-4 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {busy === "bank" ? "Saving..." : "Save bank details"}
                            </button>
                        </section>

                        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
                            <div className="border-b border-slate-800 p-5">
                                <h2 className="text-lg font-bold">Bank transfer reviews</h2>
                            </div>
                            {payments.length === 0 ? (
                                <p className="p-5 text-slate-400">No bank transfer proofs are waiting for review.</p>
                            ) : (
                                <>
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-left text-sm">
                                        <thead className="bg-slate-950/70 text-slate-400">
                                            <tr><th className="p-4">Reference</th><th className="p-4">Plan</th><th className="p-4">Amount</th><th className="p-4">Proof</th><th className="p-4">Actions</th></tr>
                                        </thead>
                                        <tbody>
                                            {payments.map((payment) => (
                                                <tr key={payment.id} className="border-t border-slate-800">
                                                    <td className="p-4 font-mono text-xs">{payment.reference}</td>
                                                    <td className="p-4">{payment.planName}</td>
                                                    <td className="p-4">{payment.currency} {payment.amount.toFixed(2)}</td>
                                                    <td className="p-4">
                                                        {payment.proofUploaded ? <button type="button" disabled={busy !== null} onClick={() => void viewProof(payment)} className="text-violet-300 underline">View proof</button> : "—"}
                                                    </td>
                                                    <td className="flex gap-2 p-4">
                                                        <button type="button" aria-label="Approve payment" disabled={busy !== null} onClick={() => void review(payment, "approve")} className="rounded-lg bg-emerald-500/15 p-2 text-emerald-300"><Check size={16} /></button>
                                                        <button type="button" aria-label="Reject payment" disabled={busy !== null} onClick={() => void review(payment, "reject")} className="rounded-lg bg-rose-500/15 p-2 text-rose-300"><X size={16} /></button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="hidden flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 p-4 text-sm text-slate-400">
                                    <span>{paymentHistory.totalItems} payments · Page {paymentHistory.page + 1} of {Math.max(paymentHistory.totalPages, 1)}</span>
                                    <div className="flex items-center gap-2">
                                        <button type="button" aria-label="Previous payment page" disabled={busy !== null || paymentHistory.page === 0} onClick={() => void refreshPayments(paymentHistory.page - 1)} className="rounded-lg border border-slate-700 p-2 text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"><ChevronLeft size={16} /></button>
                                        <button type="button" aria-label="Next payment page" disabled={busy !== null || paymentHistory.page + 1 >= paymentHistory.totalPages} onClick={() => void refreshPayments(paymentHistory.page + 1)} className="rounded-lg border border-slate-700 p-2 text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"><ChevronRight size={16} /></button>
                                    </div>
                                </div>
                                </>
                            )}
                        </section>

                        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
                                <div>
                                    <h2 className="text-lg font-bold">All subscription payments</h2>
                                    <p className="mt-1 text-sm text-slate-400">Most recent first. Track every merchant subscription attempt, including Ezone payments.</p>
                                </div>
                                <button
                                    type="button"
                                    disabled={busy !== null}
                                    onClick={() => void refreshPayments()}
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-bold text-slate-100 transition hover:border-violet-400 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <RefreshCw size={16} className={busy === "refresh-payments" ? "animate-spin" : ""} />
                                    {busy === "refresh-payments" ? "Refreshing..." : "Refresh payments"}
                                </button>
                            </div>
                            {paymentHistory.items.length === 0 ? (
                                <p className="p-5 text-slate-400">No subscription payments yet.</p>
                            ) : (
                                <>
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-left text-sm">
                                        <thead className="bg-slate-950/70 text-slate-400">
                                            <tr><th className="p-4">Merchant</th><th className="p-4">Plan</th><th className="p-4">Method</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Paid</th></tr>
                                        </thead>
                                        <tbody>
                                            {paymentHistory.items.map(({ payment, merchantName }) => (
                                                <tr key={payment.id} className="border-t border-slate-800">
                                                    <td className="p-4 font-semibold text-white">{merchantName}</td>
                                                    <td className="p-4">{payment.planName}</td>
                                                    <td className="p-4">{payment.paymentMethod === "EzonePay" ? "Ezone Pay" : "Bank transfer"}</td>
                                                    <td className="p-4">{payment.currency} {payment.amount.toFixed(2)}</td>
                                                    <td className="p-4"><span className={payment.status === "Paid" ? "text-emerald-300" : "text-amber-300"}>{payment.status}</span></td>
                                                    <td className="p-4 text-slate-400">{payment.paidAt ? new Date(payment.paidAt).toLocaleString() : "—"}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 p-4 text-sm text-slate-400">
                                    <span>{paymentHistory.totalItems} payments / Page {paymentHistory.page + 1} of {Math.max(paymentHistory.totalPages, 1)}</span>
                                    <div className="flex items-center gap-2">
                                        <button type="button" aria-label="Previous payment page" disabled={busy !== null || paymentHistory.page === 0} onClick={() => void refreshPayments(paymentHistory.page - 1)} className="rounded-lg border border-slate-700 p-2 text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"><ChevronLeft size={16} /></button>
                                        <button type="button" aria-label="Next payment page" disabled={busy !== null || paymentHistory.page + 1 >= paymentHistory.totalPages} onClick={() => void refreshPayments(paymentHistory.page + 1)} className="rounded-lg border border-slate-700 p-2 text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"><ChevronRight size={16} /></button>
                                    </div>
                                </div>
                                </>
                            )}
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}

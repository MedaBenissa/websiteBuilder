import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { Link } from "react-router";
import {
    Activity,
    ChevronLeft,
    ChevronRight,
    ClipboardCheck,
    LoaderCircle,
    RefreshCw,
    UsersRound,
    WalletCards,
    type LucideIcon,
} from "lucide-react";

import { useI18n } from "../i18n/I18nProvider";
import {
    getPlatformAdminOverview,
    type PlatformAdminOverview,
    type PlatformMerchantOverview,
} from "../services/platformAdminApi";

const PAGE_SIZE = 20;

function formatAmount(value: number, currency: string, locale: "ar" | "en") {
    const amount = new Intl.NumberFormat(locale === "ar" ? "ar-LY" : "en", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value ?? 0);

    return `${locale === "ar" && currency === "LYD" ? "د.ل" : currency} ${amount}`;
}

function formatDate(value: string | null, locale: "ar" | "en") {
    if (!value) return "—";
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-LY" : "en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
}

function statusClass(status: string) {
    if (["Published", "Active", "Paid"].includes(status)) return "border-emerald-400/25 bg-emerald-500/10 text-emerald-200";
    if (["Trialing", "Pending", "Confirmed", "AwaitingReview"].includes(status)) return "border-amber-400/25 bg-amber-500/10 text-amber-200";
    if (["Expired", "Suspended", "Revoked", "Unpublished"].includes(status)) return "border-rose-400/25 bg-rose-500/10 text-rose-200";
    return "border-slate-600 bg-slate-800 text-slate-300";
}

function StatusPill({ value }: { value: string }) {
    return <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(value)}`}>{value}</span>;
}

function MerchantRow({ merchant, locale }: { merchant: PlatformMerchantOverview; locale: "ar" | "en" }) {
    return (
        <tr className="border-t border-slate-800 align-top">
            <td className="p-4">
                <p className="font-semibold text-white">{merchant.merchantName}</p>
                <p className="mt-1 text-xs text-slate-500">/{merchant.slug || "—"}</p>
            </td>
            <td className="p-4"><StatusPill value={merchant.storefrontStatus} /></td>
            <td className="p-4"><StatusPill value={merchant.subscriptionStatus} /></td>
            <td className="p-4 font-semibold text-slate-100">{merchant.ordersLast30Days}</td>
            <td className="p-4 font-semibold text-slate-100">{formatAmount(merchant.paidRevenueLast30Days, merchant.currencyCode, locale)}</td>
            <td className="p-4 text-slate-200">{merchant.openOrderCount}</td>
            <td className="p-4 text-slate-200">{merchant.awaitingPaymentReviewCount}</td>
            <td className="p-4 text-xs text-slate-400">{formatDate(merchant.lastOrderAt, locale)}</td>
        </tr>
    );
}

export default function PlatformAdminOverviewPage() {
    const { getToken } = useAuth();
    const { locale } = useI18n();
    const [overview, setOverview] = useState<PlatformAdminOverview | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const initialLoadStarted = useRef(false);

    async function load(page = 0, isRefresh = false) {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);

        try {
            setOverview(await getPlatformAdminOverview(getToken, page, PAGE_SIZE));
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not load platform operations.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }

    useEffect(() => {
        if (initialLoadStarted.current) return;
        initialLoadStarted.current = true;
        void load();
    }, [getToken]);

    const summary = overview?.summary;

    return (
        <main className="min-h-screen bg-[#070a13] px-4 py-8 text-slate-100 sm:px-8">
            <div className="mx-auto max-w-7xl space-y-7">
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold text-violet-300">Platform operations</p>
                        <h1 className="mt-1 text-3xl font-bold text-white">Merchant overview</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Monitor storefront health and operational workload without exposing customer, order, payment-proof, or access-link data.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Link to="/platform-admin/subscriptions" className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-bold text-slate-100 transition hover:border-violet-400 hover:bg-slate-800">Subscription controls</Link>
                        <button
                            type="button"
                            onClick={() => void load(overview?.merchants.page ?? 0, true)}
                            disabled={loading || refreshing}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-bold text-slate-100 transition hover:border-violet-400 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
                            {refreshing ? "Refreshing..." : "Refresh"}
                        </button>
                    </div>
                </header>

                {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100">{error}</p>}

                {loading || !summary ? (
                    <div className="flex min-h-64 items-center justify-center text-slate-400"><LoaderCircle className="animate-spin" /></div>
                ) : (
                    <>
                        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <MetricCard icon={UsersRound} label="Merchants" value={summary.merchantCount} detail={`${summary.publishedStorefrontCount} published storefronts`} />
                            <MetricCard icon={WalletCards} label="Paid subscriptions" value={summary.activeSubscriptionCount} detail={`${summary.trialingSubscriptionCount} trials · ${summary.expiredSubscriptionCount} expired`} />
                            <MetricCard icon={Activity} label="Orders, last 30 days" value={summary.ordersLast30Days} detail={`${summary.openOrderCount} open fulfilment tasks`} />
                            <MetricCard icon={ClipboardCheck} label="Payment reviews" value={summary.awaitingPaymentReviewCount} detail="Customer bank-transfer orders awaiting merchant review" />
                        </section>

                        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold text-white">Paid sales, last 30 days</h2>
                                    <p className="mt-1 text-sm text-slate-400">Currencies are intentionally kept separate and never combined.</p>
                                </div>
                                <span className="text-xs text-slate-500">Generated {formatDate(overview.generatedAt, locale)}</span>
                            </div>
                            {summary.paidRevenueLast30Days.length === 0 ? (
                                <p className="mt-5 text-sm text-slate-400">No paid sales recorded in this period.</p>
                            ) : (
                                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                    {summary.paidRevenueLast30Days.map((revenue) => (
                                        <div key={revenue.currencyCode} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                                            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{revenue.currencyCode}</p>
                                            <p className="mt-2 text-xl font-bold text-white">{formatAmount(revenue.revenue, revenue.currencyCode, locale)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
                                <div>
                                    <h2 className="text-lg font-bold text-white">Merchant health</h2>
                                    <p className="mt-1 text-sm text-slate-400">Aggregated operational signals per merchant. No customer identities or payment documents are displayed here.</p>
                                </div>
                                <span className="text-sm text-slate-400">{overview.merchants.totalItems} merchants</span>
                            </div>
                            {overview.merchants.items.length === 0 ? (
                                <p className="p-5 text-slate-400">No merchants yet.</p>
                            ) : (
                                <>
                                    <div className="overflow-x-auto">
                                        <table className="min-w-[960px] w-full text-left text-sm">
                                            <thead className="bg-slate-950/70 text-xs uppercase tracking-wide text-slate-400">
                                                <tr>
                                                    <th className="p-4 font-semibold">Merchant</th><th className="p-4 font-semibold">Storefront</th><th className="p-4 font-semibold">Subscription</th><th className="p-4 font-semibold">Orders (30d)</th><th className="p-4 font-semibold">Paid sales (30d)</th><th className="p-4 font-semibold">Open</th><th className="p-4 font-semibold">Reviews</th><th className="p-4 font-semibold">Last order</th>
                                                </tr>
                                            </thead>
                                            <tbody>{overview.merchants.items.map((merchant) => <MerchantRow key={merchant.merchantId} merchant={merchant} locale={locale} />)}</tbody>
                                        </table>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 p-4 text-sm text-slate-400">
                                        <span>Page {overview.merchants.page + 1} of {Math.max(overview.merchants.totalPages, 1)}</span>
                                        <div className="flex items-center gap-2">
                                            <button type="button" aria-label="Previous merchant page" disabled={refreshing || overview.merchants.page === 0} onClick={() => void load(overview.merchants.page - 1, true)} className="rounded-lg border border-slate-700 p-2 text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"><ChevronLeft size={16} /></button>
                                            <button type="button" aria-label="Next merchant page" disabled={refreshing || overview.merchants.page + 1 >= overview.merchants.totalPages} onClick={() => void load(overview.merchants.page + 1, true)} className="rounded-lg border border-slate-700 p-2 text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"><ChevronRight size={16} /></button>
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

function MetricCard({ icon: Icon, label, value, detail }: { icon: LucideIcon; label: string; value: number; detail: string }) {
    return (
        <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center gap-3 text-violet-300"><Icon size={19} /><p className="text-sm font-semibold text-slate-300">{label}</p></div>
            <p className="mt-4 text-3xl font-bold text-white">{value}</p>
            <p className="mt-2 text-sm leading-5 text-slate-400">{detail}</p>
        </article>
    );
}

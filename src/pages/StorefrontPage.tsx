import {
    ArrowRight,
    CheckCircle2,
    Edit3,
    Eye,
    Globe2,
    LayoutTemplate,
    LoaderCircle,
    Palette,
    Rocket,
    RotateCcw,
    Store,
    WandSparkles,
} from "lucide-react";

import {
    useEffect,
    useState,
} from "react";

import {
    useAuth,
} from "@clerk/react";

import {
    useNavigate,
} from "react-router";

import AppLayout from "../Components/layout/AppLayout/AppLayout";

import {
    useMerchant,
} from "../Context/MerchantContext";

import { useI18n } from "../i18n/I18nProvider";

import {
    ApiError,
} from "../services/apiClient";

import {
    getStorefront,
    restartStorefrontSetup,
    startStorefrontSetup,
    type Storefront as StorefrontModel,
} from "../services/storefrontApi";

type PageState =
    | "loading"
    | "not-started"
    | "ready"
    | "error";

function errorMessage(
    exception: unknown,
    fallback: string,
): string {
    return exception instanceof Error
        ? exception.message
        : fallback;
}

export default function StorefrontPage() {
    const { t } = useI18n();
    const {
        activeMerchant,
    } = useMerchant();

    const {
        getToken,
        isLoaded,
        isSignedIn,
    } = useAuth();

    const navigate = useNavigate();

    const merchantId =
        activeMerchant?.id ?? null;

    const [storefront, setStorefront] =
        useState<StorefrontModel | null>(null);
    const [pageState, setPageState] =
        useState<PageState>("loading");
    const [actionLoading, setActionLoading] =
        useState(false);
    const [restartOpen, setRestartOpen] =
        useState(false);
    const [restarting, setRestarting] =
        useState(false);
    const [error, setError] =
        useState<string | null>(null);

    useEffect(() => {
        if (
            !isLoaded ||
            !isSignedIn ||
            merchantId === null
        ) {
            return;
        }

        const resolvedMerchantId = merchantId;
        let cancelled = false;

        async function load() {
            setPageState("loading");
            setError(null);

            try {
                const response =
                    await getStorefront(
                        getToken,
                        resolvedMerchantId,
                    );

                if (!cancelled) {
                    setStorefront(response);
                    setPageState("ready");
                }
            } catch (exception) {
                if (cancelled) {
                    return;
                }

                if (
                    exception instanceof ApiError &&
                    exception.status === 404
                ) {
                    setStorefront(null);
                    setPageState("not-started");
                    return;
                }

                setError(
                    errorMessage(
                        exception,
                        "Could not load the storefront.",
                    ),
                );
                setPageState("error");
            }
        }

        void load();

        return () => {
            cancelled = true;
        };
    }, [
        getToken,
        isLoaded,
        isSignedIn,
        merchantId,
    ]);

    async function startSetup() {
        if (
            merchantId === null ||
            actionLoading
        ) {
            return;
        }

        setActionLoading(true);
        setError(null);

        try {
            const response =
                await startStorefrontSetup(
                    getToken,
                    merchantId,
                );

            setStorefront(response);
            navigate("/store/setup");
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not start storefront setup.",
                ),
            );
        } finally {
            setActionLoading(false);
        }
    }

    async function restartSetup() {
        if (
            merchantId === null ||
            restarting
        ) {
            return;
        }

        setRestarting(true);
        setError(null);

        try {
            await restartStorefrontSetup(
                getToken,
                merchantId,
            );

            setRestartOpen(false);
            navigate("/store/setup");
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not restart storefront setup.",
                ),
            );
        } finally {
            setRestarting(false);
        }
    }

    if (!activeMerchant) {
        return null;
    }

    const setupReady =
        storefront?.setupStatus === "Ready";
    const published =
        storefront?.status === "Published";

    return (
        <AppLayout
            title="Online store"
            subtitle={`/${activeMerchant.slug}`}
        >
            <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <div className="mx-auto max-w-7xl">
                    {error && (
                        <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                            {error}
                        </div>
                    )}

                    {pageState === "loading" && (
                        <div className="flex min-h-[560px] items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/60">
                            <div className="text-center">
                                <LoaderCircle className="mx-auto animate-spin text-violet-400" />
                                <p className="mt-4 text-sm text-slate-400">
                                    Loading your online store...
                                </p>
                            </div>
                        </div>
                    )}

                    {pageState === "error" && (
                        <div className="rounded-3xl border border-slate-800 bg-slate-900/60 px-6 py-16 text-center">
                            <Store className="mx-auto text-slate-500" />
                            <h1 className="mt-5 text-xl font-semibold text-white">
                                Storefront unavailable
                            </h1>
                            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-400">
                                {error ??
                                    "We could not load the storefront information."}
                            </p>
                        </div>
                    )}

                    {pageState === "not-started" && (
                        <>
                            <section className="relative overflow-hidden rounded-[32px] border border-violet-500/20 bg-slate-950">
                                <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
                                <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />

                                <div className="relative grid gap-12 px-6 py-12 sm:px-10 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:px-14 lg:py-16">
                                    <div>
                                        <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300">
                                            <WandSparkles size={14} />
                                            Guided setup + content studio
                                        </div>
                                        <h1 className="mt-6 max-w-3xl text-4xl font-bold tracking-[-0.04em] text-white sm:text-5xl">
                                            Launch a storefront that feels like a real brand.
                                        </h1>
                                        <p className="mt-5 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
                                            Choose a professional starting direction, preview it live, then customize the full experience with drag-and-drop sections.
                                        </p>

                                        <button
                                            type="button"
                                            onClick={startSetup}
                                            disabled={actionLoading}
                                            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 transition hover:bg-violet-500 disabled:opacity-50"
                                        >
                                            {actionLoading ? (
                                                <LoaderCircle size={17} className="animate-spin" />
                                            ) : (
                                                <Rocket size={17} />
                                            )}
                                            Start launch studio
                                            <ArrowRight size={17} />
                                        </button>
                                    </div>

                                    <div className="rounded-3xl border border-slate-700/70 bg-slate-900/80 p-4 shadow-2xl shadow-black/40 backdrop-blur">
                                        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                                            <div className="flex gap-2">
                                                <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                                                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                                            </div>
                                            <span className="text-[10px] text-slate-600">
                                                /store/{activeMerchant.slug}
                                            </span>
                                        </div>

                                        <div className="mt-4 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500/25 via-slate-900 to-slate-950 p-5">
                                            <div className="flex items-center justify-between">
                                                <div className="h-2.5 w-20 rounded-full bg-white/80" />
                                                <div className="flex gap-2">
                                                    <div className="h-2 w-8 rounded-full bg-slate-600" />
                                                    <div className="h-2 w-8 rounded-full bg-slate-600" />
                                                </div>
                                            </div>
                                            <div className="mt-10 grid grid-cols-[1fr_0.8fr] items-center gap-5">
                                                <div>
                                                    <div className="h-3 w-24 rounded-full bg-violet-400/70" />
                                                    <div className="mt-4 h-6 w-full rounded-full bg-white/90" />
                                                    <div className="mt-2 h-6 w-4/5 rounded-full bg-white/90" />
                                                    <div className="mt-4 h-2.5 w-3/4 rounded-full bg-slate-500/60" />
                                                    <div className="mt-6 h-9 w-28 rounded-xl bg-violet-500" />
                                                </div>
                                                <div className="aspect-[0.82] rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 shadow-xl" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section className="mt-6 grid gap-4 md:grid-cols-3">
                                {[
                                    {
                                        icon: LayoutTemplate,
                                        title: "Strategic layouts",
                                        description:
                                            "Start from a product-led, brand-led or minimal customer journey.",
                                    },
                                    {
                                        icon: Palette,
                                        title: "Distinctive themes",
                                        description:
                                            "Apply coordinated colour, typography, shape and spacing systems.",
                                    },
                                    {
                                        icon: Edit3,
                                        title: "Guided content editor",
                                        description:
                                            "Drag, reorder and edit approved sections without breaking checkout.",
                                    },
                                ].map((feature) => {
                                    const Icon = feature.icon;
                                    return (
                                        <article
                                            key={feature.title}
                                            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                                        >
                                            <div className="grid h-11 w-11 place-items-center rounded-xl bg-violet-500/10 text-violet-300">
                                                <Icon size={20} />
                                            </div>
                                            <h2 className="mt-4 font-semibold text-white">
                                                {feature.title}
                                            </h2>
                                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                                {feature.description}
                                            </p>
                                        </article>
                                    );
                                })}
                            </section>
                        </>
                    )}

                    {pageState === "ready" && storefront && (
                        <section className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/60">
                            <div className="border-b border-slate-800 bg-gradient-to-r from-violet-500/10 via-transparent to-cyan-500/5 px-6 py-8 sm:px-8">
                                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                                    <div>
                                        <div className={published ? "inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300" : setupReady ? "inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300" : "inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300"}>
                                            {published ? <Globe2 size={14} /> : <CheckCircle2 size={14} />}
                                            {published
                                                ? "Published"
                                                : setupReady
                                                  ? "Ready to customize"
                                                  : "Setup in progress"}
                                        </div>
                                        <h1 className="mt-4 text-2xl font-bold text-white">
                                            {storefront.setupStatus === "InProgress"
                                                ? "Continue creating your storefront"
                                                : "Your storefront studio is ready"}
                                        </h1>
                                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
                                            {storefront.setupStatus === "InProgress"
                                                ? "Continue from the layout or theme step you last completed."
                                                : "Edit the page visually, test the customer experience and publish when it is ready."}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {storefront.setupStatus === "InProgress" ? (
                                            <button
                                                type="button"
                                                onClick={() => navigate("/store/setup")}
                                                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500"
                                            >
                                                Continue setup
                                                <ArrowRight size={17} />
                                            </button>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => navigate("/store/customize")}
                                                    className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500"
                                                >
                                                    <Edit3 size={17} />
                                                    Customize content
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => navigate("/store/preview")}
                                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
                                                >
                                                    <Eye size={17} />
                                                    Preview
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setRestartOpen(true)}
                                                    className="inline-flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-5 py-3 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/10"
                                                >
                                                    <RotateCcw size={17} />
                                                    Change theme or start over
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-4">
                                {[
                                    ["Setup", storefront.setupStatus],
                                    ["Publication", storefront.status],
                                    ["Layout", storefront.layoutPreset ?? "Not selected"],
                                    ["Theme", storefront.themePreset ?? "Not selected"],
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
                                    >
                                        <p className="text-xs text-slate-500">
                                            {label}
                                        </p>
                                        <p className="mt-1 font-medium text-white">
                                            {value}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </main>

            {restartOpen && (
                <div
                    className="fixed inset-0 z-[200] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="restart-storefront-title"
                >
                    <div className="w-full max-w-lg rounded-t-3xl border border-slate-700 bg-slate-950 p-6 shadow-2xl sm:rounded-3xl">
                        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/10 text-amber-300">
                            <RotateCcw size={22} />
                        </div>

                        <h2
                            id="restart-storefront-title"
                            className="mt-5 text-xl font-bold text-white"
                        >
                            {t("Restart storefront setup?")}
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-slate-400">
                            {t("You will return to layout and theme selection. Your products, customers and orders are not affected. Draft storefront customizations will be replaced when you finish the new setup.")}
                        </p>

                        {published && (
                            <p className="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm leading-6 text-emerald-200">
                                {t("Your currently published store will stay online until you publish the replacement design.")}
                            </p>
                        )}

                        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                disabled={restarting}
                                onClick={() => setRestartOpen(false)}
                                className="min-h-11 rounded-xl border border-slate-700 px-5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                            >
                                {t("Keep current design")}
                            </button>

                            <button
                                type="button"
                                disabled={restarting}
                                onClick={() => void restartSetup()}
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {restarting ? (
                                    <LoaderCircle size={17} className="animate-spin" />
                                ) : (
                                    <RotateCcw size={17} />
                                )}
                                {t("Restart setup")}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

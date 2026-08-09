import {
    ArrowLeft,
    ArrowRight,
    Check,
    LayoutTemplate,
    LoaderCircle,
    Palette,
    Rocket,
    Sparkles,
} from "lucide-react";

import {
    useEffect,
    useMemo,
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

import {
    ApiError,
} from "../services/apiClient";

import {
    completeStorefrontSetup,
    getStorefront,
    getStorefrontProducts,
    updateStorefrontSetup,
    type Storefront,
    type StorefrontLayoutPreset,
    type StorefrontProduct,
    type StorefrontThemePreset,
} from "../services/storefrontApi";

import {
    isActiveStorefrontProduct,
} from "../storefront/storefrontProduct";

import {
    layoutPresetOptions,
    themePresetOptions,
} from "../services/storefrontPresets";

import {
    createPresetSiteContent,
    merchantStorefrontContactFrom,
} from "../storefront/storefrontData";

import {
    createDraftSaveRequest,
} from "../storefront/storefrontPersistence";

import InteractiveStorefrontPreview, {
    type StorefrontPreviewViewport,
} from "../storefront/InteractiveStorefrontPreview";

import type {
    StorefrontPreviewPage,
} from "../storefront/storefrontTypes";

type WizardStep = 0 | 1 | 2;

function resolveStartingStep(
    storefront: Storefront,
): WizardStep {
    if (!storefront.layoutPreset) {
        return 0;
    }

    if (!storefront.themePreset) {
        return 1;
    }

    return 2;
}

function errorMessage(
    exception: unknown,
    fallback: string,
): string {
    return exception instanceof Error
        ? exception.message
        : fallback;
}

export default function StorefrontSetupPage() {
    const {
        activeMerchant,
    } = useMerchant();

    const {
        getToken,
        isLoaded,
        isSignedIn,
    } = useAuth();

    const navigate = useNavigate();

    const merchantId = activeMerchant?.id ?? null;

    const [storefront, setStorefront] = useState<Storefront | null>(null);
    const [products, setProducts] = useState<StorefrontProduct[]>([]);
    const [selectedLayout, setSelectedLayout] = useState<StorefrontLayoutPreset | null>(null,);
    const [selectedTheme, setSelectedTheme] = useState<StorefrontThemePreset | null>( null,);
    const [step, setStep] = useState<WizardStep>(0);
    const [viewport, setViewport] = useState<StorefrontPreviewViewport>("desktop");
    const [previewPage, setPreviewPage] = useState<StorefrontPreviewPage>("home");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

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
            setLoading(true);
            setError(null);

            try {
                const [storefrontResponse, productResponse] = await Promise.all([
                    getStorefront(getToken, resolvedMerchantId),
                    getStorefrontProducts(getToken, resolvedMerchantId)
                ]);

                if (cancelled) {
                    return;
                }

                if (storefrontResponse.setupStatus !== "InProgress") {
                    navigate("/store", {
                        replace: true,
                    });

                    return;
                }

                setStorefront(storefrontResponse);

                setProducts(productResponse.filter(isActiveStorefrontProduct));

                setSelectedLayout(
                    storefrontResponse.layoutPreset,
                );

                setSelectedTheme(
                    storefrontResponse.themePreset,
                );

                setStep(
                    resolveStartingStep(
                        storefrontResponse,
                    ),
                );
            } catch (exception) {
                if (cancelled) {
                    return;
                }

                if (
                    exception instanceof ApiError &&
                    exception.status === 404
                ) {
                    navigate("/store", {
                        replace: true,
                    });
                    return;
                }

                setError(
                    errorMessage(
                        exception,
                        "Could not load storefront setup.",
                    ),
                );
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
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
        navigate,
    ]);

    const merchantName =
        activeMerchant?.name ?? "Your store";
    const merchantSlug =
        activeMerchant?.slug ?? "store";
    const merchantContact =
        merchantStorefrontContactFrom(
            activeMerchant,
        );

    const previewSite = useMemo(
        () =>
            createPresetSiteContent(
                selectedLayout,
                selectedTheme,
                merchantName,
                merchantContact,
            ),
        [
            selectedLayout,
            selectedTheme,
            merchantName,
            merchantContact.email,
            merchantContact.phoneNumber,
            merchantContact.address,
        ],
    );

    const selectedLayoutOption =
        layoutPresetOptions.find(
            (option) =>
                option.value === selectedLayout,
        ) ?? null;

    const selectedThemeOption =
        themePresetOptions.find(
            (option) =>
                option.value === selectedTheme,
        ) ?? null;

    async function continueFromLayout() {
        if (
            merchantId === null ||
            !selectedLayout ||
            saving
        ) {
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const response =
                await updateStorefrontSetup(
                    getToken,
                    merchantId,
                    {
                        layoutPreset:
                            selectedLayout,
                    },
                );

            setStorefront(response);
            setStep(1);
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not save the layout.",
                ),
            );
        } finally {
            setSaving(false);
        }
    }

    async function continueFromTheme() {
        if (
            merchantId === null ||
            !selectedTheme ||
            saving
        ) {
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const response =
                await updateStorefrontSetup(
                    getToken,
                    merchantId,
                    {
                        themePreset:
                            selectedTheme,
                    },
                );

            setStorefront(response);
            setStep(2);
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not save the theme.",
                ),
            );
        } finally {
            setSaving(false);
        }
    }

    async function buildStore() {
        if (
            merchantId === null ||
            !selectedLayout ||
            !selectedTheme ||
            saving
        ) {
            return;
        }

        setSaving(true);
        setError(null);

        try {
            await completeStorefrontSetup(
                getToken,
                merchantId,
                createDraftSaveRequest(
                    previewSite,
                ),
            );

            navigate("/store/customize", {
                replace: true,
            });
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not create the storefront.",
                ),
            );
            setSaving(false);
        }
    }

    function goBack() {
        setError(null);

        if (step === 0) {
            navigate("/store");
            return;
        }

        setStep(
            (step - 1) as WizardStep,
        );
    }

    if (!activeMerchant) {
        return null;
    }

    const steps = [
        {
            title: "Layout",
            description: "Choose the selling flow",
            icon: LayoutTemplate,
        },
        {
            title: "Theme",
            description: "Set the visual personality",
            icon: Palette,
        },
        {
            title: "Launch",
            description: "Review and customize content",
            icon: Rocket,
        },
    ];

    return (
        <AppLayout
            title="Store setup"
            subtitle={`/${merchantSlug}`}
            contentMode="workspace"
        >
            <main className="w-full min-w-0 px-3 py-4 sm:px-4 lg:px-5 lg:py-5 xl:px-6">
                <div className="w-full min-w-0">
                    <section className="overflow-hidden rounded-[30px] border border-slate-800 bg-slate-950 shadow-2xl shadow-black/20">
                        <header className="border-b border-slate-800 bg-gradient-to-r from-violet-500/10 via-slate-950 to-cyan-500/5 px-5 py-6 sm:px-8">
                            <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-center">
                                <div>
                                    <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300">
                                        <Sparkles size={14} />
                                        Guided launch studio
                                    </div>
                                    <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                                        Build a storefront customers want to explore
                                    </h1>
                                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                                        Pick a starting structure and visual direction. You will enrich the store with your own text, images, logo and business details next.
                                    </p>
                                </div>

                                <div className="grid gap-2 sm:grid-cols-3">
                                    {steps.map(
                                        (item, index) => {
                                            const Icon =
                                                item.icon;
                                            const active =
                                                index === step;
                                            const complete =
                                                index < step;

                                            return (
                                                <div
                                                    key={item.title}
                                                    className={[
                                                        "min-w-[190px] rounded-2xl border px-4 py-3 transition",
                                                        active
                                                            ? "border-violet-500/50 bg-violet-500/10"
                                                            : complete
                                                              ? "border-emerald-500/20 bg-emerald-500/5"
                                                              : "border-slate-800 bg-slate-900/60",
                                                    ].join(" ")}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <span
                                                            className={[
                                                                "grid h-9 w-9 place-items-center rounded-xl",
                                                                active
                                                                    ? "bg-violet-500 text-white"
                                                                    : complete
                                                                      ? "bg-emerald-500/15 text-emerald-300"
                                                                      : "bg-slate-800 text-slate-500",
                                                            ].join(" ")}
                                                        >
                                                            {complete ? (
                                                                <Check size={16} />
                                                            ) : (
                                                                <Icon size={16} />
                                                            )}
                                                        </span>
                                                        <div>
                                                            <p className={active ? "text-sm font-semibold text-white" : complete ? "text-sm font-semibold text-emerald-300" : "text-sm font-semibold text-slate-500"}>
                                                                {item.title}
                                                            </p>
                                                            <p className="mt-0.5 text-[10px] text-slate-600">
                                                                {item.description}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        },
                                    )}
                                </div>
                            </div>
                        </header>

                        {error && (
                            <div className="mx-5 mt-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300 sm:mx-8">
                                {error}
                            </div>
                        )}

                        {loading ? (
                            <div className="flex min-h-[650px] items-center justify-center">
                                <div className="text-center">
                                    <LoaderCircle className="mx-auto animate-spin text-violet-400" />
                                    <p className="mt-4 text-sm text-slate-400">
                                        Loading launch studio...
                                    </p>
                                </div>
                            </div>
                        ) : storefront ? (
                            <div className="grid min-h-[760px] items-stretch xl:grid-cols-[minmax(340px,420px)_minmax(0,1fr)] 2xl:grid-cols-[440px_minmax(0,1fr)]">
                                <aside className="border-b border-slate-800 bg-slate-950 p-5 sm:p-7 xl:border-b-0 xl:border-r">
                                    {step === 0 && (
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
                                                Step 1 · Structure
                                            </p>
                                            <h2 className="mt-3 text-2xl font-bold text-white">
                                                Choose how customers discover products
                                            </h2>
                                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                                This controls section order, content density and the first impression.
                                            </p>

                                            <div className="mt-6 space-y-3">
                                                {layoutPresetOptions.map(
                                                    (option) => {
                                                        const selected =
                                                            option.value ===
                                                            selectedLayout;

                                                        return (
                                                            <button
                                                                type="button"
                                                                key={option.value}
                                                                onClick={() => {
                                                                    setSelectedLayout(
                                                                        option.value,
                                                                    );
                                                                    setError(null);
                                                                }}
                                                                className={[
                                                                    "w-full rounded-2xl border p-4 text-left transition",
                                                                    selected
                                                                        ? "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/10"
                                                                        : "border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900",
                                                                ].join(" ")}
                                                            >
                                                                <div className="flex items-start justify-between gap-4">
                                                                    <div>
                                                                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
                                                                            {option.eyebrow}
                                                                        </p>
                                                                        <h3 className="mt-1 text-base font-semibold text-white">
                                                                            {option.name}
                                                                        </h3>
                                                                    </div>
                                                                    <span className={selected ? "grid h-6 w-6 place-items-center rounded-full bg-violet-500 text-white" : "grid h-6 w-6 place-items-center rounded-full border border-slate-700"}>
                                                                        {selected && <Check size={14} />}
                                                                    </span>
                                                                </div>
                                                                <p className="mt-3 text-xs leading-5 text-slate-500">
                                                                    {option.description}
                                                                </p>
                                                                <div className="mt-4 flex flex-wrap gap-2">
                                                                    {option.features.map(
                                                                        (feature) => (
                                                                            <span
                                                                                key={feature}
                                                                                className="rounded-full border border-slate-800 bg-slate-950 px-2.5 py-1 text-[10px] text-slate-400"
                                                                            >
                                                                                {feature}
                                                                            </span>
                                                                        ),
                                                                    )}
                                                                </div>
                                                            </button>
                                                        );
                                                    },
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {step === 1 && (
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
                                                Step 2 · Personality
                                            </p>
                                            <h2 className="mt-3 text-2xl font-bold text-white">
                                                Choose the visual character
                                            </h2>
                                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                                Theme settings control colour, type, shape, spacing and visual depth.
                                            </p>

                                            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                                                {themePresetOptions.map(
                                                    (option) => {
                                                        const selected =
                                                            option.value ===
                                                            selectedTheme;

                                                        return (
                                                            <button
                                                                type="button"
                                                                key={option.value}
                                                                onClick={() => {
                                                                    setSelectedTheme(
                                                                        option.value,
                                                                    );
                                                                    setError(null);
                                                                }}
                                                                className={[
                                                                    "overflow-hidden rounded-2xl border text-left transition",
                                                                    selected
                                                                        ? "border-violet-500 ring-2 ring-violet-500/10"
                                                                        : "border-slate-800 hover:border-slate-700",
                                                                ].join(" ")}
                                                            >
                                                                <div
                                                                    className="p-3"
                                                                    style={{
                                                                        background:
                                                                            option.preview.background,
                                                                    }}
                                                                >
                                                                    <div
                                                                        className="rounded-xl border p-3"
                                                                        style={{
                                                                            background:
                                                                                option.preview.surface,
                                                                            borderColor:
                                                                                `${option.preview.mutedText}30`,
                                                                        }}
                                                                    >
                                                                        <div className="flex items-center justify-between">
                                                                            <div
                                                                                className="h-2.5 w-16 rounded-full"
                                                                                style={{
                                                                                    background:
                                                                                        option.preview.text,
                                                                                }}
                                                                            />
                                                                            <div
                                                                                className="h-6 w-14 rounded-full"
                                                                                style={{
                                                                                    background:
                                                                                        option.preview.primary,
                                                                                }}
                                                                            />
                                                                        </div>
                                                                        <div className="mt-4 grid grid-cols-[1fr_0.7fr] gap-2">
                                                                            <div
                                                                                className="h-14 rounded-lg"
                                                                                style={{
                                                                                    background:
                                                                                        `${option.preview.primary}28`,
                                                                                }}
                                                                            />
                                                                            <div
                                                                                className="h-14 rounded-lg"
                                                                                style={{
                                                                                    background:
                                                                                        `${option.preview.secondary}28`,
                                                                                }}
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="bg-slate-900 p-3.5">
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <div>
                                                                            <p className="text-sm font-semibold text-white">
                                                                                {option.name}
                                                                            </p>
                                                                            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-600">
                                                                                {option.mode} mode
                                                                            </p>
                                                                        </div>
                                                                        {selected && (
                                                                            <span className="grid h-6 w-6 place-items-center rounded-full bg-violet-500 text-white">
                                                                                <Check size={14} />
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </button>
                                                        );
                                                    },
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {step === 2 && (
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
                                                Step 3 · Create
                                            </p>
                                            <h2 className="mt-3 text-2xl font-bold text-white">
                                                Your starting storefront is ready
                                            </h2>
                                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                                The next screen is a guided content studio where you can edit approved sections, upload images, change text, reorder sections and preview every page.
                                            </p>

                                            <div className="mt-7 space-y-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setStep(0)}
                                                    className="flex w-full items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-left hover:border-slate-700"
                                                >
                                                    <div>
                                                        <p className="text-[10px] uppercase tracking-wider text-slate-600">
                                                            Layout
                                                        </p>
                                                        <p className="mt-1 font-semibold text-white">
                                                            {selectedLayoutOption?.name}
                                                        </p>
                                                    </div>
                                                    <span className="text-xs font-semibold text-violet-300">
                                                        Edit
                                                    </span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => setStep(1)}
                                                    className="flex w-full items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-left hover:border-slate-700"
                                                >
                                                    <div>
                                                        <p className="text-[10px] uppercase tracking-wider text-slate-600">
                                                            Theme
                                                        </p>
                                                        <p className="mt-1 font-semibold text-white">
                                                            {selectedThemeOption?.name}
                                                        </p>
                                                    </div>
                                                    <span className="text-xs font-semibold text-violet-300">
                                                        Edit
                                                    </span>
                                                </button>
                                            </div>

                                            <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                                                <p className="text-sm font-semibold text-emerald-200">
                                                    What happens next
                                                </p>
                                                <div className="mt-3 space-y-2 text-xs leading-5 text-emerald-100/60">
                                                    <p>✓ Your core storefront pages are generated.</p>
                                                    <p>✓ Product sections stay connected to active products.</p>
                                                    <p>✓ The store remains private until you publish.</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </aside>

                                <div className="flex min-h-0 bg-slate-900/60 p-3 sm:p-5 2xl:p-6">
                                    <div className="min-h-[620px] w-full flex-1 xl:min-h-[690px]">
                                        <InteractiveStorefrontPreview
                                            site={previewSite}
                                            merchantName={merchantName}
                                            merchantSlug={merchantSlug}
                                            currency={activeMerchant?.currencyCode}
                                            products={products}
                                            currentPage={previewPage}
                                            viewport={viewport}
                                            onPageChange={setPreviewPage}
                                            onViewportChange={setViewport}
                                            mode="setup"
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        {!loading && storefront && (
                            <footer className="flex flex-col-reverse justify-between gap-3 border-t border-slate-800 bg-slate-950 px-5 py-5 sm:flex-row sm:items-center sm:px-8">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={goBack}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                                >
                                    <ArrowLeft size={16} />
                                    {step === 0
                                        ? "Back to store"
                                        : "Back"}
                                </button>

                                {step === 0 && (
                                    <button
                                        type="button"
                                        disabled={saving || !selectedLayout}
                                        onClick={continueFromLayout}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {saving ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                                        Continue to themes
                                    </button>
                                )}

                                {step === 1 && (
                                    <button
                                        type="button"
                                        disabled={saving || !selectedTheme}
                                        onClick={continueFromTheme}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {saving ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                                        Review storefront
                                    </button>
                                )}

                                {step === 2 && (
                                    <button
                                        type="button"
                                        disabled={saving || !selectedLayout || !selectedTheme}
                                        onClick={buildStore}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Rocket size={16} />}
                                        {saving
                                            ? "Creating your store..."
                                            : "Create and customize store"}
                                    </button>
                                )}
                            </footer>
                        )}
                    </section>
                </div>
            </main>
        </AppLayout>
    );
}

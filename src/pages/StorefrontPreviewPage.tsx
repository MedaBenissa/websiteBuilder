import {
    ArrowLeft,
    Globe2,
    LoaderCircle,
    Lock,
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

import AppLayout
    from "../Components/layout/AppLayout/AppLayout";

import {
    useMerchant,
} from "../Context/MerchantContext";

import {
    ApiError,
} from "../services/apiClient";

import {
    getStorefrontEditor,
    getStorefrontPreview,
    publishStorefront,
    unpublishStorefront,
    type Storefront,
    type StorefrontProduct,
} from "../services/storefrontApi";

import InteractiveStorefrontPreview, {
    type StorefrontPreviewViewport,
} from "../storefront/InteractiveStorefrontPreview";

import {
    createPresetSiteContent,
    merchantStorefrontContactFrom,
} from "../storefront/storefrontData";

import {
    hydrateStorefrontSite,
} from "../storefront/storefrontPersistence";

import type {
    StorefrontPreviewPage,
    StorefrontSiteContent,
} from "../storefront/storefrontTypes";

function errorMessage(
    exception: unknown,
    fallback: string,
): string {
    return exception instanceof Error
        ? exception.message
        : fallback;
}

function shouldUseLegacyPreviewFallback(
    exception: unknown,
): boolean {
    if (
        exception instanceof ApiError &&
        exception.status === 404
    ) {
        return true;
    }

    return (
        exception instanceof TypeError &&
        exception.message
            .toLowerCase()
            .includes("failed to fetch")
    );
}

export default function StorefrontPreviewPage() {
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
        useState<Storefront | null>(null);
    const [site, setSite] =
        useState<StorefrontSiteContent | null>(
            null,
        );
    const [products, setProducts] =
        useState<StorefrontProduct[]>([]);
    const [currentPage, setCurrentPage] =
        useState<StorefrontPreviewPage>(
            "home",
        );
    const [viewport, setViewport] =
        useState<StorefrontPreviewViewport>(
            "desktop",
        );
    const [loading, setLoading] =
        useState(true);
    const [saving, setSaving] =
        useState(false);
    const [error, setError] =
        useState<string | null>(null);

    useEffect(() => {
        if (
            !activeMerchant ||
            !isLoaded ||
            !isSignedIn ||
            merchantId === null
        ) {
            return;
        }

        const resolvedMerchantId = merchantId;
        const resolvedMerchant = activeMerchant;
        let cancelled = false;

        async function load() {
            setLoading(true);
            setError(null);

            try {
                const response =
                    await getStorefrontEditor(
                        getToken,
                        resolvedMerchantId,
                    );

                if (cancelled) {
                    return;
                }

                setStorefront(
                    response.storefront,
                );
                setSite(
                    hydrateStorefrontSite(
                        response.storefront,
                        response.pages,
                        resolvedMerchant.name,
                        merchantStorefrontContactFrom(
                            resolvedMerchant,
                        ),
                    ),
                );
                setProducts(response.products);
            } catch (exception) {
                if (
                    shouldUseLegacyPreviewFallback(
                        exception,
                    )
                ) {
                    try {
                        const preview =
                            await getStorefrontPreview(
                                getToken,
                                resolvedMerchantId,
                            );

                        if (cancelled) {
                            return;
                        }

                        const fallback =
                            createPresetSiteContent(
                                preview.storefront
                                    .layoutPreset,
                                preview.storefront
                                    .themePreset,
                                resolvedMerchant.name,
                                merchantStorefrontContactFrom(
                                    resolvedMerchant,
                                ),
                            );

                        fallback.pages.home =
                            hydrateStorefrontSite(
                                preview.storefront,
                                [preview.homePage],
                                resolvedMerchant.name,
                                merchantStorefrontContactFrom(
                                    resolvedMerchant,
                                ),
                            ).pages.home;

                        setStorefront(
                            preview.storefront,
                        );
                        setSite(fallback);
                        setProducts(
                            preview.products,
                        );
                    } catch (fallbackError) {
                        if (!cancelled) {
                            setError(
                                errorMessage(
                                    fallbackError,
                                    "Could not load the storefront preview.",
                                ),
                            );
                        }
                    }
                } else if (!cancelled) {
                    setError(
                        errorMessage(
                            exception,
                            "Could not load the storefront preview.",
                        ),
                    );
                }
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
        activeMerchant,
        getToken,
        isLoaded,
        isSignedIn,
        merchantId,
    ]);

    async function togglePublication() {
        if (
            !storefront ||
            merchantId === null ||
            saving
        ) {
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const updated =
                storefront.status === "Published"
                    ? await unpublishStorefront(
                        getToken,
                        merchantId,
                    )
                    : await publishStorefront(
                        getToken,
                        merchantId,
                    );

            setStorefront(updated);
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not update publication status.",
                ),
            );
        } finally {
            setSaving(false);
        }
    }

    if (!activeMerchant) {
        return null;
    }

    const published =
        storefront?.status === "Published";

    return (
        <AppLayout
            title="Store preview"
            subtitle={`/${activeMerchant.slug}`}
        >
            <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <div className="mx-auto max-w-[1700px]">
                    <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:flex-row sm:items-center">
                        <div>
                            <div className="flex items-center gap-2">
                                {published ? (
                                    <Globe2
                                        size={17}
                                        className="text-emerald-300"
                                    />
                                ) : (
                                    <Lock
                                        size={17}
                                        className="text-amber-300"
                                    />
                                )}
                                <p className="text-sm font-semibold text-white">
                                    {published
                                        ? "Store is published"
                                        : "Private preview"}
                                </p>
                            </div>
                            <p className="mt-1 text-sm text-slate-500">
                                Switch pages, test navigation and review desktop or mobile before publishing.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={() =>
                                    navigate("/store")
                                }
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                            >
                                <ArrowLeft size={16} />
                                Back
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/store/customize",
                                    )
                                }
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                            >
                                Customize
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    void togglePublication()
                                }
                                disabled={
                                    saving || loading
                                }
                                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
                            >
                                {saving ? (
                                    <LoaderCircle
                                        size={16}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Globe2 size={16} />
                                )}
                                {published
                                    ? "Unpublish"
                                    : "Publish store"}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                            {error}
                        </div>
                    )}

                    {loading || !site ? (
                        <div className="flex min-h-[620px] items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/60">
                            <LoaderCircle className="animate-spin text-violet-400" />
                        </div>
                    ) : (
                        <div className="h-[calc(100vh-230px)] min-h-[650px]">
                            <InteractiveStorefrontPreview
                                site={site}
                                merchantName={
                                    activeMerchant.name
                                }
                                merchantSlug={
                                    activeMerchant.slug
                                }
                                currency={
                                    activeMerchant.currencyCode
                                }
                                products={products}
                                currentPage={
                                    currentPage
                                }
                                viewport={viewport}
                                onPageChange={
                                    setCurrentPage
                                }
                                onViewportChange={
                                    setViewport
                                }
                                mode="preview"
                            />
                        </div>
                    )}
                </div>
            </main>
        </AppLayout>
    );
}

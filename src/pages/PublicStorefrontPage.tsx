import {
    LoaderCircle,
    RefreshCw,
    Store,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    useLocation,
    useNavigate,
    useParams,
} from "react-router";

import {
    ApiError,
} from "../services/apiClient";

import {
    getPublicStorefront,
    getPublicStorefrontByDomain,
    type PublicStorefrontResponse,
} from "../services/storefrontApi";

import StorefrontRenderer
    from "../storefront/StorefrontRenderer";

import {
    hydratePublishedStorefrontSite,
} from "../storefront/storefrontPersistence";

import type {
    StorefrontPreviewPage,
} from "../storefront/storefrontTypes";

function resolvePage(
    pathname: string,
    merchantSlug: string,
    customDomain: boolean,
): StorefrontPreviewPage {
    const prefix = customDomain ? "" : `/store/${merchantSlug}`;
    const path = (customDomain ? pathname : pathname.slice(prefix.length))
        .replace(/\/$/, "");

    if (!path) {
        return "home";
    }

    if (path === "/about") {
        return "about";
    }

    if (path === "/contact") {
        return "contact";
    }

    if (path === "/cart") {
        return "cart";
    }

    if (path === "/checkout/success") {
        return "success";
    }

    if (path === "/checkout") {
        return "checkout";
    }

    if (path === "/products") {
        return "products";
    }

    if (path.startsWith("/products/")) {
        return "product";
    }

    return "home";
}

function resolveProductSlug(
    pathname: string,
    merchantSlug: string,
    customDomain: boolean,
): string | null {
    const prefix = customDomain
        ? "/products/"
        : `/store/${merchantSlug}/products/`;

    if (!pathname.startsWith(prefix)) {
        return null;
    }

    const encodedSlug = pathname
        .slice(prefix.length)
        .replace(/\/$/, "");

    if (!encodedSlug || encodedSlug.includes("/")) {
        return null;
    }

    try {
        return decodeURIComponent(encodedSlug);
    } catch {
        return encodedSlug;
    }
}

function publicStoreErrorMessage(
    exception: unknown,
): string {
    if (exception instanceof ApiError) {
        if (exception.status === 0) {
            return "The storefront could not connect to the backend. Confirm that Spring Boot is running on the VITE_API_BASE_URL address and that CORS allows this frontend.";
        }

        if (
            exception.status === 401 ||
            exception.status === 403
        ) {
            return "The public storefront endpoint is blocked by backend security. Permit GET /api/public/storefronts/** without authentication.";
        }

        if (exception.status === 404) {
            return "This store could not be found, is not published, or its public storefront endpoint has not been added yet.";
        }

        return `${exception.message} (HTTP ${exception.status})`;
    }

    return exception instanceof Error
        ? exception.message
        : "Could not load this store.";
}

export default function PublicStorefrontPage({
    customHostname,
}: {
    customHostname?: string;
}) {
    const {
        merchantSlug = "",
    } = useParams<{
        merchantSlug: string;
    }>();

    const location = useLocation();
    const navigate = useNavigate();

    const [response, setResponse] =
        useState<PublicStorefrontResponse | null>(
            null,
        );

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState<string | null>(null);

    const [reloadKey, setReloadKey] =
        useState(0);

    const loadStore = useCallback(
        async () => {
            if (!merchantSlug && !customHostname) {
                setLoading(false);
                setError(
                    "The store URL is missing its merchant slug.",
                );
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const result = customHostname
                    ? await getPublicStorefrontByDomain(customHostname)
                    : await getPublicStorefront(merchantSlug);

                setResponse(result);
            } catch (exception) {
                setResponse(null);
                setError(
                    publicStoreErrorMessage(
                        exception,
                    ),
                );
            } finally {
                setLoading(false);
            }
        },
        [customHostname, merchantSlug],
    );

    useEffect(() => {
        void reloadKey;
        void loadStore();
    }, [loadStore, reloadKey]);

    const currentPage = resolvePage(
        location.pathname,
        merchantSlug,
        Boolean(customHostname),
    );

    const selectedProductSlug =
        resolveProductSlug(
            location.pathname,
            merchantSlug,
            Boolean(customHostname),
        );

    const site = useMemo(() => {
        if (!response) {
            return null;
        }

        return hydratePublishedStorefrontSite(
            response.storefront,
            response.pages,
            response.merchant.name,
        );
    }, [response]);

    function navigateInsideStore(path: string) {
        if (
            path.startsWith("mailto:") ||
            path.startsWith("tel:") ||
            path.startsWith("http://") ||
            path.startsWith("https://")
        ) {
            window.location.assign(path);
            return;
        }

        const normalized =
            path.startsWith("/")
                ? path
                : `/${path}`;

        navigate(customHostname
            ? normalized
            : `/store/${merchantSlug}${
                normalized === "/"
                    ? ""
                    : normalized
            }`);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">
                <LoaderCircle className="animate-spin" />
            </div>
        );
    }

    if (error || !response || !site) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
                <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl">
                    <Store className="mx-auto text-slate-500" />

                    <h1 className="mt-5 text-xl font-semibold">
                        Store unavailable
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-slate-400">
                        {error ??
                            "This storefront is not published."}
                    </p>

                    <p className="mt-4 break-all rounded-xl bg-slate-950 px-3 py-2 font-mono text-xs text-slate-500">
                        {customHostname
                            ? "GET /api/public/storefronts/by-domain"
                            : "GET /api/public/storefronts/{merchantSlug}"}
                    </p>

                    <button
                        type="button"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
                        onClick={() =>
                            setReloadKey(
                                (current) =>
                                    current + 1,
                            )
                        }
                    >
                        <RefreshCw size={16} />
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div
            className={`sf-public-page sf-public-page--${currentPage}`}
        >
            <StorefrontRenderer
                site={site}
                currentPage={currentPage}
                merchantName={response.merchant.name}
                merchantSlug={response.merchant.slug}
                merchantPhone={
                    response.merchant.whatsappNumber ||
                    response.merchant.whatsAppNumber ||
                    response.merchant.phoneNumber ||
                    response.merchant.phone ||
                    response.merchant.contactPhone ||
                    response.merchant.businessPhone ||
                    undefined
                }
                mode="public"
                currency={response.products[0]?.currency}
                products={response.products}
                selectedProductSlug={selectedProductSlug}
                onNavigate={navigateInsideStore}
            />
        </div>
    );
}

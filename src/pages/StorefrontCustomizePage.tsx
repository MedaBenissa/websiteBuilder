import {
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    Eye,
    EyeOff,
    FileImage,
    Globe2,
    Home,
    Info,
    LayoutPanelLeft,
    LoaderCircle,
    Maximize2,
    Minimize2,
    PanelLeftClose,
    PanelLeftOpen,
    PanelRightClose,
    PanelRightOpen,
    Mail,
    PackageSearch,
    PanelBottom,
    PanelTop,
    RotateCcw,
    RefreshCw,
    Save,
    ShoppingBag,
    Sparkles,
    Store,
    Upload,
    X,
} from "lucide-react";

import {
    useEffect,
    useState,
    type ChangeEvent,
    type ReactNode,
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

import { useI18n } from "../i18n/I18nProvider";

import {
    ApiError,
} from "../services/apiClient";

import {
    getPublicStorefront,
    getStorefrontCustomDomains,
    getStorefrontEditor,
    getStorefrontPreview,
    publishStorefront,
    refreshStorefrontCustomDomain,
    removeStorefrontCustomDomain,
    restartStorefrontSetup,
    requestStorefrontCustomDomain,
    saveStorefrontDraft,
    unpublishStorefront,
    uploadStorefrontImage,
    type Storefront,
    type StorefrontCustomDomainOverview,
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
    createDraftSaveRequest,
    hydrateStorefrontSite,
} from "../storefront/storefrontPersistence";

import type {
    StorefrontPreviewPage,
    StorefrontSection,
    StorefrontSiteContent,
} from "../storefront/storefrontTypes";

import {
    isActiveStorefrontProduct,
    isProductAvailable,
} from "../storefront/storefrontProduct";

type EditablePage =
    | "home"
    | "about"
    | "contact";

type EditorNavItem = {
    id: string;
    label: string;
    icon: typeof Home;
    page?: StorefrontPreviewPage;
};

const globalItems: EditorNavItem[] = [
    {
        id: "branding",
        label: "Branding",
        icon: Store,
    },
    {
        id: "announcement",
        label: "Announcement",
        icon: Sparkles,
    },
    {
        id: "header",
        label: "Header",
        icon: PanelTop,
    },
    {
        id: "footer",
        label: "Footer",
        icon: PanelBottom,
    },
];

const pageItems: EditorNavItem[] = [
    {
        id: "page:home",
        label: "Home",
        icon: Home,
        page: "home",
    },
    {
        id: "page:about",
        label: "About",
        icon: Info,
        page: "about",
    },
    {
        id: "page:contact",
        label: "Contact",
        icon: Mail,
        page: "contact",
    },
    {
        id: "catalog",
        label: "Products",
        icon: ShoppingBag,
        page: "products",
    },
    {
        id: "product-page",
        label: "Product details",
        icon: PackageSearch,
        page: "product",
    },
];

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

function cloneSite(
    site: StorefrontSiteContent,
): StorefrontSiteContent {
    return structuredClone(site);
}

function sectionLabel(
    section: StorefrontSection,
): string {
    const labels: Record<
        StorefrontSection["type"],
        string
    > = {
        Hero: "Hero",
        CategoryShowcase: "Categories",
        ProductCollection: "Products",
        EditorialBanner: "Editorial banner",
        BrandStory: "Brand story",
        StoreBenefits: "Store benefits",
        Testimonials: "Testimonials",
        Newsletter: "Newsletter",
    };

    return labels[section.type];
}

function targetForSection(
    page: EditablePage,
    sectionId: string,
): string {
    return `section:${page}:${sectionId}`;
}

function parseSectionTarget(
    target: string,
): {
    page: EditablePage;
    sectionId: string;
} | null {
    const match = target.match(
        /^section:(home|about|contact):(.+)$/,
    );

    if (!match) {
        return null;
    }

    return {
        page: match[1] as EditablePage,
        sectionId: match[2],
    };
}

export default function StorefrontCustomizePage() {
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
    const [selectedTarget, setSelectedTarget] =
        useState<string>("branding");
    const [loading, setLoading] =
        useState(true);
    const [saving, setSaving] =
        useState(false);
    const [publishing, setPublishing] =
        useState(false);
    const [restartOpen, setRestartOpen] =
        useState(false);
    const [restarting, setRestarting] =
        useState(false);
    const [dirty, setDirty] =
        useState(false);
    const [error, setError] =
        useState<string | null>(null);
    const [notice, setNotice] =
        useState<string | null>(null);
    const [domainOverview, setDomainOverview] =
        useState<StorefrontCustomDomainOverview | null>(null);
    const [customDomainInput, setCustomDomainInput] =
        useState("");
    const [domainBusy, setDomainBusy] =
        useState(false);
    const [navigationOpen, setNavigationOpen] =
        useState(() => window.innerWidth >= 1100);
    const [settingsOpen, setSettingsOpen] =
        useState(() => window.innerWidth >= 1100);
    const [focusMode, setFocusMode] =
        useState(false);

    useEffect(() => {
        if (
            !isLoaded ||
            !isSignedIn ||
            merchantId === null ||
            !activeMerchant
        ) {
            return;
        }

        const resolvedMerchantId = merchantId;
        const resolvedMerchant = activeMerchant;
        let cancelled = false;

        function loadCustomDomains() {
            void getStorefrontCustomDomains(
                getToken,
                resolvedMerchantId,
            )
                .then((domains) => {
                    if (!cancelled) {
                        setDomainOverview(domains);
                    }
                })
                .catch(() => {
                    // Domain hosting is optional. It must never prevent the
                    // storefront studio from opening if its API is unavailable.
                    if (!cancelled) {
                        setDomainOverview(null);
                    }
                });
        }

        async function loadEditor() {
            setLoading(true);
            setError(null);
            setDomainOverview(null);

            try {
                const response = await getStorefrontEditor(
                    getToken,
                    resolvedMerchantId,
                );

                if (cancelled) {
                    return;
                }

                setStorefront(response.storefront);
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
                setProducts(
                    response.products.filter(
                        isActiveStorefrontProduct,
                    ),
                );
                loadCustomDomains();
            } catch (exception) {
                if (cancelled) {
                    return;
                }

                /*
                 * Temporary compatibility fallback while the
                 * aggregate /editor endpoint is being added.
                 */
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
                            preview.products.filter(
                                isActiveStorefrontProduct,
                            ),
                        );
                        loadCustomDomains();
                    } catch (fallbackError) {
                        setError(
                            errorMessage(
                                fallbackError,
                                "Could not load the storefront editor.",
                            ),
                        );
                    }
                } else {
                    setError(
                        errorMessage(
                            exception,
                            "Could not load the storefront editor.",
                        ),
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadEditor();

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

    useEffect(() => {
        if (!dirty) {
            return;
        }

        function warnBeforeLeaving(
            event: BeforeUnloadEvent,
        ) {
            event.preventDefault();
        }

        window.addEventListener(
            "beforeunload",
            warnBeforeLeaving,
        );

        return () => {
            window.removeEventListener(
                "beforeunload",
                warnBeforeLeaving,
            );
        };
    }, [dirty]);

    useEffect(() => {
        if (!notice) {
            return;
        }

        const timeoutId = window.setTimeout(() => {
            setNotice(null);
        }, 4500);

        return () => window.clearTimeout(timeoutId);
    }, [notice]);

    useEffect(() => {
        function handleEscape(event: KeyboardEvent) {
            if (
                event.key === "Escape" &&
                focusMode
            ) {
                setFocusMode(false);
            }
        }

        window.addEventListener(
            "keydown",
            handleEscape,
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleEscape,
            );
        };
    }, [focusMode]);

    const merchantName =
        activeMerchant?.name ?? "Your store";
    const merchantSlug =
        activeMerchant?.slug ?? "store";

    const defaultStorefrontUrl =
        (domainOverview?.defaultStorefrontUrl || "https://smartmasar.net/store/{slug}")
            .replace("{slug}", merchantSlug);

    async function addCustomDomain() {
        if (merchantId === null || !customDomainInput.trim()) {
            return;
        }

        setDomainBusy(true);
        setError(null);

        try {
            const domain = await requestStorefrontCustomDomain(
                getToken,
                merchantId,
                customDomainInput,
            );
            const refreshed = await getStorefrontCustomDomains(
                getToken,
                merchantId,
            );
            setDomainOverview(refreshed);
            setCustomDomainInput("");
            setNotice(domain.verificationTarget
                ? t("Custom domain added. Add the required CNAME shown below, then check verification.")
                : t("Custom domain saved."));
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not save the custom domain.",
                ),
            );
        } finally {
            setDomainBusy(false);
        }
    }

    async function refreshCustomDomain(domainId: number) {
        if (merchantId === null) return;
        setDomainBusy(true);
        setError(null);
        try {
            const domain = await refreshStorefrontCustomDomain(getToken, merchantId, domainId);
            const refreshed = await getStorefrontCustomDomains(getToken, merchantId);
            setDomainOverview(refreshed);
            setNotice(t(domain.status === "Active"
                ? "Custom domain is connected and ready."
                : "DNS is still being verified. Confirm your CNAME and try again shortly."));
        } catch (exception) {
            setError(errorMessage(exception, t("Could not check the custom domain.")));
        } finally {
            setDomainBusy(false);
        }
    }

    async function deleteCustomDomain(domainId: number) {
        if (merchantId === null) {
            return;
        }

        setDomainBusy(true);
        setError(null);

        try {
            await removeStorefrontCustomDomain(
                getToken,
                merchantId,
                domainId,
            );
            const refreshed = await getStorefrontCustomDomains(
                getToken,
                merchantId,
            );
            setDomainOverview(refreshed);
            setNotice("Custom domain removed.");
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not remove the custom domain.",
                ),
            );
        } finally {
            setDomainBusy(false);
        }
    }

    function updateSite(
        updater: (
            draft: StorefrontSiteContent,
        ) => void,
    ) {
        setSite((current) => {
            if (!current) {
                return current;
            }

            const next = cloneSite(current);
            updater(next);
            return next;
        });

        setDirty(true);
        setNotice(null);
    }

    function selectTarget(target: string) {
        setSelectedTarget(target);

        const section =
            parseSectionTarget(target);

        if (section) {
            setCurrentPage(section.page);
            return;
        }

        const item = pageItems.find(
            (candidate) =>
                candidate.id === target,
        );

        if (item?.page) {
            setCurrentPage(item.page);
        }

        if (target === "contact-details") {
            setCurrentPage("contact");
        }
    }

    function selectPage(
        page: StorefrontPreviewPage,
    ) {
        setCurrentPage(page);

        if (
            page === "home" ||
            page === "about" ||
            page === "contact"
        ) {
            const first =
                site?.pages[page]
                    .sections[0];

            setSelectedTarget(
                first
                    ? targetForSection(
                        page,
                        first.id,
                    )
                    : `page:${page}`,
            );
            return;
        }

        if (page === "products") {
            setSelectedTarget("catalog");
        } else if (page === "product") {
            setSelectedTarget(
                "product-page",
            );
        }
    }

    function moveSection(
        page: EditablePage,
        sectionId: string,
        direction: -1 | 1,
    ) {
        updateSite((draft) => {
            const sections =
                draft.pages[page].sections;
            const index = sections.findIndex(
                (section) =>
                    section.id === sectionId,
            );
            const nextIndex = index + direction;

            if (
                index < 0 ||
                nextIndex < 0 ||
                nextIndex >= sections.length
            ) {
                return;
            }

            const [section] =
                sections.splice(index, 1);
            sections.splice(
                nextIndex,
                0,
                section,
            );
        });
    }

    function toggleSection(
        page: EditablePage,
        sectionId: string,
    ) {
        updateSite((draft) => {
            const section =
                draft.pages[page]
                    .sections.find(
                        (candidate) =>
                            candidate.id ===
                            sectionId,
                    );

            if (section) {
                section.enabled =
                    !section.enabled;
            }
        });
    }

    async function saveDraft(): Promise<boolean> {
        if (
            !site ||
            merchantId === null ||
            saving
        ) {
            return false;
        }

        setSaving(true);
        setError(null);
        setNotice(null);

        try {
            const response =
                await saveStorefrontDraft(
                    getToken,
                    merchantId,
                    createDraftSaveRequest(site),
                );

            setStorefront(response.storefront);
            setSite(
                hydrateStorefrontSite(
                    response.storefront,
                    response.pages,
                    merchantName,
                ),
            );
            setProducts(response.products);
            setDirty(false);
            setNotice("Draft saved.");
            return true;
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not save the storefront draft.",
                ),
            );
            return false;
        } finally {
            setSaving(false);
        }
    }

    async function publishChanges() {
        if (
            merchantId === null ||
            publishing
        ) {
            return;
        }

        setPublishing(true);
        setError(null);
        setNotice(null);

        try {
            if (dirty) {
                const saved = await saveDraft();

                if (!saved) {
                    return;
                }
            }

            const updated =
                await publishStorefront(
                    getToken,
                    merchantId,
                );

            setStorefront(updated);

            try {
                await getPublicStorefront(
                    merchantSlug,
                );
            } catch (verificationError) {
                setError(
                    `The storefront was published, but the public URL could not load: ${errorMessage(
                        verificationError,
                        "Public storefront verification failed.",
                    )}`,
                );
                return;
            }

            setNotice(
                `Your storefront is published at /store/${merchantSlug}/`,
            );
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not publish the storefront.",
                ),
            );
        } finally {
            setPublishing(false);
        }
    }

    async function unpublishCurrentStorefront() {
        if (
            merchantId === null ||
            publishing
        ) {
            return;
        }

        setPublishing(true);
        setError(null);
        setNotice(null);

        try {
            const updated =
                await unpublishStorefront(
                    getToken,
                    merchantId,
                );

            setStorefront(updated);
            setNotice(
                "Your storefront is now unpublished.",
            );
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not unpublish the storefront.",
                ),
            );
        } finally {
            setPublishing(false);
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
        setNotice(null);

        try {
            await restartStorefrontSetup(
                getToken,
                merchantId,
            );

            setRestartOpen(false);
            navigate("/store/setup", {
                replace: true,
            });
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

    async function uploadImage(
        file: File,
    ): Promise<string> {
        if (merchantId === null) {
            throw new Error(
                "No active merchant is selected.",
            );
        }

        const allowed = new Set([
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/avif",
        ]);

        if (!allowed.has(file.type)) {
            throw new Error(
                "Use a JPG, PNG, WebP or AVIF image.",
            );
        }

        if (file.size > 8 * 1024 * 1024) {
            throw new Error(
                "The image must be smaller than 8 MB.",
            );
        }

        const response =
            await uploadStorefrontImage(
                getToken,
                merchantId,
                file,
            );

        return response.url;
    }

    if (!activeMerchant) {
        return null;
    }

    const published =
        storefront?.status === "Published";

    return (
        <AppLayout
            title="Website builder"
            subtitle={`/${merchantSlug}`}
            contentMode="workspace"
        >
            <main
                className={[
                    "store-editor-page",
                    focusMode
                        ? "store-editor-page--focus"
                        : "",
                ].join(" ")}
            >
                <header className="store-editor-topbar">
                    <div className="store-editor-topbar__identity">
                        <button
                            className="store-editor-back-button"
                            type="button"
                            onClick={() =>
                                navigate("/store")
                            }
                        >
                            <ArrowLeft size={16} />
                            Back
                        </button>

                        <div className="store-editor-topbar__heading">
                            <strong>
                                Storefront studio
                            </strong>
                            <span
                                className={[
                                    "store-editor-save-state",
                                    dirty
                                        ? "is-dirty"
                                        : "is-saved",
                                ].join(" ")}
                            >
                                {dirty
                                    ? "Unsaved changes"
                                    : "Draft saved"}
                            </span>
                        </div>
                    </div>

                    <div className="store-editor-topbar__actions">
                        <button
                            type="button"
                            className="store-editor-icon-button"
                            onClick={() =>
                                setNavigationOpen(
                                    (current) => !current,
                                )
                            }
                            aria-label={
                                navigationOpen
                                    ? "Hide content navigation"
                                    : "Show content navigation"
                            }
                            title={
                                navigationOpen
                                    ? "Hide content navigation"
                                    : "Show content navigation"
                            }
                        >
                            {navigationOpen ? (
                                <PanelLeftClose size={16} />
                            ) : (
                                <PanelLeftOpen size={16} />
                            )}
                        </button>

                        <button
                            type="button"
                            className="store-editor-icon-button"
                            onClick={() =>
                                setSettingsOpen(
                                    (current) => !current,
                                )
                            }
                            aria-label={
                                settingsOpen
                                    ? "Hide settings"
                                    : "Show settings"
                            }
                            title={
                                settingsOpen
                                    ? "Hide settings"
                                    : "Show settings"
                            }
                        >
                            {settingsOpen ? (
                                <PanelRightClose size={16} />
                            ) : (
                                <PanelRightOpen size={16} />
                            )}
                        </button>

                        <button
                            type="button"
                            className="store-editor-icon-button"
                            onClick={() =>
                                setFocusMode(
                                    (current) => !current,
                                )
                            }
                            aria-label={
                                focusMode
                                    ? "Exit focus mode"
                                    : "Open focus mode"
                            }
                            title={
                                focusMode
                                    ? "Exit focus mode"
                                    : "Open focus mode"
                            }
                        >
                            {focusMode ? (
                                <Minimize2 size={16} />
                            ) : (
                                <Maximize2 size={16} />
                            )}
                        </button>

                        <button
                            type="button"
                            className="store-editor-secondary"
                            onClick={() =>
                                setRestartOpen(true)
                            }
                            title="Choose another layout or theme"
                        >
                            <RotateCcw size={16} />
                            Change theme
                        </button>

                        <button
                            type="button"
                            className="store-editor-secondary"
                            onClick={() =>
                                navigate(
                                    "/store/preview",
                                )
                            }
                        >
                            <Eye size={16} />
                            Preview
                        </button>

                        <button
                            type="button"
                            className="store-editor-secondary"
                            disabled={saving || !dirty}
                            onClick={() =>
                                void saveDraft()
                            }
                        >
                            {saving ? (
                                <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                />
                            ) : (
                                <Save size={16} />
                            )}
                            Save draft
                        </button>

                        {published && (
                            <button
                                type="button"
                                className="store-editor-secondary"
                                disabled={publishing}
                                onClick={() =>
                                    void unpublishCurrentStorefront()
                                }
                            >
                                <EyeOff size={16} />
                                Unpublish
                            </button>
                        )}

                        <button
                            type="button"
                            className="store-editor-primary"
                            disabled={publishing}
                            onClick={() =>
                                void publishChanges()
                            }
                        >
                            {publishing ? (
                                <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                />
                            ) : (
                                <Globe2 size={16} />
                            )}
                            {published
                                ? "Publish changes"
                                : "Publish"}
                        </button>
                    </div>
                </header>

                <section className="store-editor-domains" aria-labelledby="store-editor-domains-title">
                    <div className="store-editor-domains__intro">
                        <span className="store-editor-domains__icon"><Globe2 size={17} /></span>
                        <div>
                            <h2 id="store-editor-domains-title">{t("Store address")}</h2>
                            <p>{t("Use your Smart Masar address now, or add a domain you already own.")}</p>
                        </div>
                    </div>
                    <div className="store-editor-domains__default">
                        <span>{t("Default address")}</span>
                        <strong dir="ltr">{defaultStorefrontUrl}</strong>
                    </div>
                    <form className="store-editor-domains__form" onSubmit={(event) => { event.preventDefault(); void addCustomDomain(); }}>
                        <label className="sr-only" htmlFor="storefront-custom-domain">{t("Custom domain")}</label>
                        <input id="storefront-custom-domain" value={customDomainInput} onChange={(event) => setCustomDomainInput(event.target.value)} disabled={domainBusy} placeholder="www.example.com" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
                        <button type="submit" disabled={domainBusy || !customDomainInput.trim()}>
                            {domainBusy ? <LoaderCircle size={15} className="animate-spin" /> : <Globe2 size={15} />}
                            {t("Add domain")}
                        </button>
                    </form>
                    {domainOverview && !domainOverview.providerConfigured && (
                        <p className="store-editor-domains__hint">{t("Your domain request is saved securely. DNS verification will be available when production domain hosting is enabled.")}</p>
                    )}
                    {domainOverview && domainOverview.domains.length > 0 && (
                        <div className="store-editor-domains__list">
                            {domainOverview.domains.map((domain) => (
                                <div key={domain.id} className="store-editor-domains__item">
                                    <div>
                                        <strong dir="ltr">{domain.hostname}</strong>
                                        <span className={`store-editor-domain-status store-editor-domain-status--${domain.status}`}>{t(domain.status === "Active" ? "Connected" : domain.status === "PendingVerification" ? "Awaiting DNS verification" : domain.status === "Failed" ? "Needs attention" : "Saved for setup")}</span>
                                        {domain.status !== "Active" && domain.verificationTarget && (
                                            <p className="store-editor-domains__dns-instruction">
                                                {t("Add a CNAME record for")} <b dir="ltr">{domain.hostname}</b> {t("pointing to")} <b dir="ltr">{domain.verificationTarget}</b>.
                                            </p>
                                        )}
                                    </div>
                                    <div className="store-editor-domains__actions">
                                        {domain.status !== "Active" && (
                                            <button type="button" disabled={domainBusy} onClick={() => void refreshCustomDomain(domain.id)}>
                                                <RefreshCw size={14} className={domainBusy ? "animate-spin" : ""} />
                                                {t("Check verification")}
                                            </button>
                                        )}
                                        <button type="button" disabled={domainBusy} onClick={() => void deleteCustomDomain(domain.id)}>{t("Remove")}</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {notice && (
                    <div
                        className="store-editor-toast"
                        role="status"
                    >
                        <span>{notice}</span>
                        <button
                            type="button"
                            aria-label={t("Dismiss notification")}
                            onClick={() => setNotice(null)}
                        >
                            <X size={15} />
                        </button>
                    </div>
                )}

                {error && (
                    <div
                        className="store-editor-message store-editor-message--error"
                        role="alert"
                    >
                        {error}
                    </div>
                )}

                {loading || !site ? (
                    <div className="store-editor-loading">
                        <LoaderCircle className="animate-spin" />
                        Loading storefront content...
                    </div>
                ) : (
                    <div
                        className={[
                            "store-editor-workspace",
                            navigationOpen
                                ? ""
                                : "store-editor-workspace--navigation-closed",
                            settingsOpen
                                ? ""
                                : "store-editor-workspace--settings-closed",
                        ].join(" ")}
                    >
                        {navigationOpen && (
                        <aside className="store-editor-navigation">
                            <NavigationGroup
                                title="Store"
                                items={globalItems}
                                selected={selectedTarget}
                                onSelect={selectTarget}
                            />

                            <NavigationGroup
                                title="Pages"
                                items={pageItems}
                                selected={selectedTarget}
                                onSelect={(target) => {
                                    const item =
                                        pageItems.find(
                                            (candidate) =>
                                                candidate.id ===
                                                target,
                                        );

                                    if (item?.page) {
                                        selectPage(
                                            item.page,
                                        );
                                    } else {
                                        selectTarget(target);
                                    }
                                }}
                            />

                            {(currentPage === "home" ||
                                currentPage === "about" ||
                                currentPage === "contact") && (
                                <SectionOutline
                                    page={currentPage}
                                    sections={
                                        site.pages[
                                            currentPage
                                        ].sections
                                    }
                                    selected={
                                        selectedTarget
                                    }
                                    onSelect={
                                        selectTarget
                                    }
                                    onMove={moveSection}
                                    onToggle={
                                        toggleSection
                                    }
                                />
                            )}
                        </aside>
                        )}

                        <div className="store-editor-preview">
                            <InteractiveStorefrontPreview
                                site={site}
                                merchantName={
                                    merchantName
                                }
                                merchantSlug={
                                    merchantSlug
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
                                    selectPage
                                }
                                onViewportChange={
                                    setViewport
                                }
                                mode="editor"
                                selectedTarget={
                                    selectedTarget
                                }
                                onSelectTarget={
                                    selectTarget
                                }
                            />
                        </div>

                        {settingsOpen && (
                        <aside className="store-editor-settings">
                            <SettingsPanel
                                site={site}
                                products={products}
                                selectedTarget={
                                    selectedTarget
                                }
                                updateSite={
                                    updateSite
                                }
                                uploadImage={
                                    uploadImage
                                }
                            />
                        </aside>
                        )}
                    </div>
                )}
            </main>

            {restartOpen && (
                <div
                    className="fixed inset-0 z-[240] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="customizer-restart-title"
                >
                    <div className="w-full max-w-lg rounded-t-3xl border border-slate-700 bg-slate-950 p-6 shadow-2xl sm:rounded-3xl">
                        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/10 text-amber-300">
                            <RotateCcw size={22} />
                        </div>

                        <h2
                            id="customizer-restart-title"
                            className="mt-5 text-xl font-bold text-white"
                        >
                            {t("Choose a new layout or theme?")}
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-slate-400">
                            {t("This returns you to the setup studio. The new preset will replace the current draft content when setup is completed. Products, customers and orders remain untouched.")}
                        </p>

                        {dirty && (
                            <p className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm leading-6 text-amber-200">
                                {t("You have unsaved customizer changes. They will not be kept.")}
                            </p>
                        )}

                        {published && (
                            <p className="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm leading-6 text-emerald-200">
                                {t("The currently published storefront stays online until you publish the new design.")}
                            </p>
                        )}

                        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                disabled={restarting}
                                onClick={() => setRestartOpen(false)}
                                className="min-h-11 rounded-xl border border-slate-700 px-5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                            >
                                {t("Stay in customizer")}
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
                                {t("Open setup studio")}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

function NavigationGroup({
    title,
    items,
    selected,
    onSelect,
}: {
    title: string;
    items: EditorNavItem[];
    selected: string;
    onSelect: (target: string) => void;
}) {
    return (
        <section className="store-editor-nav-group">
            <p>{title}</p>
            {items.map((item) => {
                const Icon = item.icon;
                const active =
                    selected === item.id ||
                    (item.page &&
                        selected.startsWith(
                            `section:${item.page}:`,
                        ));

                return (
                    <button
                        type="button"
                        key={item.id}
                        className={
                            active
                                ? "is-active"
                                : ""
                        }
                        onClick={() =>
                            onSelect(item.id)
                        }
                    >
                        <Icon size={16} />
                        {item.label}
                    </button>
                );
            })}
        </section>
    );
}

function SectionOutline({
    page,
    sections,
    selected,
    onSelect,
    onMove,
    onToggle,
}: {
    page: EditablePage;
    sections: StorefrontSection[];
    selected: string;
    onSelect: (target: string) => void;
    onMove: (
        page: EditablePage,
        id: string,
        direction: -1 | 1,
    ) => void;
    onToggle: (
        page: EditablePage,
        id: string,
    ) => void;
}) {
    return (
        <section className="store-editor-outline">
            <p>Page sections</p>

            {sections.map((section, index) => {
                const target = targetForSection(
                    page,
                    section.id,
                );

                return (
                    <div
                        key={section.id}
                        className={
                            selected === target
                                ? "is-active"
                                : ""
                        }
                    >
                        <button
                            type="button"
                            onClick={() =>
                                onSelect(target)
                            }
                        >
                            <LayoutPanelLeft
                                size={14}
                            />
                            <span>
                                {sectionLabel(section)}
                            </span>
                        </button>

                        <div>
                            <button
                                type="button"
                                disabled={index === 0}
                                aria-label="Move section up"
                                onClick={() =>
                                    onMove(
                                        page,
                                        section.id,
                                        -1,
                                    )
                                }
                            >
                                <ArrowUp size={13} />
                            </button>
                            <button
                                type="button"
                                disabled={
                                    index ===
                                    sections.length - 1
                                }
                                aria-label="Move section down"
                                onClick={() =>
                                    onMove(
                                        page,
                                        section.id,
                                        1,
                                    )
                                }
                            >
                                <ArrowDown size={13} />
                            </button>
                            <button
                                type="button"
                                aria-label={
                                    section.enabled
                                        ? "Hide section"
                                        : "Show section"
                                }
                                onClick={() =>
                                    onToggle(
                                        page,
                                        section.id,
                                    )
                                }
                            >
                                {section.enabled ? (
                                    <Eye size={13} />
                                ) : (
                                    <EyeOff size={13} />
                                )}
                            </button>
                        </div>
                    </div>
                );
            })}
        </section>
    );
}

function SettingsPanel({
    site,
    products,
    selectedTarget,
    updateSite,
    uploadImage,
}: {
    site: StorefrontSiteContent;
    products: StorefrontProduct[];
    selectedTarget: string;
    updateSite: (
        updater: (
            draft: StorefrontSiteContent,
        ) => void,
    ) => void;
    uploadImage: (file: File) => Promise<string>;
}) {
    const sectionTarget =
        parseSectionTarget(selectedTarget);

    if (sectionTarget) {
        const section =
            site.pages[sectionTarget.page]
                .sections.find(
                    (candidate) =>
                        candidate.id ===
                        sectionTarget.sectionId,
                );

        if (section) {
            return (
                <SectionSettings
                    section={section}
                    update={(key, value) =>
                        updateSite((draft) => {
                            const target =
                                draft.pages[
                                    sectionTarget.page
                                ].sections.find(
                                    (candidate) =>
                                        candidate.id ===
                                        section.id,
                                );

                            if (target) {
                                (
                                    target.settings as unknown as Record<
                                        string,
                                        unknown
                                    >
                                )[key] = value;
                            }
                        })
                    }
                    uploadImage={uploadImage}
                />
            );
        }
    }

    if (selectedTarget === "branding") {
        return (
            <Panel title="Branding" subtitle="The identity customers see throughout the store.">
                <TextField
                    label="Store name"
                    value={site.branding.storeName}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.branding.storeName =
                                value;
                            draft.header.logoText = value;
                        })
                    }
                />
                <ImageField
                    label="Logo"
                    value={site.branding.logoUrl}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.branding.logoUrl =
                                value;
                            draft.header.logoUrl = value;
                        })
                    }
                    uploadImage={uploadImage}
                />
            </Panel>
        );
    }

    if (selectedTarget === "announcement") {
        return (
            <Panel title="Announcement" subtitle="A short, optional message above the header.">
                <TextField
                    label="Message"
                    value={site.announcement.text}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.announcement.text = value;
                        })
                    }
                />
                <TextField
                    label="Link text"
                    value={site.announcement.linkText}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.announcement.linkText =
                                value;
                        })
                    }
                />
                <TextField
                    label="Link destination"
                    value={site.announcement.linkUrl}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.announcement.linkUrl =
                                value;
                        })
                    }
                />
                <ToggleField
                    label="Allow customers to dismiss"
                    value={site.announcement.dismissible}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.announcement.dismissible =
                                value;
                        })
                    }
                />
            </Panel>
        );
    }

    if (selectedTarget === "header") {
        return (
            <Panel title="Header" subtitle="Navigation and shopping tools shown across the site.">
                <SelectField
                    label="Navigation style"
                    value={site.header.navStyle}
                    options={[
                        ["minimal", "Minimal"],
                        ["pill", "Pill navigation"],
                    ]}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.header.navStyle =
                                value as "minimal" | "pill";
                        })
                    }
                />
                <ToggleField
                    label="Sticky header"
                    value={site.header.sticky}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.header.sticky = value;
                        })
                    }
                />
                <ToggleField
                    label="Show search"
                    value={site.header.showSearch}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.header.showSearch =
                                value;
                        })
                    }
                />
            </Panel>
        );
    }

    if (selectedTarget === "footer") {
        return (
            <Panel title="Footer" subtitle="The useful business details shown across the store.">
                <TextareaField
                    label="Store description"
                    value={site.footer.description}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.footer.description =
                                value;
                        })
                    }
                />
                <TextField
                    label="Contact email"
                    value={site.footer.contactEmail}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.footer.contactEmail =
                                value;
                        })
                    }
                />
                <TextField
                    label="Phone number"
                    value={site.footer.phoneNumber}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.footer.phoneNumber =
                                value;
                        })
                    }
                />
                <TextField
                    label="Address"
                    value={site.footer.address}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.footer.address = value;
                        })
                    }
                />
                <TextField
                    label="Copyright"
                    value={site.footer.copyrightText}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.footer.copyrightText =
                                value;
                        })
                    }
                />
            </Panel>
        );
    }

    if (selectedTarget === "catalog") {
        return (
            <Panel title="Products page" subtitle="Control how customers browse and filter the catalogue.">
                <div className="store-inventory-summary">
                    <div>
                        <strong>{products.length}</strong>
                        <span>Active products</span>
                    </div>
                    <div>
                        <strong>
                            {
                                products.filter(
                                    isProductAvailable,
                                ).length
                            }
                        </strong>
                        <span>Available</span>
                    </div>
                    <div>
                        <strong>
                            {
                                products.filter(
                                    (product) =>
                                        !isProductAvailable(
                                            product,
                                        ),
                                ).length
                            }
                        </strong>
                        <span>Out of stock</span>
                    </div>
                </div>
                {products.length === 0 && (
                    <p className="store-inventory-empty">
                        No active products were returned. The editor preview is using demo products; Draft and Archived products are never displayed.
                    </p>
                )}
                <TextField
                    label="Page heading"
                    value={site.catalog.heading}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.catalog.heading = value;
                        })
                    }
                />
                <TextareaField
                    label="Description"
                    value={site.catalog.description}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.catalog.description =
                                value;
                        })
                    }
                />
                <SelectField
                    label="Desktop columns"
                    value={String(site.catalog.columns)}
                    options={[
                        ["2", "2 columns"],
                        ["3", "3 columns"],
                        ["4", "4 columns"],
                    ]}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.catalog.columns =
                                Number(value) as 2 | 3 | 4;
                        })
                    }
                />
                <SelectField
                    label="Default sorting"
                    value={site.catalog.defaultSort}
                    options={[
                        ["newest", "Newest"],
                        ["price-asc", "Price: low to high"],
                        ["price-desc", "Price: high to low"],
                        ["name", "Name"],
                    ]}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.catalog.defaultSort =
                                value as typeof draft.catalog.defaultSort;
                        })
                    }
                />
                <ToggleField
                    label="Category filters"
                    value={site.catalog.showCategoryFilters}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.catalog.showCategoryFilters =
                                value;
                        })
                    }
                />
                <ToggleField
                    label="Price filter"
                    value={site.catalog.showPriceFilter}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.catalog.showPriceFilter =
                                value;
                        })
                    }
                />
                <ToggleField
                    label="Availability filter"
                    value={site.catalog.showAvailabilityFilter}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.catalog.showAvailabilityFilter =
                                value;
                        })
                    }
                />
                <ToggleField
                    label="Quick add"
                    value={site.catalog.showQuickAdd}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.catalog.showQuickAdd =
                                value;
                        })
                    }
                />
            </Panel>
        );
    }

    if (selectedTarget === "product-page") {
        return (
            <Panel title="Product details" subtitle="Choose the information and assistance shown around each product.">
                <SelectField
                    label="Gallery layout"
                    value={site.productPage.galleryLayout}
                    options={[
                        ["grid", "Gallery grid"],
                        ["stacked", "Stacked images"],
                    ]}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.productPage.galleryLayout =
                                value as "grid" | "stacked";
                        })
                    }
                />
                <ToggleField
                    label="Breadcrumbs"
                    value={site.productPage.showBreadcrumbs}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.productPage.showBreadcrumbs =
                                value;
                        })
                    }
                />
                <ToggleField
                    label="Stock status"
                    value={site.productPage.showStockStatus}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.productPage.showStockStatus =
                                value;
                        })
                    }
                />
                <ToggleField
                    label="Shopping benefits"
                    value={site.productPage.showBenefits}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.productPage.showBenefits =
                                value;
                        })
                    }
                />
                <ToggleField
                    label="Related products"
                    value={site.productPage.showRelatedProducts}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.productPage.showRelatedProducts =
                                value;
                        })
                    }
                />
            </Panel>
        );
    }

    if (
        selectedTarget === "contact-details" ||
        selectedTarget === "page:contact"
    ) {
        return (
            <Panel title="Contact information" subtitle="Details customers use to reach the business.">
                <TextField
                    label="Email"
                    value={site.contact.email}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.contact.email = value;
                        })
                    }
                />
                <TextField
                    label="Phone"
                    value={site.contact.phone}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.contact.phone = value;
                        })
                    }
                />
                <TextField
                    label="Address"
                    value={site.contact.address}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.contact.address = value;
                        })
                    }
                />
                <TextField
                    label="Opening hours"
                    value={site.contact.openingHours}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.contact.openingHours =
                                value;
                        })
                    }
                />
                <ToggleField
                    label="Contact form"
                    value={site.contact.showContactForm}
                    onChange={(value) =>
                        updateSite((draft) => {
                            draft.contact.showContactForm =
                                value;
                        })
                    }
                />
            </Panel>
        );
    }

    return (
        <Panel title="Select content" subtitle="Choose a page or click an area in the preview to edit it.">
            <div className="store-editor-empty-panel">
                <LayoutPanelLeft size={28} />
                <p>
                    Click any highlighted section in the
                    preview.
                </p>
            </div>
        </Panel>
    );
}

function SectionSettings({
    section,
    update,
    uploadImage,
}: {
    section: StorefrontSection;
    update: (
        key: string,
        value: unknown,
    ) => void;
    uploadImage: (file: File) => Promise<string>;
}) {
    const values =
        section.settings as unknown as Record<
            string,
            unknown
        >;

    const text = (
        key: string,
        fallback = "",
    ) =>
        typeof values[key] === "string"
            ? values[key] as string
            : fallback;

    const bool = (
        key: string,
        fallback = false,
    ) =>
        typeof values[key] === "boolean"
            ? values[key] as boolean
            : fallback;

    const field = (
        key: string,
        label: string,
    ) => (
        <TextField
            key={key}
            label={label}
            value={text(key)}
            onChange={(value) =>
                update(key, value)
            }
        />
    );

    const area = (
        key: string,
        label: string,
    ) => (
        <TextareaField
            key={key}
            label={label}
            value={text(key)}
            onChange={(value) =>
                update(key, value)
            }
        />
    );

    const image = (
        key: string,
        label: string,
    ) => (
        <ImageField
            key={key}
            label={label}
            value={text(key)}
            onChange={(value) =>
                update(key, value)
            }
            uploadImage={uploadImage}
        />
    );

    let content: ReactNode;

    switch (section.type) {
        case "Hero":
            content = (
                <>
                    {field("eyebrow", "Small heading")}
                    {field("title", "Main heading")}
                    {area("description", "Description")}
                    {image("imageUrl", "Hero image")}
                    {field("imageAlt", "Image description")}
                    {field("badgeText", "Image badge")}
                    {field("primaryButtonText", "Primary button")}
                    {field("primaryButtonLink", "Primary destination")}
                    {field("secondaryButtonText", "Secondary button")}
                    {field("secondaryButtonLink", "Secondary destination")}
                    <SelectField
                        label="Hero layout"
                        value={text("variant", "split")}
                        options={[
                            ["split", "Split"],
                            ["centered", "Centered"],
                            ["full-image", "Full image"],
                        ]}
                        onChange={(value) =>
                            update("variant", value)
                        }
                    />
                </>
            );
            break;

        case "ProductCollection":
            content = (
                <>
                    {field("eyebrow", "Small heading")}
                    {field("title", "Heading")}
                    {area("description", "Description")}
                    <SelectField
                        label="Product source"
                        value={text("source", "Newest")}
                        options={[
                            ["Newest", "Newest"],
                            ["Featured", "Featured"],
                            ["All", "All products"],
                        ]}
                        onChange={(value) =>
                            update("source", value)
                        }
                    />
                    <NumberField
                        label="Maximum products"
                        value={
                            typeof values.limit === "number"
                                ? values.limit
                                : 8
                        }
                        min={1}
                        max={24}
                        onChange={(value) =>
                            update("limit", value)
                        }
                    />
                    <SelectField
                        label="Desktop columns"
                        value={String(values.columns ?? 4)}
                        options={[
                            ["2", "2 columns"],
                            ["3", "3 columns"],
                            ["4", "4 columns"],
                        ]}
                        onChange={(value) =>
                            update("columns", Number(value))
                        }
                    />
                    <ToggleField
                        label="Category filters"
                        value={bool("showFilters", true)}
                        onChange={(value) =>
                            update("showFilters", value)
                        }
                    />
                    <ToggleField
                        label="Quick add"
                        value={bool("showQuickAdd", true)}
                        onChange={(value) =>
                            update("showQuickAdd", value)
                        }
                    />
                </>
            );
            break;

        case "EditorialBanner":
            content = (
                <>
                    {field("eyebrow", "Small heading")}
                    {field("title", "Heading")}
                    {area("description", "Description")}
                    {image("imageUrl", "Image")}
                    {field("imageAlt", "Image description")}
                    {field("buttonText", "Button text")}
                    {field("buttonLink", "Button destination")}
                    <SelectField
                        label="Image position"
                        value={text("imagePosition", "right")}
                        options={[
                            ["left", "Left"],
                            ["right", "Right"],
                        ]}
                        onChange={(value) =>
                            update("imagePosition", value)
                        }
                    />
                </>
            );
            break;

        case "BrandStory":
            content = (
                <>
                    {field("eyebrow", "Small heading")}
                    {field("title", "Heading")}
                    {area("description", "Story")}
                    {image("imageUrl", "Image")}
                    {field("imageAlt", "Image description")}
                    {field("statOneValue", "First statistic")}
                    {field("statOneLabel", "First statistic label")}
                    {field("statTwoValue", "Second statistic")}
                    {field("statTwoLabel", "Second statistic label")}
                </>
            );
            break;

        case "Newsletter":
            content = (
                <>
                    {field("eyebrow", "Small heading")}
                    {field("title", "Heading")}
                    {area("description", "Description")}
                    {field("placeholder", "Email placeholder")}
                    {field("buttonText", "Button text")}
                </>
            );
            break;

        case "Testimonials":
            content = (
                <>
                    {field("eyebrow", "Small heading")}
                    {field("title", "Heading")}
                    {area("quoteOne", "First review")}
                    {field("authorOne", "First customer")}
                    {area("quoteTwo", "Second review")}
                    {field("authorTwo", "Second customer")}
                    {area("quoteThree", "Third review")}
                    {field("authorThree", "Third customer")}
                </>
            );
            break;

        case "StoreBenefits":
            content = (
                <>
                    {field("title", "Heading")}
                    {field("secureCheckoutText", "Checkout benefit")}
                    {field("deliveryText", "Delivery benefit")}
                    {field("supportText", "Support benefit")}
                    {field("returnsText", "Returns benefit")}
                </>
            );
            break;

        case "CategoryShowcase":
            content = (
                <>
                    {field("title", "Heading")}
                    {area("description", "Description")}
                    {field("firstTitle", "First category")}
                    {image("firstImageUrl", "First image")}
                    {field("firstLink", "First destination")}
                    {field("secondTitle", "Second category")}
                    {image("secondImageUrl", "Second image")}
                    {field("secondLink", "Second destination")}
                    {field("thirdTitle", "Third category")}
                    {image("thirdImageUrl", "Third image")}
                    {field("thirdLink", "Third destination")}
                </>
            );
            break;
    }

    return (
        <Panel
            title={sectionLabel(section)}
            subtitle="Changes appear in the preview immediately."
        >
            {content}
        </Panel>
    );
}

function Panel({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle: string;
    children: ReactNode;
}) {
    return (
        <div className="store-settings-panel">
            <header>
                <h2>{title}</h2>
                <p>{subtitle}</p>
            </header>
            <div>{children}</div>
        </div>
    );
}

function TextField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <label className="store-field">
            <span>{label}</span>
            <input
                value={value}
                onChange={(event) =>
                    onChange(event.target.value)
                }
            />
        </label>
    );
}

function TextareaField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <label className="store-field">
            <span>{label}</span>
            <textarea
                rows={5}
                value={value}
                onChange={(event) =>
                    onChange(event.target.value)
                }
            />
        </label>
    );
}

function NumberField({
    label,
    value,
    min,
    max,
    onChange,
}: {
    label: string;
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
}) {
    return (
        <label className="store-field">
            <span>{label}</span>
            <input
                type="number"
                min={min}
                max={max}
                value={value}
                onChange={(event) =>
                    onChange(
                        Number(event.target.value),
                    )
                }
            />
        </label>
    );
}

function SelectField({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: string;
    options: Array<[string, string]>;
    onChange: (value: string) => void;
}) {
    return (
        <label className="store-field">
            <span>{label}</span>
            <select
                value={value}
                onChange={(event) =>
                    onChange(event.target.value)
                }
            >
                {options.map(
                    ([optionValue, optionLabel]) => (
                        <option
                            key={optionValue}
                            value={optionValue}
                        >
                            {optionLabel}
                        </option>
                    ),
                )}
            </select>
        </label>
    );
}

function ToggleField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: boolean;
    onChange: (value: boolean) => void;
}) {
    return (
        <label className="store-toggle-field">
            <span>{label}</span>
            <button
                type="button"
                role="switch"
                aria-checked={value}
                className={
                    value ? "is-active" : ""
                }
                onClick={() => onChange(!value)}
            >
                <span />
            </button>
        </label>
    );
}

function ImageField({
    label,
    value,
    onChange,
    uploadImage,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    uploadImage: (file: File) => Promise<string>;
}) {
    const [uploading, setUploading] =
        useState(false);
    const [error, setError] =
        useState<string | null>(null);

    async function chooseFile(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        const file = event.target.files?.[0];

        if (!file) {
            return;
        }

        setUploading(true);
        setError(null);

        try {
            onChange(await uploadImage(file));
        } catch (exception) {
            setError(
                errorMessage(
                    exception,
                    "Could not upload the image.",
                ),
            );
        } finally {
            setUploading(false);
            event.target.value = "";
        }
    }

    return (
        <div className="store-image-field">
            <span>{label}</span>

            <div>
                {value ? (
                    <img src={value} alt="" />
                ) : (
                    <FileImage size={24} />
                )}
            </div>

            <label>
                {uploading ? (
                    <LoaderCircle
                        size={15}
                        className="animate-spin"
                    />
                ) : (
                    <Upload size={15} />
                )}
                {uploading
                    ? "Uploading..."
                    : "Upload image"}
                <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploading}
                    onChange={(event) =>
                        void chooseFile(event)
                    }
                />
            </label>

            <TextField
                label="Or image URL"
                value={value}
                onChange={onChange}
            />

            {error && (
                <p className="store-image-field__error">
                    {error}
                </p>
            )}
        </div>
    );
}

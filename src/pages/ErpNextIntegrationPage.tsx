import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    useAuth,
} from "@clerk/react";

import {
    BadgeCheck,
    Boxes,
    CheckCircle2,
    CircleAlert,
    Clock3,
    ExternalLink,
    Link2,
    LoaderCircle,
    LockKeyhole,
    PackageSearch,
    RefreshCw,
    Server,
    ShieldCheck,
    Unplug,
} from "lucide-react";

import {
    useSearchParams,
} from "react-router";

import DisconnectErpNextModal from "../Components/integrations/DisconnectErpNextModal";
import { useIntegrationStatuses } from "../Components/integrations/IntegrationsWorkspaceLayout";
import {
    useMerchant,
} from "../Context/MerchantContext";
import {
    useI18n,
} from "../i18n/I18nProvider";
import {
    ApiError,
} from "../services/apiClient";
import {
    disconnectErpNext,
    getErpNextConfigurationOptions,
    getErpNextConnection,
    importErpNextProducts,
    previewErpNextProducts,
    rememberOAuthMerchant,
    startErpNextOAuth,
    updateErpNextConfiguration,
    type ErpNextConnection,
    type ErpNextProductPreviewItem,
    type ErpNextReceivingAccountOption,
    type ErpNextWarehouseOption,
} from "../services/erpNextApi";

function normalizeSiteUrl(value: string): string {
    let parsed: URL;

    try {
        parsed = new URL(value.trim());
    } catch {
        throw new Error(
            "Enter a valid ERPNext website address.",
        );
    }

    if (
        parsed.protocol !== "https:" ||
        parsed.username ||
        parsed.password ||
        parsed.search ||
        parsed.hash ||
        (parsed.pathname !== "/" &&
            parsed.pathname !== "")
    ) {
        throw new Error(
            "Use the main HTTPS address without a path, query or login details.",
        );
    }

    return parsed.origin;
}

function safeImageUrl(
    baseUrl: string,
    imageUrl: string | null,
): string | null {
    if (!imageUrl) {
        return null;
    }

    try {
        const base = new URL(baseUrl);
        const image = new URL(imageUrl, base);
        return image.protocol === "https:" &&
            image.origin === base.origin
            ? image.toString()
            : null;
    } catch {
        return null;
    }
}

function validateAuthorizationUrl(
    value: string,
    siteOrigin: string,
): string {
    try {
        const authorizationUrl = new URL(value);

        if (
            authorizationUrl.protocol !== "https:" ||
            authorizationUrl.origin !== siteOrigin ||
            authorizationUrl.username ||
            authorizationUrl.password
        ) {
            throw new Error();
        }

        return authorizationUrl.toString();
    } catch {
        throw new Error(
            "ERPNext returned an unsafe authorization address.",
        );
    }
}

function productKey(
    product: ErpNextProductPreviewItem,
): string {
    return product.itemCode;
}

export default function ErpNextIntegrationPage() {
    const { getToken } = useAuth();
    const { activeMerchant } = useMerchant();
    const { locale, t } = useI18n();
    const { refreshStatuses } = useIntegrationStatuses();
    const [searchParams, setSearchParams] =
        useSearchParams();

    const [connection, setConnection] =
        useState<ErpNextConnection | null>(null);
    const [siteUrl, setSiteUrl] =
        useState("https://");
    const [products, setProducts] = useState<
        ErpNextProductPreviewItem[]
    >([]);
    const [nextOffset, setNextOffset] =
        useState<number | null>(null);
    const [loading, setLoading] =
        useState(true);
    const [connecting, setConnecting] =
        useState(false);
    const [syncing, setSyncing] =
        useState(false);
    const [importing, setImporting] =
        useState(false);
    const [selectedItemCodes, setSelectedItemCodes] =
        useState<Set<string>>(new Set());
    const [companies, setCompanies] =
        useState<string[]>([]);
    const [warehouses, setWarehouses] =
        useState<ErpNextWarehouseOption[]>([]);
    const [modesOfPayment, setModesOfPayment] = useState<string[]>([]);
    const [receivingAccounts, setReceivingAccounts] = useState<ErpNextReceivingAccountOption[]>([]);
    const [selectedCompany, setSelectedCompany] =
        useState("");
    const [selectedWarehouse, setSelectedWarehouse] =
        useState("");
    const [selectedPaymentMode, setSelectedPaymentMode] = useState("");
    const [selectedReceivingAccount, setSelectedReceivingAccount] = useState("");
    const [configurationLoading, setConfigurationLoading] =
        useState(false);
    const [configurationSaving, setConfigurationSaving] =
        useState(false);
    const [disconnecting, setDisconnecting] =
        useState(false);
    const [disconnectModalOpen, setDisconnectModalOpen] =
        useState(false);
    const [error, setError] =
        useState<string | null>(null);
    const [notice, setNotice] =
        useState<string | null>(null);
    const [previewFetchedAt, setPreviewFetchedAt] =
        useState<string | null>(null);
    const loadedMerchantRef = useRef<number | null>(null);
    const loadedConfigurationRef = useRef<number | null>(null);

    const merchantId = activeMerchant?.id;
    const companyWarehouses = useMemo(
        () => warehouses.filter((warehouse) => warehouse.company === selectedCompany),
        [selectedCompany, warehouses],
    );
    const companyReceivingAccounts = useMemo(
        () => receivingAccounts.filter((account) => account.company === selectedCompany),
        [receivingAccounts, selectedCompany],
    );

    const formatDate = useCallback(
        (value: string | null): string => {
            if (!value) {
                return t("Not yet");
            }

            return new Intl.DateTimeFormat(
                locale === "ar"
                    ? "ar-LY-u-nu-latn"
                    : "en-US",
                {
                    dateStyle: "medium",
                    timeStyle: "short",
                },
            ).format(new Date(value));
        },
        [locale, t],
    );

    const formatRate = useCallback(
        (value: number | null): string => {
            if (value == null) {
                return t("Not provided");
            }

            const amount = value.toFixed(2);
            return activeMerchant?.currencyCode ===
                "LYD"
                ? `${amount} ${locale === "ar" ? "د.ل" : "LYD"}`
                : `${amount} ${activeMerchant?.currencyCode ?? ""}`.trim();
        },
        [activeMerchant?.currencyCode, locale, t],
    );

    const loadConnection = useCallback(
        async () => {
            if (!merchantId) {
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const current =
                    await getErpNextConnection(
                        getToken,
                        merchantId,
                    );
                setConnection(current);
                setSiteUrl(current.baseUrl);
                setSelectedCompany(current.selectedCompany ?? "");
                setSelectedWarehouse(current.selectedWarehouse ?? "");
                setSelectedPaymentMode(current.selectedPaymentMode ?? "");
                setSelectedReceivingAccount(current.selectedReceivingAccount ?? "");
            } catch (exception) {
                if (
                    exception instanceof ApiError &&
                    exception.status === 404
                ) {
                    setConnection(null);
                } else {
                    setError(
                        exception instanceof Error
                            ? exception.message
                            : "Could not load the ERPNext connection.",
                    );
                }
            } finally {
                setLoading(false);
            }
        },
        [getToken, merchantId],
    );

    useEffect(() => {
        if (
            !merchantId ||
            loadedMerchantRef.current === merchantId
        ) {
            return;
        }

        loadedMerchantRef.current = merchantId;
        void loadConnection();
    }, [loadConnection, merchantId]);

    useEffect(() => {
        if (!merchantId || !connection || loadedConfigurationRef.current === connection.id) {
            return;
        }
        loadedConfigurationRef.current = connection.id;
        setConfigurationLoading(true);
        void getErpNextConfigurationOptions(getToken, merchantId)
            .then((options) => {
                setCompanies(options.companies);
                setWarehouses(options.warehouses);
                setModesOfPayment(options.modesOfPayment);
                setReceivingAccounts(options.receivingAccounts);
            })
            .catch((exception: unknown) => {
                setError(
                    exception instanceof Error
                        ? exception.message
                        : "Could not load ERPNext companies and warehouses.",
                );
            })
            .finally(() => setConfigurationLoading(false));
    }, [connection, getToken, merchantId]);

    useEffect(() => {
        if (
            searchParams.get("connected") !==
            "erpnext"
        ) {
            return;
        }

        setNotice(
            "ERPNext was connected successfully.",
        );
        setSearchParams({}, { replace: true });
    }, [searchParams, setSearchParams]);

    const connectionStatus = useMemo(() => {
        if (!connection) {
            return {
                label: t("Not connected"),
                classes:
                    "border-slate-700 bg-slate-800/70 text-slate-300",
            };
        }

        if (
            connection.status ===
            "ReauthenticationRequired"
        ) {
            return {
                label: t("Reconnect required"),
                classes:
                    "border-amber-500/20 bg-amber-500/10 text-amber-300",
            };
        }

        if (connection.status === "Error") {
            return {
                label: t("Connection issue"),
                classes:
                    "border-rose-500/20 bg-rose-500/10 text-rose-300",
            };
        }

        return {
            label: t("Connected"),
            classes:
                "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
        };
    }, [connection, t]);

    async function handleConnect(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();
        if (!merchantId) {
            return;
        }

        setError(null);
        setNotice(null);

        let normalizedUrl: string;
        try {
            normalizedUrl = normalizeSiteUrl(siteUrl);
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Enter a valid ERPNext website address.",
            );
            return;
        }

        try {
            setConnecting(true);
            const response = await startErpNextOAuth(
                getToken,
                merchantId,
                normalizedUrl,
            );
            const authorizationUrl =
                validateAuthorizationUrl(
                    response.authorizationUrl,
                    normalizedUrl,
                );
            rememberOAuthMerchant(merchantId);
            window.location.assign(authorizationUrl);
        } catch (exception) {
            setConnecting(false);
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not start ERPNext login.",
            );
        }
    }

    async function loadProductPreview(
        offset = 0,
    ) {
        if (!merchantId || !connection) {
            return;
        }

        setSyncing(true);
        setError(null);
        setNotice(null);

        try {
            const preview =
                await previewErpNextProducts(
                    getToken,
                    merchantId,
                    offset,
                    50,
                );

            setProducts((current) => {
                const combined =
                    offset === 0
                        ? preview.products
                        : [
                              ...current,
                              ...preview.products,
                          ];
                return Array.from(
                    new Map(
                        combined.map((product) => [
                            productKey(product),
                            product,
                        ]),
                    ).values(),
                );
            });
            setSelectedItemCodes((current) => {
                const next = offset === 0
                    ? new Set<string>()
                    : new Set(current);
                preview.products.forEach((product) =>
                    next.add(product.itemCode),
                );
                return next;
            });
            setNextOffset(preview.nextOffset);
            setPreviewFetchedAt(preview.fetchedAt);
            setConnection((current) =>
                current
                    ? {
                          ...current,
                          lastSyncAt:
                              preview.fetchedAt,
                      }
                    : current,
            );
            setNotice(
                preview.products.length === 0
                    ? t("No sellable ERPNext products were found.")
                    : t("ERPNext products are ready for review."),
            );
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not load products from ERPNext.",
            );
        } finally {
            setSyncing(false);
        }
    }

    async function handleImportProducts() {
        if (!merchantId || selectedItemCodes.size === 0) {
            return;
        }

        setImporting(true);
        setError(null);
        setNotice(null);
        try {
            const result = await importErpNextProducts(
                getToken,
                merchantId,
                Array.from(selectedItemCodes),
            );
            const createdCount = Number.isFinite(result.createdCount)
                ? result.createdCount
                : 0;
            const updatedCount = Number.isFinite(result.updatedCount)
                ? result.updatedCount
                : 0;
            const conflictCount = Number.isFinite(result.conflictCount)
                ? result.conflictCount
                : 0;
            setNotice(
                t(`${createdCount} created, ${updatedCount} updated, ${conflictCount} conflicts.`),
            );
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not import products from ERPNext.",
            );
        } finally {
            setImporting(false);
        }
    }

    async function handleSaveConfiguration() {
        if (!merchantId || !selectedCompany || !selectedWarehouse || !selectedPaymentMode || !selectedReceivingAccount) {
            return;
        }
        setConfigurationSaving(true);
        setError(null);
        setNotice(null);
        try {
            const updated = await updateErpNextConfiguration(
                getToken,
                merchantId,
                selectedCompany,
                selectedWarehouse,
                selectedPaymentMode,
                selectedReceivingAccount,
            );
            setConnection(updated);
            setProducts([]);
            setSelectedItemCodes(new Set());
            setNextOffset(null);
            setNotice(
                locale === "ar"
                    ? "تم حفظ الشركة والمخزن. ستتم إعادة محاولة الطلبات المتوقفة تلقائيًا."
                    : "Inventory and payment settings saved. Failed configuration jobs will retry automatically.",
            );
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not save ERPNext configuration.",
            );
        } finally {
            setConfigurationSaving(false);
        }
    }

    async function handleDisconnect() {
        if (!merchantId) {
            return;
        }

        setDisconnecting(true);
        setError(null);

        try {
            await disconnectErpNext(
                getToken,
                merchantId,
            );
            setConnection(null);
            refreshStatuses();
            setProducts([]);
            setSelectedItemCodes(new Set());
            setNextOffset(null);
            setPreviewFetchedAt(null);
            setSiteUrl("https://");
            setCompanies([]);
            setWarehouses([]);
            setSelectedCompany("");
            setSelectedWarehouse("");
            loadedConfigurationRef.current = null;
            setDisconnectModalOpen(false);
            setNotice(
                "ERPNext was disconnected successfully.",
            );
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not disconnect ERPNext.",
            );
        } finally {
            setDisconnecting(false);
        }
    }

    if (!activeMerchant) {
        return null;
    }

    return (
        <>
            <div className="space-y-6">
                <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-black/10 sm:p-8">
                        <div className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />

                        <div className="relative flex flex-col justify-between gap-6 xl:flex-row xl:items-center">
                            <div className="flex min-w-0 items-start gap-4">
                                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-violet-500/20 bg-violet-500/10 text-violet-300 shadow-lg shadow-violet-950/20">
                                    <Boxes size={27} />
                                </div>

                                <div>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h1 className="text-2xl font-bold tracking-tight text-white">
                                            ERPNext
                                        </h1>
                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${connectionStatus.classes}`}
                                        >
                                            {connection ? (
                                                <CheckCircle2
                                                    size={13}
                                                />
                                            ) : (
                                                <Clock3
                                                    size={13}
                                                />
                                            )}
                                            {
                                                connectionStatus.label
                                            }
                                        </span>
                                    </div>

                                    <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">
                                        Keep products, inventory and orders connected while continuing to manage your storefront from the platform.
                                    </p>
                                </div>
                            </div>

                            {connection && (
                                <div className="flex flex-wrap gap-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void loadProductPreview(
                                                0,
                                            )
                                        }
                                        disabled={syncing || !connection.selectedWarehouse}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-600/15 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {syncing ? (
                                            <LoaderCircle
                                                size={17}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <RefreshCw
                                                size={17}
                                            />
                                        )}
                                        {syncing
                                            ? "Checking products..."
                                            : "Check ERPNext products"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setDisconnectModalOpen(
                                                true,
                                            )
                                        }
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-sm font-semibold text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                                    >
                                        <Unplug size={17} />
                                        Disconnect
                                    </button>
                                </div>
                            )}
                        </div>
                    </section>

                    {(error || notice) && (
                        <div
                            role={
                                error
                                    ? "alert"
                                    : "status"
                            }
                            className={[
                                "flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm",
                                error
                                    ? "border-rose-500/20 bg-rose-500/10 text-rose-200"
                                    : "border-emerald-500/20 bg-emerald-500/10 text-emerald-200",
                            ].join(" ")}
                        >
                            {error ? (
                                <CircleAlert
                                    size={18}
                                    className="mt-0.5 shrink-0"
                                />
                            ) : (
                                <BadgeCheck
                                    size={18}
                                    className="mt-0.5 shrink-0"
                                />
                            )}
                            <span>{error ?? notice}</span>
                        </div>
                    )}

                    {loading ? (
                        <section className="grid min-h-64 place-items-center rounded-3xl border border-slate-800 bg-slate-900/60">
                            <div className="text-center text-slate-400">
                                <LoaderCircle
                                    className="mx-auto animate-spin text-violet-400"
                                />
                                <p className="mt-3 text-sm">
                                    Loading ERPNext connection...
                                </p>
                            </div>
                        </section>
                    ) : !connection ? (
                        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.12fr)_minmax(340px,0.88fr)]">
                            <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8">
                                <div className="flex items-center gap-3">
                                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-300">
                                        <Link2 size={21} />
                                    </div>
                                    <div>
                                        <h2 className="font-semibold text-white">
                                            Connect your ERPNext account
                                        </h2>
                                        <p className="mt-1 text-xs text-slate-500">
                                            You will sign in securely on your own ERPNext website.
                                        </p>
                                    </div>
                                </div>

                                <form
                                    className="mt-7"
                                    onSubmit={handleConnect}
                                >
                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            ERPNext website address
                                        </span>
                                        <div
                                            dir="ltr"
                                            className="relative mt-2"
                                        >
                                            <Server
                                                size={18}
                                                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                                            />
                                            <input
                                                type="url"
                                                inputMode="url"
                                                autoComplete="url"
                                                dir="ltr"
                                                value={siteUrl}
                                                onChange={(event) =>
                                                    setSiteUrl(
                                                        event
                                                            .target
                                                            .value,
                                                    )
                                                }
                                                placeholder="https://erp.example.com"
                                                className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 pl-11 pr-4 text-left text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                                            />
                                        </div>
                                    </label>

                                    <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-500">
                                        <LockKeyhole
                                            size={14}
                                            className="mt-0.5 shrink-0 text-emerald-400"
                                        />
                                        We never receive or store your ERPNext password.
                                    </p>

                                    <button
                                        type="submit"
                                        disabled={connecting}
                                        className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                    >
                                        {connecting ? (
                                            <LoaderCircle
                                                size={18}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <ExternalLink
                                                size={18}
                                            />
                                        )}
                                        {connecting
                                            ? "Opening ERPNext..."
                                            : "Continue to ERPNext"}
                                    </button>
                                </form>
                            </section>

                            <aside className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900/90 to-slate-950 p-6 sm:p-8">
                                <div className="flex items-center gap-3 text-emerald-300">
                                    <ShieldCheck size={22} />
                                    <h2 className="font-semibold text-white">
                                        Secure by design
                                    </h2>
                                </div>

                                <div className="mt-6 space-y-5">
                                    {[
                                        [
                                            "1",
                                            "Enter your ERPNext website",
                                            "Only the public HTTPS address is required.",
                                        ],
                                        [
                                            "2",
                                            "Log in on ERPNext",
                                            "Your credentials stay with ERPNext.",
                                        ],
                                        [
                                            "3",
                                            "Review before syncing",
                                            "Nothing is imported until you approve it.",
                                        ],
                                    ].map(
                                        ([number, title, text]) => (
                                            <div
                                                key={number}
                                                className="flex gap-3"
                                            >
                                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-violet-300">
                                                    {number}
                                                </span>
                                                <div>
                                                    <p className="text-sm font-medium text-white">
                                                        {title}
                                                    </p>
                                                    <p className="mt-1 text-xs leading-5 text-slate-500">
                                                        {text}
                                                    </p>
                                                </div>
                                            </div>
                                        ),
                                    )}
                                </div>
                            </aside>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <section className="grid gap-px overflow-hidden rounded-3xl border border-slate-800 bg-slate-800 sm:grid-cols-2 xl:grid-cols-4">
                                {[
                                    {
                                        label: "ERPNext website",
                                        value: connection.baseUrl,
                                        icon: Server,
                                    },
                                    {
                                        label: "Connected account",
                                        value:
                                            connection.connectedUserName ??
                                            connection.connectedUserEmail ??
                                            "ERPNext user",
                                        icon: BadgeCheck,
                                    },
                                    {
                                        label: "Last verified",
                                        value: formatDate(
                                            connection.lastVerifiedAt,
                                        ),
                                        icon: ShieldCheck,
                                    },
                                    {
                                        label: "Last product check",
                                        value: formatDate(
                                            connection.lastSyncAt,
                                        ),
                                        icon: RefreshCw,
                                    },
                                ].map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <div
                                            key={item.label}
                                            className="min-w-0 bg-slate-900/80 p-5"
                                        >
                                            <div className="flex items-center gap-2 text-slate-500">
                                                <Icon size={16} />
                                                <span className="text-xs font-medium">
                                                    {t(item.label)}
                                                </span>
                                            </div>
                                            <p
                                                className="mt-3 truncate text-sm font-semibold text-white"
                                                title={item.value}
                                            >
                                                {item.value}
                                            </p>
                                        </div>
                                    );
                                })}
                            </section>

                            <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
                                <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
                                    <div className="max-w-xl">
                                        <h2 className="font-semibold text-white">
                                            {t("ERPNext operation settings")}
                                        </h2>
                                        <p className="mt-1 text-sm leading-6 text-slate-500">
                                            {t("Choose where inventory is fulfilled and where paid orders are received in ERPNext.")}
                                        </p>
                                    </div>
                                    <div className="grid flex-1 gap-3 sm:grid-cols-2 xl:max-w-6xl xl:grid-cols-[1fr_1fr_1fr_1.25fr_auto]">
                                        <label className="space-y-1.5">
                                            <span className="text-xs font-medium text-slate-400">{t("Company")}</span>
                                            <select
                                                value={selectedCompany}
                                                disabled={configurationLoading}
                                                onChange={(event) => {
                                                    setSelectedCompany(event.target.value);
                                                    setSelectedWarehouse("");
                                                    setSelectedReceivingAccount("");
                                                }}
                                                className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-violet-500"
                                            >
                                                <option value="">{t("Select company")}</option>
                                                {companies.map((company) => (
                                                    <option key={company} value={company}>{company}</option>
                                                ))}
                                            </select>
                                        </label>
                                        <label className="space-y-1.5">
                                            <span className="text-xs font-medium text-slate-400">{t("Warehouse")}</span>
                                            <select
                                                value={selectedWarehouse}
                                                disabled={configurationLoading || !selectedCompany}
                                                onChange={(event) => setSelectedWarehouse(event.target.value)}
                                                className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-violet-500"
                                            >
                                                <option value="">{t("Select warehouse")}</option>
                                                {companyWarehouses.map((warehouse) => (
                                                    <option key={warehouse.name} value={warehouse.name}>{warehouse.name}</option>
                                                ))}
                                            </select>
                                        </label>
                                        <label className="space-y-1.5">
                                            <span className="text-xs font-medium text-slate-400">{t("Payment mode")}</span>
                                            <select
                                                value={selectedPaymentMode}
                                                disabled={configurationLoading}
                                                onChange={(event) => setSelectedPaymentMode(event.target.value)}
                                                className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-violet-500"
                                            >
                                                <option value="">{t("Select payment mode")}</option>
                                                {modesOfPayment.map((mode) => (
                                                    <option key={mode} value={mode}>{mode}</option>
                                                ))}
                                            </select>
                                        </label>
                                        <label className="space-y-1.5">
                                            <span className="text-xs font-medium text-slate-400">{t("Receiving account")}</span>
                                            <select
                                                value={selectedReceivingAccount}
                                                disabled={configurationLoading || !selectedCompany}
                                                onChange={(event) => setSelectedReceivingAccount(event.target.value)}
                                                className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-violet-500"
                                            >
                                                <option value="">{t("Select receiving account")}</option>
                                                {companyReceivingAccounts.map((account) => (
                                                    <option key={account.name} value={account.name}>
                                                        {account.name} · {account.accountCurrency} · {t(account.accountType)}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                        <button
                                            type="button"
                                            disabled={
                                                configurationSaving ||
                                                !selectedCompany ||
                                                !selectedWarehouse ||
                                                !selectedPaymentMode ||
                                                !selectedReceivingAccount ||
                                                (selectedCompany === connection.selectedCompany &&
                                                    selectedWarehouse === connection.selectedWarehouse &&
                                                    selectedPaymentMode === connection.selectedPaymentMode &&
                                                    selectedReceivingAccount === connection.selectedReceivingAccount)
                                            }
                                            onClick={() => void handleSaveConfiguration()}
                                            className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {configurationSaving && <LoaderCircle size={16} className="animate-spin" />}
                                            {t("Save settings")}
                                        </button>
                                    </div>
                                </div>
                                {(!connection.selectedWarehouse || !connection.selectedPaymentMode || !connection.selectedReceivingAccount) && (
                                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                                        <CircleAlert size={17} className="mt-0.5 shrink-0" />
                                        {t("Complete inventory and payment settings before synchronizing orders and payments.")}
                                    </div>
                                )}
                            </section>

                            <section className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70">
                                <header className="flex flex-col justify-between gap-4 border-b border-slate-800 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
                                    <div className="flex items-start gap-3">
                                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/10 text-violet-300">
                                            <PackageSearch
                                                size={20}
                                            />
                                        </div>
                                        <div>
                                            <h2 className="font-semibold text-white">
                                                {t("ERPNext products")}
                                            </h2>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {t("Review sellable items before the first import.")}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3">
                                        {previewFetchedAt && (
                                            <span className="text-xs text-slate-500">
                                                {t(`Checked ${formatDate(previewFetchedAt)}`)}
                                            </span>
                                        )}
                                        {products.length > 0 && (
                                            <button
                                                type="button"
                                                disabled={importing || selectedItemCodes.size === 0}
                                                onClick={() => void handleImportProducts()}
                                                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {importing ? (
                                                    <LoaderCircle size={15} className="animate-spin" />
                                                ) : (
                                                    <Boxes size={15} />
                                                )}
                                                {t("Import selected")} ({selectedItemCodes.size})
                                            </button>
                                        )}
                                    </div>
                                </header>

                                {products.length === 0 ? (
                                    <div className="grid min-h-64 place-items-center px-6 py-10 text-center">
                                        <div>
                                            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-800 text-slate-400">
                                                <PackageSearch
                                                    size={25}
                                                />
                                            </div>
                                            <h3 className="mt-4 font-semibold text-white">
                                                {t("Check what is available to sync")}
                                            </h3>
                                            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                                                {t("We will retrieve up to 50 sellable items at a time. No platform products will be changed.")}
                                            </p>
                                            <button
                                                type="button"
                                                disabled={syncing || !connection.selectedWarehouse}
                                                onClick={() =>
                                                    void loadProductPreview(
                                                        0,
                                                    )
                                                }
                                                className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-5 text-sm font-semibold text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-50"
                                            >
                                                {syncing ? (
                                                    <LoaderCircle
                                                        size={17}
                                                        className="animate-spin"
                                                    />
                                                ) : (
                                                    <RefreshCw
                                                        size={17}
                                                    />
                                                )}
                                                {t("Load product preview")}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="overflow-x-auto">
                                            <table
                                                dir={locale === "ar" ? "rtl" : "ltr"}
                                                className="w-full min-w-[1160px] table-fixed border-collapse text-start"
                                            >
                                                <colgroup>
                                                    <col className="w-[4%]" />
                                                    <col className="w-[24%]" />
                                                    <col className="w-[14%]" />
                                                    <col className="w-[14%]" />
                                                    <col className="w-[8%]" />
                                                    <col className="w-[10%]" />
                                                    <col className="w-[13%]" />
                                                    <col className="w-[13%]" />
                                                </colgroup>
                                                <thead className="bg-slate-950/60 text-xs font-semibold text-slate-500">
                                                    <tr>
                                                        <th className="px-3 py-4 text-center">
                                                            <input
                                                                type="checkbox"
                                                                aria-label={t("Select all ERPNext products")}
                                                                checked={products.length > 0 && selectedItemCodes.size === products.length}
                                                                onChange={(event) =>
                                                                    setSelectedItemCodes(
                                                                        event.target.checked
                                                                            ? new Set(products.map(productKey))
                                                                            : new Set(),
                                                                    )
                                                                }
                                                                className="h-4 w-4 accent-violet-500"
                                                            />
                                                        </th>
                                                        <th className="px-4 py-4 text-start">
                                                            {t("Product")}
                                                        </th>
                                                        <th className="px-4 py-4 text-center">
                                                            {t("Item code")}
                                                        </th>
                                                        <th className="px-4 py-4 text-center">
                                                            {t("Group")}
                                                        </th>
                                                        <th className="px-4 py-4 text-center">
                                                            {t("UOM")}
                                                        </th>
                                                        <th className="px-4 py-4 text-center">
                                                            {t("Available")}
                                                        </th>
                                                        <th className="px-4 py-4 text-center">
                                                            {t("Selling rate")}
                                                        </th>
                                                        <th className="px-4 py-4 text-center">
                                                            {t("Unit cost")}
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-800">
                                                    {products.map(
                                                        (product) => {
                                                            const image = safeImageUrl(
                                                                connection.baseUrl,
                                                                product.imageUrl,
                                                            );
                                                            return (
                                                                <tr
                                                                    key={product.itemCode}
                                                                    className="transition hover:bg-slate-800/35"
                                                                >
                                                                    <td className="px-3 py-4 text-center">
                                                                        <input
                                                                            type="checkbox"
                                                                            aria-label={`Select ${product.itemName}`}
                                                                            checked={selectedItemCodes.has(product.itemCode)}
                                                                            onChange={(event) =>
                                                                                setSelectedItemCodes((current) => {
                                                                                    const next = new Set(current);
                                                                                    if (event.target.checked) next.add(product.itemCode);
                                                                                    else next.delete(product.itemCode);
                                                                                    return next;
                                                                                })
                                                                            }
                                                                            className="h-4 w-4 accent-violet-500"
                                                                        />
                                                                    </td>
                                                                    <td className="px-4 py-4">
                                                                        <div className="flex min-w-0 items-center gap-3">
                                                                            <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-700 bg-slate-800 text-slate-500">
                                                                                {image ? (
                                                                                    <img
                                                                                        src={image}
                                                                                        alt=""
                                                                                        loading="lazy"
                                                                                        className="h-full w-full object-cover"
                                                                                    />
                                                                                ) : (
                                                                                    <Boxes
                                                                                        size={18}
                                                                                    />
                                                                                )}
                                                                            </div>
                                                                            <div className="min-w-0">
                                                                                <p className="truncate text-sm font-medium text-white">
                                                                                    {
                                                                                        product.itemName
                                                                                    }
                                                                                </p>
                                                                                <p className="mt-1 truncate text-xs text-slate-600">
                                                                                    {product.modifiedAt
                                                                                        ? formatDate(
                                                                                              product.modifiedAt,
                                                                                          )
                                                                                        : t(
                                                                                              "Unknown update time",
                                                                                          )}
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                    <td dir="ltr" className="truncate px-4 py-4 text-center font-mono text-xs text-slate-300">
                                                                        {
                                                                            product.itemCode
                                                                        }
                                                                    </td>
                                                                    <td className="truncate px-4 py-4 text-center text-sm text-slate-400">
                                                                        {product.itemGroup ??
                                                                            t(
                                                                                "Not provided",
                                                                            )}
                                                                    </td>
                                                                    <td
                                                                        dir="ltr"
                                                                        className="truncate px-4 py-4 text-center text-xs font-medium text-slate-400"
                                                                    >
                                                                        {product.stockUom ??
                                                                            "—"}
                                                                    </td>
                                                                    <td dir="ltr" className="px-4 py-4 text-center text-sm font-semibold tabular-nums text-slate-200">
                                                                        {product.availableQuantity}
                                                                    </td>
                                                                    <td dir="ltr" className="px-4 py-4 text-center text-sm font-semibold tabular-nums text-white">
                                                                        {formatRate(
                                                                            product.standardRate,
                                                                        )}
                                                                    </td>
                                                                    <td dir="ltr" className="px-5 py-4 text-center text-sm font-semibold tabular-nums text-slate-200">
                                                                        {formatRate(product.unitCost)}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        },
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>

                                        <footer className="flex flex-col justify-between gap-3 border-t border-slate-800 px-6 py-4 sm:flex-row sm:items-center">
                                            <p className="text-xs text-slate-500">
                                                {t(`${products.length} products loaded for review`)}
                                            </p>
                                            {nextOffset != null && (
                                                <button
                                                    type="button"
                                                    disabled={syncing}
                                                    onClick={() =>
                                                        void loadProductPreview(
                                                            nextOffset,
                                                        )
                                                    }
                                                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                                                >
                                                    {syncing && (
                                                        <LoaderCircle
                                                            size={15}
                                                            className="animate-spin"
                                                        />
                                                    )}
                                                    {t("Load more products")}
                                                </button>
                                            )}
                                        </footer>
                                    </>
                                )}
                            </section>
                        </div>
                    )}
            </div>

            <DisconnectErpNextModal
                open={disconnectModalOpen}
                disconnecting={disconnecting}
                onCancel={() =>
                    setDisconnectModalOpen(false)
                }
                onConfirm={() =>
                    void handleDisconnect()
                }
            />
        </>
    );
}

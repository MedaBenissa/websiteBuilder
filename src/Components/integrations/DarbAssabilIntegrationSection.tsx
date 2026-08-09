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
    Building2,
    CheckCircle2,
    CircleAlert,
    Clock3,
    ExternalLink,
    Eye,
    EyeOff,
    KeyRound,
    LoaderCircle,
    MapPin,
    RefreshCw,
    Save,
    ShieldCheck,
    Truck,
    Unplug,
} from "lucide-react";

import {
    useMerchant,
} from "../../Context/MerchantContext";
import {
    useI18n,
} from "../../i18n/I18nProvider";
import {
    ApiError,
} from "../../services/apiClient";
import {
    connectDarbAssabil,
    disconnectDarbAssabil,
    getDarbAssabilConnection,
    getDarbAssabilReferenceData,
    getDarbAssabilSettings,
    updateDarbAssabilSettings,
    verifyDarbAssabilConnection,
    type DarbAssabilAreaOption,
    type DarbAssabilBranchOption,
    type DarbAssabilConnection,
    type DarbAssabilPaymentBy,
    type DarbAssabilReferenceData,
    type DarbAssabilServiceRateOption,
    type DarbAssabilSettings,
} from "../../services/darbAssabilApi";
import DisconnectDarbAssabilModal from "./DisconnectDarbAssabilModal";
import { useIntegrationStatuses } from "./IntegrationsWorkspaceLayout";

interface PickupCityOption {
    countryCode: string;
    city: string;
}

interface DarbAssabilErrorBody {
    code?: string;
}

function friendlyDarbAssabilError(
    exception: unknown,
    t: (value: string) => string,
    fallback: string,
): string {
    if (!(exception instanceof ApiError)) {
        return exception instanceof Error
            ? t(exception.message)
            : t(fallback);
    }

    const body = exception.responseBody as
        | DarbAssabilErrorBody
        | undefined;
    const code = body?.code ?? "";
    const remoteMessage = exception.message.toLowerCase();

    if (
        code === "DARB_ASSABIL_PICKUP_DETAILS_REQUIRED" ||
        (remoteMessage.includes("pickup details") &&
            remoteMessage.includes("required"))
    ) {
        return t(
            "Complete the pickup details in your Darb Assabil account before loading service rates.",
        );
    }

    if (code === "DARB_ASSABIL_CREDENTIALS_REJECTED") {
        return t(
            "The API key or account ID was not accepted. Check the credentials and try again.",
        );
    }

    if (code === "DARB_ASSABIL_RATE_LIMITED") {
        return t(
            "Darb Assabil is receiving too many requests. Please try again shortly.",
        );
    }

    if (
        code === "DARB_ASSABIL_UNAVAILABLE" ||
        code === "DARB_ASSABIL_REQUEST_FAILED" ||
        exception.status >= 500
    ) {
        return t(
            "Darb Assabil is temporarily unavailable. Please try again.",
        );
    }

    if (exception.status === 0) {
        return t(
            "The platform could not reach the backend. Check the connection and try again.",
        );
    }

    return t(fallback);
}

interface SettingsDraft {
    originCountryCode: string;
    originCity: string;
    originArea: string;
    originAddress: string;
    originLatitude: string;
    originLongitude: string;
    defaultServiceId: string;
    defaultPaymentBy: DarbAssabilPaymentBy;
}

const emptySettings: SettingsDraft = {
    originCountryCode: "LBY",
    originCity: "",
    originArea: "",
    originAddress: "",
    originLatitude: "",
    originLongitude: "",
    defaultServiceId: "",
    defaultPaymentBy: "Sender",
};

function settingsToDraft(
    settings: DarbAssabilSettings,
): SettingsDraft {
    return {
        originCountryCode:
            safeText(settings.originCountryCode) || "LBY",
        originCity:
            safeText(settings.originCity),
        originArea:
            safeText(settings.originArea),
        originAddress:
            safeText(settings.originAddress),
        originLatitude:
            settings.originLatitude == null
                ? ""
                : String(settings.originLatitude),
        originLongitude:
            settings.originLongitude == null
                ? ""
                : String(settings.originLongitude),
        defaultServiceId:
            safeText(settings.defaultServiceId),
        defaultPaymentBy:
            settings.defaultPaymentBy ?? "Sender",
    };
}

function normalizedText(
    value: string | null | undefined,
): string {
    return value?.trim() ?? "";
}

function stableTextKey(
    value: string | null | undefined,
): string {
    return normalizedText(value).toLocaleLowerCase();
}

function normalizedServiceAttributes(
    service: DarbAssabilServiceRateOption,
): string[] {
    return [...new Set(
        (service.attributes ?? [])
            .map((attribute) =>
                normalizedText(attribute).toLocaleLowerCase(),
            )
            .filter(Boolean),
    )];
}

function serviceAttributeLabel(
    attribute: string,
    t: (value: string) => string,
): string {
    return {
        normal: t("Standard delivery"),
        express: t("Express delivery"),
        deposit: t("Cash collection"),
        male: t("Male courier"),
        female: t("Female courier"),
    }[attribute] ?? attribute;
}

function serviceKindRank(
    service: DarbAssabilServiceRateOption,
): number {
    const attributes = normalizedServiceAttributes(service);

    if (attributes.includes("normal")) {
        return 0;
    }
    if (attributes.includes("express")) {
        return 1;
    }
    if (attributes.includes("deposit")) {
        return 3;
    }
    if (
        attributes.includes("male") ||
        attributes.includes("female")
    ) {
        return 4;
    }
    return 2;
}

function servicePriceLabel(
    service: DarbAssabilServiceRateOption,
): string | null {
    const amount = Number(service.amount);

    if (!Number.isFinite(amount)) {
        return null;
    }

    const currency =
        normalizedText(service.currency).toUpperCase();

    return `${amount.toFixed(2)}${currency ? ` ${currency}` : ""}`;
}

function serviceRateLabel(
    service: DarbAssabilServiceRateOption,
    t: (value: string) => string,
): string {
    const title =
        normalizedText(service.title) || t("Darb Assabil service");
    const attributes = normalizedServiceAttributes(service)
        .map((attribute) =>
            serviceAttributeLabel(attribute, t),
        );
    const price = servicePriceLabel(service);

    return [
        title,
        ...attributes,
        price,
    ]
        .filter(Boolean)
        .join(" · ");
}

function parseOptionalCoordinate(
    value: string | null | undefined,
    minimum: number,
    maximum: number,
    label: string,
): number | null {
    const normalized = safeText(value);

    if (!normalized) {
        return null;
    }

    const parsed = Number(normalized);

    if (
        !Number.isFinite(parsed) ||
        parsed < minimum ||
        parsed > maximum
    ) {
        throw new Error(
            `${label} must be between ${minimum} and ${maximum}.`,
        );
    }

    return parsed;
}

function safeText(
    value: string | null | undefined,
): string {
    return value?.trim() ?? "";
}

export default function DarbAssabilIntegrationSection() {
    const { getToken } = useAuth();
    const { activeMerchant } = useMerchant();
    const { locale, t } = useI18n();
    const { refreshStatuses } = useIntegrationStatuses();

    const merchantId = activeMerchant?.id;

    const [connection, setConnection] =
        useState<DarbAssabilConnection | null>(null);
    const [settings, setSettings] =
        useState<DarbAssabilSettings | null>(null);
    const [settingsDraft, setSettingsDraft] =
        useState<SettingsDraft>(emptySettings);
    const [apiKey, setApiKey] = useState("");
    const [accountId, setAccountId] = useState("");
    const [showApiKey, setShowApiKey] =
        useState(false);
    const [showCredentialForm, setShowCredentialForm] =
        useState(false);
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] =
        useState(false);
    const [verifying, setVerifying] =
        useState(false);
    const [savingSettings, setSavingSettings] =
        useState(false);
    const [disconnecting, setDisconnecting] =
        useState(false);
    const [disconnectModalOpen, setDisconnectModalOpen] =
        useState(false);
    const [catalogLoading, setCatalogLoading] =
        useState(false);
    const [referenceData, setReferenceData] =
        useState<DarbAssabilReferenceData | null>(null);
    const loadedReferenceConnectionRef =
        useRef<number | null>(null);
    const loadSequenceRef = useRef(0);
    const [error, setError] =
        useState<string | null>(null);
    const [notice, setNotice] =
        useState<string | null>(null);

    const formatDate = useCallback(
        (value: string | null): string => {
            if (!value) {
                return t("Not yet");
            }

            const date = new Date(value);
            if (Number.isNaN(date.getTime())) {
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
            ).format(date);
        },
        [locale, t],
    );

    const loadConnection = useCallback(async () => {
        if (!merchantId) {
            return;
        }

        const requestId = ++loadSequenceRef.current;
        setLoading(true);
        setError(null);
        setNotice(null);
        setReferenceData(null);
        loadedReferenceConnectionRef.current = null;

        try {
            let current: DarbAssabilConnection;

            try {
                current = await getDarbAssabilConnection(
                    getToken,
                    merchantId,
                );
            } catch (exception) {
                if (
                    exception instanceof ApiError &&
                    exception.status === 404
                ) {
                    if (requestId === loadSequenceRef.current) {
                        setConnection(null);
                        setSettings(null);
                        setSettingsDraft({ ...emptySettings });
                        setAccountId("");
                    }
                    return;
                }
                throw exception;
            }

            if (requestId !== loadSequenceRef.current) {
                return;
            }

            setConnection(current);
            setAccountId(safeText(current.accountId));

            let currentSettings: DarbAssabilSettings | null = null;
            try {
                currentSettings = await getDarbAssabilSettings(
                    getToken,
                    merchantId,
                );
            } catch (exception) {
                if (
                    !(exception instanceof ApiError) ||
                    exception.status !== 404
                ) {
                    throw exception;
                }
            }

            if (requestId !== loadSequenceRef.current) {
                return;
            }

            setSettings(currentSettings);
            setSettingsDraft(
                currentSettings
                    ? settingsToDraft(currentSettings)
                    : { ...emptySettings },
            );
        } catch (exception) {
            if (requestId === loadSequenceRef.current) {
                setError(
                    friendlyDarbAssabilError(
                        exception,
                        t,
                        "Could not load the Darb Assabil connection.",
                    ),
                );
            }
        } finally {
            if (requestId === loadSequenceRef.current) {
                setLoading(false);
            }
        }
    }, [getToken, merchantId, t]);

    useEffect(() => {
        void loadConnection();
    }, [loadConnection]);

    const loadReferenceData = useCallback(
        async (refresh: boolean, showSuccessNotice: boolean) => {
            if (!merchantId) {
                return;
            }

            setCatalogLoading(true);
            setError(null);
            if (showSuccessNotice) {
                setNotice(null);
            }

            try {
                const data = await getDarbAssabilReferenceData(
                    getToken,
                    merchantId,
                    refresh,
                );
                setReferenceData(data);
                if (showSuccessNotice) {
                    setNotice(
                        data.serviceRatesStatus === "AVAILABLE"
                            ? t("Darb Assabil pickup locations and service rates were refreshed.")
                            : t("Darb Assabil pickup locations were refreshed."),
                    );
                }
            } catch (exception) {
                setError(
                    friendlyDarbAssabilError(
                        exception,
                        t,
                        "Could not load Darb Assabil reference data.",
                    ),
                );
            } finally {
                setCatalogLoading(false);
            }
        },
        [getToken, merchantId, t],
    );

    useEffect(() => {
        if (
            !connection ||
            connection.status !== "Connected" ||
            loadedReferenceConnectionRef.current === connection.id
        ) {
            return;
        }

        loadedReferenceConnectionRef.current = connection.id;
        void loadReferenceData(false, false);
    }, [connection, loadReferenceData]);

    const countryOptions = useMemo(() => {
        const values = new Map<string, string>();
        for (const branch of referenceData?.branches ?? []) {
            const countryCode = normalizedText(branch.countryCode).toUpperCase();
            if (countryCode) {
                values.set(stableTextKey(countryCode), countryCode);
            }
        }
        return [...values.values()].sort();
    }, [referenceData]);

    const cityOptions = useMemo(() => {
        const values = new Map<string, PickupCityOption>();
        for (const branch of referenceData?.branches ?? []) {
            const countryCode =
                normalizedText(branch.countryCode).toUpperCase() || "LBY";
            const city = normalizedText(branch.city);
            if (!countryCode || !city) {
                continue;
            }
            values.set(
                `${stableTextKey(countryCode)}:${stableTextKey(city)}`,
                { countryCode, city },
            );
        }
        return [...values.values()].sort((left, right) =>
            left.city.localeCompare(right.city),
        );
    }, [referenceData]);

    const filteredCityOptions = useMemo(() => {
        const selectedCountry = stableTextKey(
            settingsDraft.originCountryCode,
        );
        return cityOptions.filter(
            (option) =>
                !selectedCountry ||
                stableTextKey(option.countryCode) === selectedCountry,
        );
    }, [cityOptions, settingsDraft.originCountryCode]);

    const areaOptions = useMemo(() => {
        const selectedCountry = stableTextKey(
            settingsDraft.originCountryCode,
        );
        const selectedCity = stableTextKey(
            settingsDraft.originCity,
        );
        const values = new Map<string, DarbAssabilAreaOption>();

        for (const branch of referenceData?.branches ?? []) {
            if (
                stableTextKey(
                    normalizedText(branch.countryCode) || "LBY",
                ) !== selectedCountry ||
                stableTextKey(normalizedText(branch.city)) !== selectedCity
            ) {
                continue;
            }

            if (normalizedText(branch.area)) {
                values.set(stableTextKey(branch.area ?? ""), {
                    area: branch.area ?? "",
                    deliveryRate: null,
                    pickupRate: null,
                    latitude: null,
                    longitude: null,
                });
            }

            for (const area of branch.areas ?? []) {
                if (normalizedText(area.area)) {
                    values.set(stableTextKey(area.area), area);
                }
            }
        }

        return [...values.values()].sort((left, right) =>
            left.area.localeCompare(right.area),
        );
    }, [
        referenceData,
        settingsDraft.originCity,
        settingsDraft.originCountryCode,
    ]);

    const selectableServiceRates = useMemo(
        () =>
            (referenceData?.serviceRates ?? [])
                .filter(
                    (service): service is DarbAssabilServiceRateOption & { id: string } =>
                        Boolean(service.id?.trim()),
                )
                .sort((left, right) => {
                    const kindDifference =
                        serviceKindRank(left) -
                        serviceKindRank(right);

                    if (kindDifference !== 0) {
                        return kindDifference;
                    }

                    if (left.primary !== right.primary) {
                        return left.primary ? -1 : 1;
                    }

                    return (
                        (left.priority ?? 999) -
                        (right.priority ?? 999)
                    );
                }),
        [referenceData],
    );

    const selectedService = useMemo(
        () =>
            selectableServiceRates.find(
                (service) =>
                    service.id === settingsDraft.defaultServiceId,
            ) ?? null,
        [
            selectableServiceRates,
            settingsDraft.defaultServiceId,
        ],
    );

    const selectedServiceAttributes = useMemo(
        () =>
            selectedService
                ? normalizedServiceAttributes(selectedService)
                : [],
        [selectedService],
    );

    const selectedServiceIsDeposit =
        selectedServiceAttributes.includes("deposit");

    useEffect(() => {
        if (
            settingsDraft.defaultServiceId ||
            selectableServiceRates.length !== 1
        ) {
            return;
        }

        setSettingsDraft((current) =>
            current.defaultServiceId
                ? current
                : {
                      ...current,
                      defaultServiceId:
                          selectableServiceRates[0].id,
                  },
        );
    }, [
        selectableServiceRates,
        settingsDraft.defaultServiceId,
    ]);

    const connectionStatus = useMemo(() => {
        if (!connection) {
            return {
                label: t("Not connected"),
                classes:
                    "border-slate-700 bg-slate-800/70 text-slate-300",
                icon: Clock3,
            };
        }

        if (
            connection.status ===
            "InvalidCredentials"
        ) {
            return {
                label: t("Reconnect required"),
                classes:
                    "border-amber-500/20 bg-amber-500/10 text-amber-300",
                icon: CircleAlert,
            };
        }

        if (connection.status === "Unavailable") {
            return {
                label: t("Temporarily unavailable"),
                classes:
                    "border-rose-500/20 bg-rose-500/10 text-rose-300",
                icon: CircleAlert,
            };
        }

        return {
            label: t("Connected"),
            classes:
                "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
            icon: CheckCircle2,
        };
    }, [connection, t]);

    async function handleConnect(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();
        if (!merchantId) {
            return;
        }

        const normalizedApiKey = apiKey.trim();
        const normalizedAccountId = accountId.trim();

        if (!normalizedApiKey) {
            setError(t("Enter the API key from Darb Assabil developer settings."));
            return;
        }
        if (!normalizedAccountId) {
            setError(t("Enter the Darb Assabil account ID."));
            return;
        }

        setConnecting(true);
        setError(null);
        setNotice(null);

        try {
            const connected = await connectDarbAssabil(
                getToken,
                merchantId,
                {
                    apiKey: normalizedApiKey,
                    accountId: normalizedAccountId,
                },
            );
            setConnection(connected);
            refreshStatuses();
            setAccountId(connected.accountId);
            setApiKey("");
            setShowApiKey(false);
            setShowCredentialForm(false);
            setReferenceData(null);
            loadedReferenceConnectionRef.current = null;
            setNotice(
                t("Darb Assabil was connected successfully. No shipment was created."),
            );

            let currentSettings: DarbAssabilSettings | null = null;
            try {
                currentSettings = await getDarbAssabilSettings(
                    getToken,
                    merchantId,
                );
            } catch (settingsError) {
                if (
                    !(settingsError instanceof ApiError) ||
                    settingsError.status !== 404
                ) {
                    throw settingsError;
                }
            }

            setSettings(currentSettings);
            setSettingsDraft(
                currentSettings
                    ? settingsToDraft(currentSettings)
                    : { ...emptySettings },
            );
        } catch (exception) {
            setError(
                friendlyDarbAssabilError(
                    exception,
                    t,
                    "Could not connect Darb Assabil.",
                ),
            );
        } finally {
            setConnecting(false);
        }
    }

    async function handleVerify() {
        if (!merchantId || !connection) {
            return;
        }

        setVerifying(true);
        setError(null);
        setNotice(null);

        try {
            const verified =
                await verifyDarbAssabilConnection(
                    getToken,
                    merchantId,
                );
            setConnection(verified);
            refreshStatuses();
            loadedReferenceConnectionRef.current = null;
            setNotice(
                t("Darb Assabil credentials were verified successfully."),
            );
        } catch (exception) {
            setError(
                friendlyDarbAssabilError(
                    exception,
                    t,
                    "Could not verify Darb Assabil.",
                ),
            );
            try {
                const latest = await getDarbAssabilConnection(
                    getToken,
                    merchantId,
                );
                setConnection(latest);
            } catch {
                // Keep the previous connection details when the status refresh also fails.
            }
        } finally {
            setVerifying(false);
        }
    }

    async function handleSaveSettings(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();
        if (!merchantId || !connection) {
            return;
        }

        setError(null);
        setNotice(null);

        const countryCode =
            safeText(settingsDraft.originCountryCode)
                .toUpperCase();

        const originCity =
            safeText(settingsDraft.originCity);

        const originArea =
            safeText(settingsDraft.originArea);

        const originAddress =
            safeText(settingsDraft.originAddress);

        const defaultServiceId =
            safeText(settingsDraft.defaultServiceId);

        try {
            if (!/^[A-Z]{3}$/.test(countryCode)) {
                throw new Error(
                    "Use a three-letter country code such as LBY.",
                );
            }

            if (!originCity) {
                throw new Error("Enter the pickup city.");
            }
            if (!originArea) {
                throw new Error("Enter the pickup area.");
            }

            if (!defaultServiceId) {
                throw new Error(
                    "Select a delivery pricing service.",
                );
            }

            if (
                selectableServiceRates.length > 0 &&
                !selectableServiceRates.some(
                    (service) =>
                        service.id === defaultServiceId,
                )
            ) {
                throw new Error(
                    "Select a service returned by Darb Assabil.",
                );
            }

            if (
                referenceData &&
                filteredCityOptions.length > 0 &&
                !filteredCityOptions.some(
                    (option) =>
                        stableTextKey(option.city) ===
                        stableTextKey(originCity),
                )
            ) {
                throw new Error("Select a valid pickup city.");
            }

            if (
                referenceData &&
                areaOptions.length > 0 &&
                !areaOptions.some(
                    (option) =>
                        stableTextKey(option.area) ===
                        stableTextKey(originArea),
                )
            ) {
                throw new Error("Select a valid pickup area.");
            }

            const latitude = parseOptionalCoordinate(
                settingsDraft.originLatitude,
                -90,
                90,
                "Latitude",
            );
            const longitude = parseOptionalCoordinate(
                settingsDraft.originLongitude,
                -180,
                180,
                "Longitude",
            );
            if ((latitude == null) !== (longitude == null)) {
                throw new Error(
                    "Enter both latitude and longitude, or leave both empty.",
                );
            }

            setSavingSettings(true);
            const saved =
                await updateDarbAssabilSettings(
                    getToken,
                    merchantId,
                    {
                        originCountryCode: countryCode,
                        originCity,
                        originArea,
                        originAddress:
                            originAddress || null,
                        originLatitude: latitude,
                        originLongitude: longitude,
                        defaultServiceId,
                        defaultPaymentBy:
                            settingsDraft.defaultPaymentBy ?? "Sender",
                    },
                );
            setSettings(saved);
            setSettingsDraft(settingsToDraft(saved));
            setNotice(
                t("Pickup origin and shipping defaults were saved locally."),
            );
        } catch (exception) {
            setError(
                friendlyDarbAssabilError(
                    exception,
                    t,
                    "Could not save Darb Assabil settings.",
                ),
            );
        } finally {
            setSavingSettings(false);
        }
    }

    async function handleLoadCatalog() {
        if (!connection) {
            return;
        }
        await loadReferenceData(true, true);
    }

    async function handleDisconnect() {
        if (!merchantId) {
            return;
        }

        setDisconnecting(true);
        setError(null);
        setNotice(null);

        try {
            await disconnectDarbAssabil(
                getToken,
                merchantId,
            );
            setConnection(null);
            refreshStatuses();
            setSettings(null);
            setSettingsDraft({ ...emptySettings });
            setApiKey("");
            setAccountId("");
            setReferenceData(null);
            loadedReferenceConnectionRef.current = null;
            setDisconnectModalOpen(false);
            setNotice(
                t("Darb Assabil was disconnected successfully."),
            );
        } catch (exception) {
            setError(
                friendlyDarbAssabilError(
                    exception,
                    t,
                    "Could not disconnect Darb Assabil.",
                ),
            );
        } finally {
            setDisconnecting(false);
        }
    }

    if (!activeMerchant) {
        return null;
    }

    const StatusIcon = connectionStatus.icon;

    return (
        <>
            <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-black/10 sm:p-8">
                <div className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />

                <div className="relative space-y-6">
                    <header className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
                        <div className="flex min-w-0 items-start gap-4">
                            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-300 shadow-lg shadow-cyan-950/20">
                                <Truck size={27} />
                            </div>

                            <div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <h1 className="text-2xl font-bold tracking-tight text-white">
                                        Darb Assabil
                                    </h1>
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${connectionStatus.classes}`}
                                    >
                                        <StatusIcon size={13} />
                                        {connectionStatus.label}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
                                        <ShieldCheck size={13} />
                                        {t("Merchant-approved shipment flow")}
                                    </span>
                                </div>

                                <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">
                                    {t("Connect the merchant's own account, verify access, configure the pickup origin, and choose the service used for checkout quotes and merchant-approved shipments.")}
                                </p>
                            </div>
                        </div>

                        {connection && (
                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        void handleVerify()
                                    }
                                    disabled={verifying}
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-200 transition hover:border-cyan-500/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {verifying ? (
                                        <LoaderCircle
                                            size={17}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <RefreshCw size={17} />
                                    )}
                                    {verifying
                                        ? t("Verifying...")
                                        : t("Verify connection")}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowCredentialForm(
                                            (current) => !current,
                                        );
                                        setApiKey("");
                                    }}
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-200 transition hover:border-cyan-500/40 hover:text-white"
                                >
                                    <KeyRound size={17} />
                                    {t("Replace credentials")}
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setDisconnectModalOpen(true)
                                    }
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/15"
                                >
                                    <Unplug size={17} />
                                    {t("Disconnect")}
                                </button>
                            </div>
                        )}
                    </header>

                    {error && (
                        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                            <CircleAlert
                                size={18}
                                className="mt-0.5 shrink-0"
                            />
                            <span>{error}</span>
                        </div>
                    )}

                    {notice && (
                        <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                            <CheckCircle2
                                size={18}
                                className="mt-0.5 shrink-0"
                            />
                            <span>{notice}</span>
                        </div>
                    )}

                    <div className="rounded-2xl border border-sky-500/15 bg-sky-500/5 px-4 py-3 text-sm leading-6 text-sky-200">
                        <strong>{t("Full Darb Assabil flow:")}</strong>{" "}
                        {t("The backend verifies credentials, loads reference data, calculates checkout delivery prices, and stores the pickup origin and selected service. It creates a Darb Assabil shipment only when the merchant chooses Send to Darb from the Orders page, and the merchant can later sync or cancel that shipment from the platform. Automatic pickup requests and wallet transfers are still not enabled.")}
                    </div>

                    {loading ? (
                        <div className="flex min-h-40 items-center justify-center rounded-3xl border border-slate-800 bg-slate-950/40">
                            <LoaderCircle className="animate-spin text-cyan-300" />
                            <span className="ms-3 text-sm text-slate-400">
                                {t("Loading Darb Assabil connection...")}
                            </span>
                        </div>
                    ) : !connection || showCredentialForm ? (
                        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)]">
                            <form
                                onSubmit={handleConnect}
                                className="rounded-3xl border border-slate-800 bg-slate-950/45 p-5 sm:p-6"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <h2 className="font-semibold text-white">
                                            {connection
                                                ? t("Replace Darb Assabil credentials")
                                                : t("Connect Darb Assabil")}
                                        </h2>
                                        <p className="mt-1 text-sm leading-6 text-slate-500">
                                            {t("Generate an API key in the Darb Assabil developer page, then copy the API key and account ID here.")}
                                        </p>
                                    </div>
                                    {connection && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowCredentialForm(false);
                                                setApiKey("");
                                                setAccountId(connection.accountId);
                                            }}
                                            className="text-sm font-semibold text-slate-400 transition hover:text-white"
                                        >
                                            {t("Cancel")}
                                        </button>
                                    )}
                                </div>

                                <div className="mt-6 grid gap-4 lg:grid-cols-2">
                                    <label className="space-y-2">
                                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                                            {t("Account ID")}
                                        </span>
                                        <input
                                            value={accountId}
                                            onChange={(event) =>
                                                setAccountId(
                                                    event.target.value,
                                                )
                                            }
                                            autoComplete="off"
                                            spellCheck={false}
                                            placeholder={t("Darb Assabil account ID")}
                                            className="min-h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-500"
                                        />
                                    </label>

                                    <label className="space-y-2">
                                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                                            {t("API key")}
                                        </span>
                                        <div className="relative">
                                            <input
                                                type={
                                                    showApiKey
                                                        ? "text"
                                                        : "password"
                                                }
                                                value={apiKey}
                                                onChange={(event) =>
                                                    setApiKey(
                                                        event.target.value,
                                                    )
                                                }
                                                autoComplete="new-password"
                                                spellCheck={false}
                                                placeholder="••••••••••••••••"
                                                className="min-h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 pe-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-500"
                                            />
                                            <button
                                                type="button"
                                                aria-label={
                                                    showApiKey
                                                        ? "Hide API key"
                                                        : "Show API key"
                                                }
                                                onClick={() =>
                                                    setShowApiKey(
                                                        (current) => !current,
                                                    )
                                                }
                                                className="absolute inset-y-0 end-0 grid w-12 place-items-center text-slate-500 transition hover:text-white"
                                            >
                                                {showApiKey ? (
                                                    <EyeOff size={17} />
                                                ) : (
                                                    <Eye size={17} />
                                                )}
                                            </button>
                                        </div>
                                    </label>
                                </div>

                                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <a
                                        href="https://v2.sabil.ly"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 transition hover:text-cyan-200"
                                    >
                                        {t("Open Darb Assabil")}
                                        <ExternalLink size={15} />
                                    </a>

                                    <button
                                        type="submit"
                                        disabled={connecting}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 text-sm font-semibold text-white shadow-lg shadow-cyan-600/15 transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {connecting ? (
                                            <LoaderCircle
                                                size={17}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <KeyRound size={17} />
                                        )}
                                        {connecting
                                            ? t("Verifying and connecting...")
                                            : connection
                                              ? t("Replace connection")
                                              : t("Connect securely")}
                                    </button>
                                </div>
                            </form>

                            <aside className="rounded-3xl border border-slate-800 bg-slate-950/45 p-5 sm:p-6">
                                <h2 className="font-semibold text-white">
                                    {t("Connection checklist")}
                                </h2>
                                <div className="mt-5 space-y-4">
                                    {[
                                        [
                                            "1",
                                            "Open developer settings",
                                            "Use the merchant's own Darb Assabil account.",
                                        ],
                                        [
                                            "2",
                                            "Generate an API key",
                                            "Do not paste the merchant's password into the platform.",
                                        ],
                                        [
                                            "3",
                                            "Copy the account ID",
                                            "The backend binds every API call to that account.",
                                        ],
                                    ].map(([number, title, text]) => (
                                        <div
                                            key={number}
                                            className="flex gap-3"
                                        >
                                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-cyan-300">
                                                {number}
                                            </span>
                                            <div>
                                                <p className="text-sm font-medium text-white">
                                                    {t(title)}
                                                </p>
                                                <p className="mt-1 text-xs leading-5 text-slate-500">
                                                    {t(text)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </aside>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <section className="grid gap-px overflow-hidden rounded-3xl border border-slate-800 bg-slate-800 sm:grid-cols-2 xl:grid-cols-4">
                                {[
                                    {
                                        label: "Account ID",
                                        value: connection.accountId,
                                        icon: Building2,
                                    },
                                    {
                                        label: "API version",
                                        value: connection.apiVersion,
                                        icon: ShieldCheck,
                                    },
                                    {
                                        label: "Last verified",
                                        value: formatDate(
                                            connection.lastVerifiedAt,
                                        ),
                                        icon: RefreshCw,
                                    },
                                    {
                                        label: "Pickup origin",
                                        value: settings?.originConfigured
                                            ? `${settings.originCity}, ${settings.originArea}`
                                            : t("Not configured"),
                                        icon: MapPin,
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

                            {connection.status !== "Connected" && (
                                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm leading-6 text-amber-200">
                                    {connection.lastErrorMessage ??
                                        t("Verify the connection or replace the API credentials.")}
                                </div>
                            )}

                            <form
                                onSubmit={handleSaveSettings}
                                className="rounded-3xl border border-slate-800 bg-slate-950/45 p-5 sm:p-6"
                            >
                                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                                    <div>
                                        <h2 className="font-semibold text-white">
                                            {t("Merchant pickup origin")}
                                        </h2>
                                        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                                            {t("This address will later be used as the shipment origin when calculating delivery prices and creating Darb Assabil shipments. For now it is saved only in the platform database.")}
                                        </p>
                                    </div>
                                    <span className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-400">
                                        <MapPin size={14} />
                                        {settings?.originConfigured
                                            ? t("Origin configured")
                                            : t("Origin required")}
                                    </span>
                                </div>

                                <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                                    <label className="space-y-2">
                                        <span className="text-xs font-medium text-slate-400">
                                            {t("Country code")}
                                        </span>
                                        <select
                                            value={settingsDraft.originCountryCode}
                                            onChange={(event) =>
                                                setSettingsDraft((current) => ({
                                                    ...current,
                                                    originCountryCode: event.target.value,
                                                    originCity: "",
                                                    originArea: "",
                                                    originLatitude: "",
                                                    originLongitude: "",
                                                }))
                                            }
                                            disabled={catalogLoading && !referenceData}
                                            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm uppercase text-white outline-none focus:border-cyan-500 disabled:opacity-60"
                                        >
                                            {settingsDraft.originCountryCode &&
                                                !countryOptions.includes(
                                                    settingsDraft.originCountryCode,
                                                ) && (
                                                    <option value={settingsDraft.originCountryCode}>
                                                        {settingsDraft.originCountryCode}
                                                    </option>
                                                )}
                                            {countryOptions.length === 0 &&
                                                !settingsDraft.originCountryCode && (
                                                    <option value="">
                                                        {catalogLoading
                                                            ? t("Loading pickup locations...")
                                                            : t("No pickup countries available")}
                                                    </option>
                                                )}
                                            {countryOptions.map((countryCode) => (
                                                <option key={countryCode} value={countryCode}>
                                                    {countryCode}
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label className="space-y-2">
                                        <span className="text-xs font-medium text-slate-400">
                                            {t("Pickup city")}
                                        </span>
                                        <select
                                            value={settingsDraft.originCity}
                                            onChange={(event) => {
                                                const selected = filteredCityOptions.find(
                                                    (option) => option.city === event.target.value,
                                                );
                                                setSettingsDraft((current) => ({
                                                    ...current,
                                                    originCountryCode:
                                                        selected?.countryCode ??
                                                        current.originCountryCode,
                                                    originCity: event.target.value,
                                                    originArea: "",
                                                    originLatitude: "",
                                                    originLongitude: "",
                                                }));
                                            }}
                                            disabled={
                                                catalogLoading ||
                                                filteredCityOptions.length === 0
                                            }
                                            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-cyan-500 disabled:opacity-60"
                                        >
                                            <option value="">
                                                {catalogLoading
                                                    ? t("Loading cities...")
                                                    : filteredCityOptions.length === 0
                                                      ? t("No pickup cities available")
                                                      : t("Select pickup city")}
                                            </option>
                                            {settingsDraft.originCity &&
                                                !filteredCityOptions.some(
                                                    (option) =>
                                                        option.city ===
                                                        settingsDraft.originCity,
                                                ) && (
                                                    <option value={settingsDraft.originCity}>
                                                        {settingsDraft.originCity}
                                                    </option>
                                                )}
                                            {filteredCityOptions.map((option) => (
                                                <option
                                                    key={`${option.countryCode}-${option.city}`}
                                                    value={option.city}
                                                >
                                                    {option.city}
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label className="space-y-2">
                                        <span className="text-xs font-medium text-slate-400">
                                            {t("Pickup area")}
                                        </span>
                                        <select
                                            value={settingsDraft.originArea}
                                            onChange={(event) => {
                                                const selected = areaOptions.find(
                                                    (area) =>
                                                        area.area === event.target.value,
                                                );
                                                setSettingsDraft((current) => ({
                                                    ...current,
                                                    originArea: event.target.value,
                                                    originLatitude:
                                                        selected?.latitude == null
                                                            ? ""
                                                            : String(selected.latitude),
                                                    originLongitude:
                                                        selected?.longitude == null
                                                            ? ""
                                                            : String(selected.longitude),
                                                }));
                                            }}
                                            disabled={
                                                catalogLoading ||
                                                !settingsDraft.originCity ||
                                                areaOptions.length === 0
                                            }
                                            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-cyan-500 disabled:opacity-60"
                                        >
                                            <option value="">
                                                {!settingsDraft.originCity
                                                    ? t("Select a city first")
                                                    : catalogLoading
                                                      ? t("Loading areas...")
                                                      : areaOptions.length === 0
                                                        ? t("No pickup areas available")
                                                        : t("Select pickup area")}
                                            </option>
                                            {settingsDraft.originArea &&
                                                !areaOptions.some(
                                                    (area) =>
                                                        area.area ===
                                                        settingsDraft.originArea,
                                                ) && (
                                                    <option value={settingsDraft.originArea}>
                                                        {settingsDraft.originArea}
                                                    </option>
                                                )}
                                            {areaOptions.map((area) => (
                                                <option key={area.area} value={area.area}>
                                                    {area.area}
                                                </option>
                                            ))}
                                        </select>
                                    </label>

                                    <label className="space-y-2">
                                        <span className="text-xs font-medium text-slate-400">
                                            {t("Shipping paid by")}
                                        </span>
                                        <select
                                            value={settingsDraft.defaultPaymentBy}
                                            onChange={(event) =>
                                                setSettingsDraft((current) => ({
                                                    ...current,
                                                    defaultPaymentBy:
                                                        event.target.value as DarbAssabilPaymentBy,
                                                }))
                                            }
                                            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-cyan-500"
                                        >
                                            <option value="Sender">
                                                {t("Sender")}
                                            </option>
                                            <option value="Receiver">
                                                {t("Receiver")}
                                            </option>
                                            <option value="Sales">
                                                {t("Sales")}
                                            </option>
                                        </select>
                                    </label>

                                    <label className="space-y-2 md:col-span-2 xl:col-span-4">
                                        <span className="text-xs font-medium text-slate-400">
                                            {t("Detailed pickup address (optional)")}
                                        </span>
                                        <input
                                            value={settingsDraft.originAddress ?? ""}
                                            onChange={(event) =>
                                                setSettingsDraft((current) => ({
                                                    ...current,
                                                    originAddress:
                                                        event.target.value,
                                                }))
                                            }
                                            placeholder={t("Optional: street, shop name, nearby landmark, or pickup note")}
                                            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-500"
                                        />
                                    </label>

                                    <section className="md:col-span-2 xl:col-span-4">
                                        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5">
                                            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
                                                <div className="space-y-3">
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <h3 className="text-sm font-semibold text-white">
                                                                {t("Darb Assabil service")}
                                                            </h3>
                                                            <span className="rounded-full border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                                                                {t("Required")}
                                                            </span>
                                                        </div>
                                                        <p className="mt-1 text-xs leading-5 text-slate-500">
                                                            {t(
                                                                "Choose the Darb Assabil service used for this store's shipping quotes. Select Standard or Express for ordinary delivery. Cash collection is intended for collecting money from the receiver.",
                                                            )}
                                                        </p>
                                                    </div>

                                                    {selectableServiceRates.length > 0 ? (
                                                        <select
                                                            required
                                                            value={settingsDraft.defaultServiceId}
                                                            onChange={(event) =>
                                                                setSettingsDraft((current) => ({
                                                                    ...current,
                                                                    defaultServiceId:
                                                                        event.target.value,
                                                                }))
                                                            }
                                                            className="min-h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none transition focus:border-cyan-500"
                                                        >
                                                            <option value="">
                                                                {t("Select a Darb Assabil service")}
                                                            </option>
                                                            {settingsDraft.defaultServiceId &&
                                                                !selectableServiceRates.some(
                                                                    (service) =>
                                                                        service.id ===
                                                                        settingsDraft.defaultServiceId,
                                                                ) && (
                                                                    <option
                                                                        value={
                                                                            settingsDraft.defaultServiceId
                                                                        }
                                                                    >
                                                                        {t(
                                                                            "Previously selected service",
                                                                        )}
                                                                    </option>
                                                                )}
                                                            {selectableServiceRates.map(
                                                                (service) => (
                                                                    <option
                                                                        key={service.id}
                                                                        value={service.id}
                                                                    >
                                                                        {serviceRateLabel(
                                                                            service,
                                                                            t,
                                                                        )}
                                                                        {service.primary
                                                                            ? ` · ${t(
                                                                                  "Primary",
                                                                              )}`
                                                                            : ""}
                                                                    </option>
                                                                ),
                                                            )}
                                                        </select>
                                                    ) : (
                                                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-3 text-xs leading-5 text-amber-200">
                                                            {referenceData?.serviceRatesStatus ===
                                                            "PICKUP_DETAILS_REQUIRED"
                                                                ? t(
                                                                      "Complete the pickup details in your Darb Assabil account, then refresh the reference data to load delivery services.",
                                                                  )
                                                                : referenceData?.serviceRatesStatus ===
                                                                    "UNAVAILABLE"
                                                                  ? t(
                                                                        "Delivery services are temporarily unavailable. Refresh the reference data and try again.",
                                                                    )
                                                                  : t(
                                                                        "Darb Assabil did not return a usable service ID. Refresh the reference data or complete the delivery setup in Darb Assabil.",
                                                                    )}
                                                        </div>
                                                    )}

                                                    {selectedServiceIsDeposit && (
                                                        <div className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2.5 text-xs leading-5 text-amber-200">
                                                            <CircleAlert
                                                                size={16}
                                                                className="mt-0.5 shrink-0"
                                                            />
                                                            <span>
                                                                {t(
                                                                    "Cash collection is not a normal delivery speed. Choose it only when Darb Assabil should collect the order value from the receiver.",
                                                                )}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
                                                    {selectedService ? (
                                                        <div className="space-y-3">
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div>
                                                                    <p className="text-xs font-medium text-slate-500">
                                                                        {t("Selected service")}
                                                                    </p>
                                                                    <p className="mt-1 text-sm font-semibold text-white">
                                                                        {normalizedText(
                                                                            selectedService.title,
                                                                        ) ||
                                                                            t(
                                                                                "Darb Assabil service",
                                                                            )}
                                                                    </p>
                                                                </div>
                                                                {servicePriceLabel(
                                                                    selectedService,
                                                                ) && (
                                                                    <span className="shrink-0 rounded-lg bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-300">
                                                                        {servicePriceLabel(
                                                                            selectedService,
                                                                        )}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {selectedServiceAttributes.length > 0 && (
                                                                <div className="flex flex-wrap gap-2">
                                                                    {selectedServiceAttributes.map(
                                                                        (attribute) => (
                                                                            <span
                                                                                key={attribute}
                                                                                className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300"
                                                                            >
                                                                                {serviceAttributeLabel(
                                                                                    attribute,
                                                                                    t,
                                                                                )}
                                                                            </span>
                                                                        ),
                                                                    )}
                                                                </div>
                                                            )}

                                                            <p className="text-xs leading-5 text-slate-500">
                                                                {t(
                                                                    "The selected service is stored securely and used automatically for checkout quotes and when the merchant creates a shipment from an order.",
                                                                )}
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <div className="flex min-h-24 items-center justify-center text-center text-xs leading-5 text-slate-500">
                                                            {t(
                                                                "Choose a service to see its purpose and price.",
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {settingsDraft.originLatitude &&
                                                settingsDraft.originLongitude && (
                                                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3 text-xs text-slate-500">
                                                        <MapPin size={14} />
                                                        <span>
                                                            {t("Pickup coordinates")}
                                                        </span>
                                                        <code className="rounded-md bg-slate-950 px-2 py-1 text-slate-300">
                                                            {settingsDraft.originLatitude},{" "}
                                                            {settingsDraft.originLongitude}
                                                        </code>
                                                    </div>
                                                )}
                                        </div>
                                    </section>
                                </div>

                                <div className="mt-5 flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={savingSettings}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {savingSettings ? (
                                            <LoaderCircle
                                                size={17}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Save size={17} />
                                        )}
                                        {savingSettings
                                            ? t("Saving...")
                                            : t("Save shipping settings")}
                                    </button>
                                </div>
                            </form>

                            <section className="rounded-3xl border border-slate-800 bg-slate-950/45 p-5 sm:p-6">
                                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                    <div>
                                        <h2 className="font-semibold text-white">
                                            {t("Darb Assabil reference data")}
                                        </h2>
                                        <p className="mt-1 text-sm leading-6 text-slate-500">
                                            {t("Cities, areas, and service rates are fetched automatically using read-only API requests. Nothing is booked or changed remotely.")}
                                        </p>
                                        {referenceData && (
                                            <p className="mt-2 text-xs text-slate-600">
                                                {t("Last fetched")}: {formatDate(referenceData.fetchedAt)}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void handleLoadCatalog()
                                        }
                                        disabled={catalogLoading}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-4 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {catalogLoading ? (
                                            <LoaderCircle
                                                size={17}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <RefreshCw size={17} />
                                        )}
                                        {catalogLoading
                                            ? t("Loading reference data...")
                                            : t("Refresh reference data")}
                                    </button>
                                </div>

                                {catalogLoading && !referenceData && (
                                    <div className="mt-6 flex min-h-28 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/50 text-sm text-slate-500">
                                        <LoaderCircle className="me-2 animate-spin" size={18} />
                                        {t("Loading cities, areas, and services...")}
                                    </div>
                                )}

                                {referenceData && (
                                    <div className="mt-6 grid gap-6 xl:grid-cols-2">
                                        <div>
                                            <div className="mb-3 flex items-center justify-between">
                                                <h3 className="text-sm font-semibold text-white">
                                                    {t("Available pickup locations")}
                                                </h3>
                                                <span className="text-xs text-slate-500">
                                                    {referenceData.branches.length}
                                                </span>
                                            </div>
                                            <div className="max-h-96 space-y-3 overflow-y-auto pe-1">
                                                {referenceData.branches.length === 0 ? (
                                                    <p className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-500">
                                                        {t("No pickup locations were returned.")}
                                                    </p>
                                                ) : (
                                                    referenceData.branches.map(
                                                        (branch: DarbAssabilBranchOption, index) => {
                                                            const title =
                                                                normalizedText(branch.branchCode) ||
                                                                normalizedText(branch.branchGroup) ||
                                                                `${t("Branch")} ${index + 1}`;
                                                            const location = [
                                                                normalizedText(branch.city),
                                                                normalizedText(branch.area),
                                                            ]
                                                                .filter(Boolean)
                                                                .join(", ");
                                                            return (
                                                                <article
                                                                    key={
                                                                        branch.id ??
                                                                        `${title}-${branch.city ?? ""}-${index}`
                                                                    }
                                                                    className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
                                                                >
                                                                    <div className="flex items-start justify-between gap-3">
                                                                        <div>
                                                                            <p className="text-sm font-semibold text-white">
                                                                                {title}
                                                                            </p>
                                                                            <p className="mt-1 text-xs text-slate-500">
                                                                                {location ||
                                                                                    branch.countryCode ||
                                                                                    t("Location not provided")}
                                                                            </p>
                                                                        </div>
                                                                        {(branch.areas ?? []).length > 0 && (
                                                                            <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                                                                                {(branch.areas ?? []).length} {t("areas")}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {(branch.areas ?? []).length > 0 && (
                                                                        <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-600">
                                                                            {(branch.areas ?? [])
                                                                                .map((area) => area.area)
                                                                                .join(" · ")}
                                                                        </p>
                                                                    )}
                                                                </article>
                                                            );
                                                        },
                                                    )
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <div className="mb-3 flex items-center justify-between">
                                                <h3 className="text-sm font-semibold text-white">
                                                    {t("Available Darb Assabil services")}
                                                </h3>
                                                <span className="text-xs text-slate-500">
                                                    {referenceData.serviceRates.length}
                                                </span>
                                            </div>
                                            <div className="max-h-96 space-y-3 overflow-y-auto pe-1">
                                                {referenceData.serviceRatesStatus ===
                                                "PICKUP_DETAILS_REQUIRED" ? (
                                                    <p className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm leading-6 text-amber-200">
                                                        {t(
                                                            "Complete the pickup details in your Darb Assabil account before loading service rates.",
                                                        )}
                                                    </p>
                                                ) : referenceData.serviceRatesStatus ===
                                                  "UNAVAILABLE" ? (
                                                    <p className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm leading-6 text-slate-400">
                                                        {t(
                                                            "Service rates are temporarily unavailable. Pickup locations are still available.",
                                                        )}
                                                    </p>
                                                ) : referenceData.serviceRates.length === 0 ? (
                                                    <p className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-500">
                                                        {t("No service rates were returned.")}
                                                    </p>
                                                ) : (
                                                    referenceData.serviceRates.map((rate, index) => (
                                                        <article
                                                            key={
                                                                rate.id ??
                                                                `${rate.title ?? "service"}-${index}`
                                                            }
                                                            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
                                                        >
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div>
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <p className="text-sm font-semibold text-white">
                                                                            {rate.title ??
                                                                                `${t("Service")} ${index + 1}`}
                                                                        </p>
                                                                        {rate.primary && (
                                                                            <span className="rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                                                                                {t("Primary")}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <p className="mt-1 text-xs text-slate-500">
                                                                        {servicePriceLabel(rate) ??
                                                                            t("Rate not provided")}
                                                                    </p>
                                                                    {normalizedServiceAttributes(
                                                                        rate,
                                                                    ).length > 0 && (
                                                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                                                            {normalizedServiceAttributes(
                                                                                rate,
                                                                            ).map(
                                                                                (attribute) => (
                                                                                    <span
                                                                                        key={
                                                                                            attribute
                                                                                        }
                                                                                        className="rounded-full border border-slate-800 bg-slate-950/70 px-2 py-0.5 text-[10px] font-medium text-slate-400"
                                                                                    >
                                                                                        {serviceAttributeLabel(
                                                                                            attribute,
                                                                                            t,
                                                                                        )}
                                                                                    </span>
                                                                                ),
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                {rate.id && (
                                                                    <button
                                                                        type="button"
                                                                        disabled={
                                                                            rate.id ===
                                                                            settingsDraft.defaultServiceId
                                                                        }
                                                                        onClick={() =>
                                                                            setSettingsDraft(
                                                                                (current) => ({
                                                                                    ...current,
                                                                                    defaultServiceId:
                                                                                        rate.id ?? "",
                                                                                }),
                                                                            )
                                                                        }
                                                                        className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/15 disabled:cursor-default disabled:opacity-70"
                                                                    >
                                                                        {rate.id === settingsDraft.defaultServiceId ? t("Selected") : t("Select")}
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </article>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </section>
                        </div>
                    )}
                </div>
            </section>

            <DisconnectDarbAssabilModal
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
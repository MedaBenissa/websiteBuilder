import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type FormEvent,
} from "react";

import { useAuth } from "@clerk/react";
import {
    CheckCircle2,
    CircleAlert,
    CreditCard,
    Eye,
    EyeOff,
    Info,
    KeyRound,
    LoaderCircle,
    RefreshCw,
    Save,
    ShieldCheck,
    TestTube2,
    Unplug,
    WalletCards,
} from "lucide-react";

import { useMerchant } from "../../Context/MerchantContext";
import { useIntegrationStatuses } from "./IntegrationsWorkspaceLayout";
import { useI18n } from "../../i18n/I18nProvider";
import { ApiError } from "../../services/apiClient";
import {
    connectEzonePay,
    disconnectEzonePay,
    getEzonePayConnection,
    reconcileEzonePay,
    testEzonePayWebhook,
    updateEzonePaySettings,
    verifyEzonePayConnection,
    type EzonePayConnection,
} from "../../services/ezonePayApi";

interface EzoneErrorBody {
    code?: string;
    message?: string;
}

function friendlyError(exception: unknown): string {
    if (!(exception instanceof ApiError)) {
        return exception instanceof Error
            ? exception.message
            : "Ezone Pay could not complete the request.";
    }

    const body = exception.responseBody as EzoneErrorBody | undefined;
    switch (body?.code) {
        case "EZONE_PAY_CREDENTIALS_REJECTED":
            return "Ezone Pay rejected this API key for the configured environment. Confirm that the key is active and that a test key is used with the test API, or a production key with the production API.";
        case "EZONE_PAY_SCOPE_REQUIRED":
            return "The API key is missing one or more required Ezone Pay permissions.";
        case "EZONE_PAY_WEBHOOK_URL_NOT_CONFIGURED":
            return "A public HTTPS backend URL must be configured before Ezone Pay can appear at checkout.";
        case "EZONE_PAY_ACTIVE_PAYMENTS_EXIST":
            return "Resolve or let active Ezone Pay payment links expire before replacing the API key or disconnecting.";
        case "EZONE_PAY_UNAVAILABLE":
        case "EZONE_PAY_RATE_LIMITED":
            return "Ezone Pay is temporarily unavailable. Try again shortly.";
        default:
            return exception.message;
    }
}

function statusPresentation(connection: EzonePayConnection | null) {
    if (!connection?.connected) {
        return {
            label: "Not connected",
            classes: "border-slate-700 bg-slate-800 text-slate-300",
        };
    }
    if (connection.checkoutReady) {
        return {
            label: "Checkout enabled",
            classes: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
        };
    }
    if (connection.status === "InvalidCredentials") {
        return {
            label: "Credentials rejected",
            classes: "border-rose-500/30 bg-rose-500/10 text-rose-300",
        };
    }
    return {
        label: "Setup incomplete",
        classes: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    };
}

export default function EzonePayIntegrationSection() {
    const { getToken } = useAuth();
    const { activeMerchant } = useMerchant();
    const { t } = useI18n();
    const { refreshStatuses } = useIntegrationStatuses();
    const merchantId = activeMerchant?.id;

    const [connection, setConnection] = useState<EzonePayConnection | null>(null);
    const [apiKey, setApiKey] = useState("");
    const [showApiKey, setShowApiKey] = useState(false);
    const [excludedIds, setExcludedIds] = useState<number[]>([]);
    const [loading, setLoading] = useState(true);
    const [workingAction, setWorkingAction] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const load = useCallback(async () => {
        if (!merchantId) {
            setConnection(null);
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const value = await getEzonePayConnection(getToken, merchantId);
            setConnection(value);
            setExcludedIds(value.excludedPaymentMethodIds ?? []);
        } catch (exception) {
            setError(friendlyError(exception));
        } finally {
            setLoading(false);
        }
    }, [getToken, merchantId]);

    useEffect(() => {
        void load();
    }, [load]);

    const status = useMemo(() => statusPresentation(connection), [connection]);

    async function run(
        action: string,
        operation: () => Promise<EzonePayConnection>,
        success: string,
    ): Promise<boolean> {
        setWorkingAction(action);
        setError(null);
        setNotice(null);
        try {
            const value = await operation();
            setConnection(value);
            setExcludedIds(value.excludedPaymentMethodIds ?? []);
            setNotice(success);
            refreshStatuses();
            return true;
        } catch (exception) {
            setError(friendlyError(exception));
            return false;
        } finally {
            setWorkingAction(null);
        }
    }

    async function submitConnection(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!merchantId || !apiKey.trim()) return;
        const connected = await run(
            "connect",
            () => connectEzonePay(getToken, merchantId, apiKey.trim()),
            "Ezone Pay credentials were saved and verified.",
        );
        if (connected) setApiKey("");
    }

    async function saveMethods() {
        if (!merchantId) return;
        await run(
            "settings",
            () => updateEzonePaySettings(getToken, merchantId, excludedIds),
            "Checkout payment methods were updated.",
        );
    }

    async function disconnect() {
        if (!merchantId) return;
        if (!window.confirm(t("Disconnect Ezone Pay from this store? Existing payment records will be kept."))) {
            return;
        }
        setWorkingAction("disconnect");
        setError(null);
        setNotice(null);
        try {
            await disconnectEzonePay(getToken, merchantId);
            await load();
            refreshStatuses();
            setNotice("Ezone Pay was disconnected. It is no longer shown at checkout.");
        } catch (exception) {
            setError(friendlyError(exception));
        } finally {
            setWorkingAction(null);
        }
    }

    function toggleMethod(id: number) {
        setExcludedIds((current) =>
            current.includes(id)
                ? current.filter((value) => value !== id)
                : [...current, id],
        );
    }

    return (
        <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-black/10 sm:p-8">
            <div className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
            <div className="relative space-y-7">
                <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
                    <div className="flex min-w-0 items-start gap-4">
                        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-300">
                            <WalletCards size={27} />
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-3">
                                <h2 className="text-2xl font-bold tracking-tight text-white">Ezone Pay</h2>
                                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${status.classes}`}>
                                    {connection?.checkoutReady ? <CheckCircle2 size={13} /> : <CircleAlert size={13} />}
                                    {t(status.label)}
                                </span>
                            </div>
                            <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">
                                {t("Accept hosted online payments for product totals. Delivery remains payable in cash when the order arrives.")}
                            </p>
                            <p className="mt-2 flex max-w-3xl items-start gap-2 text-xs leading-5 text-slate-500">
                                <Info className="mt-0.5 shrink-0" size={14} />
                                <span>{t("Payment processing is provided by Ezone Pay and is subject to your Ezone Pay account terms.")}</span>
                            </p>
                        </div>
                    </div>

                    {connection?.connected && (
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => merchantId && void run("verify", () => verifyEzonePayConnection(getToken, merchantId), "Ezone Pay connection verified.")}
                                disabled={workingAction !== null}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-600 disabled:opacity-50"
                            >
                                {workingAction === "verify" ? <LoaderCircle className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                                {t("Verify")}
                            </button>
                            <button
                                type="button"
                                onClick={() => void disconnect()}
                                disabled={workingAction !== null}
                                className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/15 disabled:opacity-50"
                            >
                                {workingAction === "disconnect" ? <LoaderCircle className="animate-spin" size={16} /> : <Unplug size={16} />}
                                {t("Disconnect")}
                            </button>
                        </div>
                    )}
                </div>

                {error && (
                    <div className="flex items-start gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4 text-sm text-rose-200">
                        <CircleAlert className="mt-0.5 shrink-0" size={18} />
                        <span>{t(error)}</span>
                    </div>
                )}
                {notice && (
                    <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                        <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
                        <span>{t(notice)}</span>
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/40 p-5 text-sm text-slate-400">
                        <LoaderCircle className="animate-spin" size={18} />
                        {t("Loading Ezone Pay connection...")}
                    </div>
                ) : !connection?.connected ? (
                    <form onSubmit={submitConnection} className="rounded-2xl border border-slate-800 bg-slate-950/40 p-5 sm:p-6">
                        <div className="flex items-start gap-3">
                            <KeyRound className="mt-0.5 text-cyan-300" size={20} />
                            <div>
                                <h3 className="font-semibold text-white">{t("Connect merchant account")}</h3>
                                <p className="mt-1 text-sm leading-6 text-slate-400">
                                    {t("Create an API key in the merchant's Ezone Pay dashboard with payment-link creation/view and payment-view permissions. The key is encrypted by the backend and never returned to the browser.")}
                                </p>
                            </div>
                        </div>
                        <label className="mt-5 block text-sm font-medium text-slate-300">
                            {t("Ezone Pay API key")}
                            <div className="mt-2 flex overflow-hidden rounded-xl border border-slate-700 bg-slate-950 focus-within:border-cyan-500/60">
                                <input
                                    type={showApiKey ? "text" : "password"}
                                    value={apiKey}
                                    onChange={(event) => setApiKey(event.target.value)}
                                    autoComplete="off"
                                    spellCheck={false}
                                    placeholder="epk_................."
                                    className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowApiKey((value) => !value)}
                                    className="grid w-12 place-items-center text-slate-400 hover:text-white"
                                    aria-label={showApiKey ? t("Hide API key") : t("Show API key")}
                                >
                                    {showApiKey ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                            </div>
                        </label>
                        <button
                            type="submit"
                            disabled={!apiKey.trim() || workingAction !== null}
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {workingAction === "connect" ? <LoaderCircle className="animate-spin" size={17} /> : <ShieldCheck size={17} />}
                            {t("Connect Ezone Pay")}
                        </button>
                    </form>
                ) : (
                    <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
                        <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-5 sm:p-6">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h3 className="font-semibold text-white">{t("Customer payment methods")}</h3>
                                    <p className="mt-1 text-sm leading-6 text-slate-400">
                                        {t("Disable any Ezone Pay methods that should not be offered on the hosted payment page.")}
                                    </p>
                                </div>
                                <CreditCard className="shrink-0 text-cyan-300" size={20} />
                            </div>
                            <div className="mt-5 space-y-3">
                                {connection.paymentMethods.filter((method) => method.online).map((method) => {
                                    const enabled = !excludedIds.includes(method.id);
                                    return (
                                        <label key={method.id} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                                            <span className="flex min-w-0 items-center gap-3">
                                                {method.logoUrl ? (
                                                    <img src={method.logoUrl} alt="" className="h-9 w-9 rounded-lg bg-white object-contain p-1" />
                                                ) : (
                                                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-cyan-500/10 text-cyan-300"><CreditCard size={17} /></span>
                                                )}
                                                <span className="min-w-0">
                                                    <strong className="block truncate text-sm text-white">{method.name}</strong>
                                                    <small className="text-xs text-slate-500">{method.method ?? `ID ${method.id}`}</small>
                                                </span>
                                            </span>
                                            <input
                                                type="checkbox"
                                                checked={enabled}
                                                onChange={() => toggleMethod(method.id)}
                                                className="h-4 w-4 accent-cyan-500"
                                            />
                                        </label>
                                    );
                                })}
                                {connection.paymentMethods.length === 0 && (
                                    <p className="text-sm text-slate-400">{t("No Ezone Pay payment methods were returned.")}</p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => void saveMethods()}
                                disabled={workingAction !== null}
                                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/15 disabled:opacity-50"
                            >
                                {workingAction === "settings" ? <LoaderCircle className="animate-spin" size={16} /> : <Save size={16} />}
                                {t("Save payment methods")}
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-5">
                                <h3 className="font-semibold text-white">{t("Connection details")}</h3>
                                <dl className="mt-4 space-y-3 text-sm">
                                    <div className="flex justify-between gap-4"><dt className="text-slate-500">{t("API key")}</dt><dd className="font-mono text-slate-200">{connection.apiKeyPrefix ?? "-"}…</dd></div>
                                    <div className="flex justify-between gap-4"><dt className="text-slate-500">{t("Webhook")}</dt><dd className={connection.webhookActive ? "text-emerald-300" : "text-amber-300"}>{connection.webhookActive ? t("Active") : t("Not active")}</dd></div>
                                    <div className="flex justify-between gap-4"><dt className="text-slate-500">{t("Checkout")}</dt><dd className={connection.checkoutReady ? "text-emerald-300" : "text-amber-300"}>{connection.checkoutReady ? t("Visible") : t("Hidden")}</dd></div>
                                </dl>
                                {!connection.checkoutReady && (
                                    <p className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs leading-5 text-amber-200">
                                        {t(connection.lastErrorMessage ?? "Ezone Pay remains hidden until the public HTTPS webhook is configured and active.")}
                                    </p>
                                )}
                            </div>
                            <form onSubmit={submitConnection} className="rounded-2xl border border-slate-800 bg-slate-950/40 p-5">
                                <div className="flex items-start gap-3">
                                    <KeyRound className="mt-0.5 shrink-0 text-cyan-300" size={18} />
                                    <div>
                                        <h3 className="font-semibold text-white">{t("Replace API key")}</h3>
                                        <p className="mt-1 text-xs leading-5 text-slate-400">
                                            {t("Use this when the current key expires, is revoked, or belongs to the wrong merchant account.")}
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-4 flex overflow-hidden rounded-xl border border-slate-700 bg-slate-950 focus-within:border-cyan-500/60">
                                    <input
                                        type={showApiKey ? "text" : "password"}
                                        value={apiKey}
                                        onChange={(event) => setApiKey(event.target.value)}
                                        autoComplete="off"
                                        spellCheck={false}
                                        placeholder="epk_................."
                                        className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none"
                                        aria-label={t("New Ezone Pay API key")}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowApiKey((value) => !value)}
                                        className="grid w-12 place-items-center text-slate-400 hover:text-white"
                                        aria-label={showApiKey ? t("Hide API key") : t("Show API key")}
                                    >
                                        {showApiKey ? <EyeOff size={17} /> : <Eye size={17} />}
                                    </button>
                                </div>
                                <button
                                    type="submit"
                                    disabled={!apiKey.trim() || workingAction !== null}
                                    className="mt-3 inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/15 disabled:opacity-50"
                                >
                                    {workingAction === "connect" ? <LoaderCircle className="animate-spin" size={16} /> : <ShieldCheck size={16} />}
                                    {t("Save new key")}
                                </button>
                            </form>
                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                                <button
                                    type="button"
                                    onClick={() => merchantId && void run("test", () => testEzonePayWebhook(getToken, merchantId), "Ezone Pay sent a test webhook.")}
                                    disabled={!connection.checkoutReady || workingAction !== null}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-200 hover:border-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {workingAction === "test" ? <LoaderCircle className="animate-spin" size={16} /> : <TestTube2 size={16} />}
                                    {t("Test webhook")}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!merchantId) return;
                                        setWorkingAction("reconcile");
                                        setError(null);
                                        setNotice(null);
                                        void reconcileEzonePay(getToken, merchantId)
                                            .then((result) => setNotice(t(`Reconciliation checked ${result.inspected} payment(s), confirmed ${result.paid}, expired ${result.expired}, and failed ${result.failed}.`)))
                                            .catch((exception) => setError(friendlyError(exception)))
                                            .finally(() => setWorkingAction(null));
                                    }}
                                    disabled={workingAction !== null}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-200 hover:border-slate-600 disabled:opacity-50"
                                >
                                    {workingAction === "reconcile" ? <LoaderCircle className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                                    {t("Reconcile payments")}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}

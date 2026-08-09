import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import { useAuth } from "@clerk/react";
import {
    Boxes,
    ChevronRight,
    CreditCard,
    LayoutGrid,
    Truck,
    type LucideIcon,
} from "lucide-react";
import {
    NavLink,
    Outlet,
    useLocation,
    useNavigate,
} from "react-router";

import AppLayout from "../layout/AppLayout/AppLayout";
import { useMerchant } from "../../Context/MerchantContext";
import { useI18n } from "../../i18n/I18nProvider";
import { ApiError } from "../../services/apiClient";
import {
    getDarbAssabilConnection,
} from "../../services/darbAssabilApi";
import {
    getErpNextConnection,
} from "../../services/erpNextApi";
import {
    getEzonePayConnection,
} from "../../services/ezonePayApi";

export type IntegrationKey =
    | "ezone-pay"
    | "darb-assabil"
    | "erpnext";

export type IntegrationState =
    | "connected"
    | "attention"
    | "disconnected"
    | "loading";

export interface IntegrationStatus {
    state: IntegrationState;
    label: string;
}

export interface IntegrationDefinition {
    key: IntegrationKey;
    name: string;
    category: "Payments" | "Shipping" | "Business systems";
    description: string;
    path: string;
    icon: LucideIcon;
    iconClasses: string;
}

export const integrationDefinitions: IntegrationDefinition[] = [
    {
        key: "ezone-pay",
        name: "Ezone Pay",
        category: "Payments",
        description: "Accept online payments for product totals.",
        path: "/merchant/integrations/ezone-pay",
        icon: CreditCard,
        iconClasses:
            "border-cyan-500/20 bg-cyan-500/10 text-cyan-300",
    },
    {
        key: "darb-assabil",
        name: "Darb Assabil",
        category: "Shipping",
        description: "Delivery quotes, pickup settings and fulfilment.",
        path: "/merchant/integrations/darb-assabil",
        icon: Truck,
        iconClasses:
            "border-amber-500/20 bg-amber-500/10 text-amber-300",
    },
    {
        key: "erpnext",
        name: "ERPNext",
        category: "Business systems",
        description: "Sync products, inventory and orders.",
        path: "/merchant/integrations/erpnext",
        icon: Boxes,
        iconClasses:
            "border-violet-500/20 bg-violet-500/10 text-violet-300",
    },
];

interface IntegrationsContextValue {
    statuses: Record<IntegrationKey, IntegrationStatus>;
    refreshStatuses: () => void;
}

const IntegrationsContext =
    createContext<IntegrationsContextValue | null>(null);

const initialStatuses: Record<IntegrationKey, IntegrationStatus> = {
    "ezone-pay": { state: "loading", label: "Checking" },
    "darb-assabil": { state: "loading", label: "Checking" },
    erpnext: { state: "loading", label: "Checking" },
};

function disconnectedStatus(): IntegrationStatus {
    return {
        state: "disconnected",
        label: "Not connected",
    };
}

function unknownErrorStatus(): IntegrationStatus {
    return {
        state: "attention",
        label: "Needs attention",
    };
}

function isNotFound(exception: unknown): boolean {
    return exception instanceof ApiError && exception.status === 404;
}

function StatusDot({
    status,
}: {
    status: IntegrationStatus;
}) {
    const classes = {
        connected: "bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.12)]",
        attention: "bg-amber-400 shadow-[0_0_0_3px_rgba(251,191,36,0.12)]",
        disconnected: "bg-slate-600",
        loading: "animate-pulse bg-slate-500",
    }[status.state];

    return (
        <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${classes}`}
        />
    );
}

function IntegrationSidebar({
    statuses,
}: {
    statuses: Record<IntegrationKey, IntegrationStatus>;
}) {
    const { t } = useI18n();
    const location = useLocation();
    const navigate = useNavigate();

    const grouped = useMemo(() => {
        return ["Payments", "Shipping", "Business systems"].map(
            (category) => ({
                category,
                items: integrationDefinitions.filter(
                    (item) => item.category === category,
                ),
            }),
        );
    }, []);

    const selectedPath = location.pathname.startsWith(
        "/merchant/integrations/ezone-pay",
    )
        ? "/merchant/integrations/ezone-pay"
        : location.pathname.startsWith(
                "/merchant/integrations/darb-assabil",
            )
          ? "/merchant/integrations/darb-assabil"
          : location.pathname.startsWith(
                  "/merchant/integrations/erpnext",
              )
            ? "/merchant/integrations/erpnext"
            : "/merchant/integrations";

    return (
        <>
            <div className="lg:hidden">
                <label className="block">
                    <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        {t("Integration")}
                    </span>
                    <select
                        value={selectedPath}
                        onChange={(event) => navigate(event.target.value)}
                        className="h-12 w-full rounded-xl border border-slate-800 bg-slate-900 px-4 text-sm font-semibold text-white outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                    >
                        <option value="/merchant/integrations">
                            {t("Overview")}
                        </option>
                        {integrationDefinitions.map((item) => (
                            <option key={item.key} value={item.path}>
                                {item.name} · {t(statuses[item.key].label)}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <aside className="hidden lg:block">
                <div className="sticky top-24 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl shadow-black/10">
                    <div className="border-b border-slate-800 p-3">
                        <NavLink
                            end
                            to="/merchant/integrations"
                            className={({ isActive }) => [
                                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition",
                                isActive
                                    ? "bg-violet-500/12 text-white"
                                    : "text-slate-400 hover:bg-slate-800/80 hover:text-white",
                            ].join(" ")}
                        >
                            <LayoutGrid size={18} />
                            <span className="flex-1">{t("Overview")}</span>
                            <ChevronRight size={15} className="text-slate-600 rtl:rotate-180" />
                        </NavLink>
                    </div>

                    <nav className="space-y-5 p-3">
                        {grouped.map(({ category, items }) => (
                            <div key={category}>
                                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-600">
                                    {t(category)}
                                </p>
                                <div className="space-y-1">
                                    {items.map((item) => {
                                        const Icon = item.icon;
                                        const status = statuses[item.key];

                                        return (
                                            <NavLink
                                                key={item.key}
                                                to={item.path}
                                                className={({ isActive }) => [
                                                    "group flex items-center gap-3 rounded-xl border px-3 py-3 transition",
                                                    isActive
                                                        ? "border-slate-700 bg-slate-800/85"
                                                        : "border-transparent text-slate-400 hover:border-slate-800 hover:bg-slate-900 hover:text-white",
                                                ].join(" ")}
                                            >
                                                <span
                                                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${item.iconClasses}`}
                                                >
                                                    <Icon size={17} />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-sm font-semibold text-white">
                                                        {item.name}
                                                    </span>
                                                    <span className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                                                        <StatusDot status={status} />
                                                        <span>{t(status.label)}</span>
                                                    </span>
                                                </span>
                                                <ChevronRight
                                                    size={15}
                                                    className="shrink-0 text-slate-700 transition group-hover:text-slate-500 rtl:rotate-180"
                                                />
                                            </NavLink>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </nav>
                </div>
            </aside>
        </>
    );
}

export function useIntegrationStatuses(): IntegrationsContextValue {
    const value = useContext(IntegrationsContext);
    if (!value) {
        throw new Error(
            "useIntegrationStatuses must be used inside IntegrationsWorkspaceLayout",
        );
    }
    return value;
}

export default function IntegrationsWorkspaceLayout({
    children,
}: {
    children?: ReactNode;
}) {
    const { getToken } = useAuth();
    const { activeMerchant } = useMerchant();
    const { t } = useI18n();
    const [statuses, setStatuses] =
        useState<Record<IntegrationKey, IntegrationStatus>>(initialStatuses);
    const [refreshVersion, setRefreshVersion] = useState(0);

    const merchantId = activeMerchant?.id;

    useEffect(() => {
        if (!merchantId) {
            setStatuses({
                "ezone-pay": disconnectedStatus(),
                "darb-assabil": disconnectedStatus(),
                erpnext: disconnectedStatus(),
            });
            return;
        }

        let cancelled = false;

        const update = (
            key: IntegrationKey,
            status: IntegrationStatus,
        ) => {
            if (cancelled) return;
            setStatuses((current) => ({
                ...current,
                [key]: status,
            }));
        };

        void getEzonePayConnection(getToken, merchantId)
            .then((connection) => {
                if (!connection.connected) {
                    update("ezone-pay", disconnectedStatus());
                    return;
                }
                update("ezone-pay", {
                    state: connection.checkoutReady
                        ? "connected"
                        : "attention",
                    label: connection.checkoutReady
                        ? "Connected"
                        : "Needs attention",
                });
            })
            .catch((exception: unknown) => {
                update(
                    "ezone-pay",
                    isNotFound(exception)
                        ? disconnectedStatus()
                        : unknownErrorStatus(),
                );
            });

        void getDarbAssabilConnection(getToken, merchantId)
            .then((connection) => {
                update("darb-assabil", {
                    state:
                        connection.status === "Connected"
                            ? "connected"
                            : "attention",
                    label:
                        connection.status === "Connected"
                            ? "Connected"
                            : "Needs attention",
                });
            })
            .catch((exception: unknown) => {
                update(
                    "darb-assabil",
                    isNotFound(exception)
                        ? disconnectedStatus()
                        : unknownErrorStatus(),
                );
            });

        void getErpNextConnection(getToken, merchantId)
            .then((connection) => {
                update("erpnext", {
                    state:
                        connection.status === "Connected"
                            ? "connected"
                            : "attention",
                    label:
                        connection.status === "Connected"
                            ? "Connected"
                            : connection.status === "ReauthenticationRequired"
                              ? "Reconnect required"
                              : "Needs attention",
                });
            })
            .catch((exception: unknown) => {
                update(
                    "erpnext",
                    isNotFound(exception)
                        ? disconnectedStatus()
                        : unknownErrorStatus(),
                );
            });

        return () => {
            cancelled = true;
        };
    }, [getToken, merchantId, refreshVersion]);

    const contextValue = useMemo<IntegrationsContextValue>(
        () => ({
            statuses,
            refreshStatuses: () =>
                setRefreshVersion((current) => current + 1),
        }),
        [statuses],
    );

    if (!activeMerchant) {
        return null;
    }

    return (
        <AppLayout
            title={t("Integrations")}
            subtitle={t("Connect the tools that run your business")}
            contentMode="workspace"
        >
            <IntegrationsContext.Provider value={contextValue}>
                <main className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                    <div className="mx-auto grid w-full max-w-[1500px] gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-7">
                        <IntegrationSidebar statuses={statuses} />
                        <div className="min-w-0">
                            {children ?? <Outlet />}
                        </div>
                    </div>
                </main>
            </IntegrationsContext.Provider>
        </AppLayout>
    );
}

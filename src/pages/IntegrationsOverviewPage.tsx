import {
    ArrowRight,
    CheckCircle2,
    CircleAlert,
    PlugZap,
} from "lucide-react";
import { Link } from "react-router";

import {
    integrationDefinitions,
    useIntegrationStatuses,
    type IntegrationDefinition,
} from "../Components/integrations/IntegrationsWorkspaceLayout";
import { useI18n } from "../i18n/I18nProvider";

function StatusBadge({
    state,
    label,
}: {
    state: "connected" | "attention" | "disconnected" | "loading";
    label: string;
}) {
    const { t } = useI18n();
    const classes = {
        connected:
            "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
        attention:
            "border-amber-500/25 bg-amber-500/10 text-amber-300",
        disconnected:
            "border-slate-700 bg-slate-800/70 text-slate-400",
        loading:
            "border-slate-700 bg-slate-800/70 text-slate-400",
    }[state];

    const Icon = state === "connected"
        ? CheckCircle2
        : state === "attention"
          ? CircleAlert
          : null;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${classes}`}
        >
            {Icon && <Icon size={13} />}
            {t(label)}
        </span>
    );
}

function IntegrationCard({
    integration,
}: {
    integration: IntegrationDefinition;
}) {
    const { t } = useI18n();
    const { statuses } = useIntegrationStatuses();
    const status = statuses[integration.key];
    const Icon = integration.icon;

    return (
        <Link
            to={integration.path}
            className="group flex min-h-40 flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/65 p-5 transition hover:-translate-y-0.5 hover:border-slate-700 hover:bg-slate-900 hover:shadow-xl hover:shadow-black/15"
        >
            <div className="flex items-start justify-between gap-4">
                <span
                    className={`grid h-11 w-11 place-items-center rounded-xl border ${integration.iconClasses}`}
                >
                    <Icon size={21} />
                </span>
                <StatusBadge state={status.state} label={status.label} />
            </div>

            <div className="mt-6">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h3 className="text-base font-bold text-white">
                            {integration.name}
                        </h3>
                        <p className="mt-1.5 max-w-md text-sm leading-6 text-slate-500">
                            {t(integration.description)}
                        </p>
                    </div>
                    <ArrowRight
                        size={18}
                        className="shrink-0 text-slate-600 transition group-hover:translate-x-1 group-hover:text-slate-300 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                    />
                </div>
            </div>
        </Link>
    );
}

export default function IntegrationsOverviewPage() {
    const { t } = useI18n();
    const categories = [
        "Payments",
        "Shipping",
        "Business systems",
    ] as const;

    return (
        <div className="space-y-7">
            <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8">
                <div className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />
                <div className="relative flex items-start gap-4">
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-violet-500/20 bg-violet-500/10 text-violet-300">
                        <PlugZap size={27} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-white">
                            {t("Integrations")}
                        </h1>
                        <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">
                            {t("Connect payments, delivery and business systems without crowding your daily workspace. Open an integration to manage its connection and settings.")}
                        </p>
                    </div>
                </div>
            </section>

            {categories.map((category) => {
                const integrations = integrationDefinitions.filter(
                    (item) => item.category === category,
                );

                return (
                    <section key={category}>
                        <div className="mb-3 flex items-center justify-between gap-3 px-1">
                            <div>
                                <h2 className="text-sm font-bold text-white">
                                    {t(category)}
                                </h2>
                                <p className="mt-1 text-xs text-slate-600">
                                    {category === "Payments"
                                        ? t("Payment providers available to your storefront.")
                                        : category === "Shipping"
                                          ? t("Delivery providers and fulfilment connections.")
                                          : t("Systems used to manage products, inventory and operations.")}
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 xl:grid-cols-2">
                            {integrations.map((integration) => (
                                <IntegrationCard
                                    key={integration.key}
                                    integration={integration}
                                />
                            ))}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}

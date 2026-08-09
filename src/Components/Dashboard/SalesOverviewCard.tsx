import {
    BarChart3,
    ShoppingBag,
    TrendingUp,
    WalletCards,
} from "lucide-react";

import {
    useMemo,
    useState,
} from "react";

import {
    useI18n,
} from "../../i18n/I18nProvider";

import {
    type DailyPerformancePoint,
} from "../../services/dashboardApi";

type PerformanceMode =
    | "revenue"
    | "orders"
    | "profit";

interface SalesOverviewCardProps {
    currencyCode: string;
    days: number;
    data: DailyPerformancePoint[];
}

function money(
    value: number,
    currencyCode: string,
    compact = false,
): string {
    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: currencyCode,
            notation: compact ? "compact" : "standard",
            maximumFractionDigits: compact ? 1 : 2,
        }).format(value);
    } catch {
        return `${currencyCode} ${value.toFixed(2)}`;
    }
}

function dateLabel(value: string): string {
    return new Date(`${value}T00:00:00Z`).toLocaleDateString(
        "en-US",
        {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
        },
    );
}

export default function SalesOverviewCard({
    currencyCode,
    days,
    data,
}: SalesOverviewCardProps) {
    const {
        t,
    } = useI18n();
    const [mode, setMode] =
        useState<PerformanceMode>("revenue");
    const [activeIndex, setActiveIndex] =
        useState<number | null>(null);

    const chartWidth = 820;
    const chartHeight = 280;
    const margin = {
        top: 28,
        right: 28,
        bottom: 44,
        left: 74,
    };
    const graphWidth =
        chartWidth - margin.left - margin.right;
    const graphHeight =
        chartHeight - margin.top - margin.bottom;

    const modeConfiguration = {
        revenue: {
            label: t("Revenue"),
            icon: WalletCards,
            value: (point: DailyPerformancePoint) =>
                Number.isFinite(
                    Number(point.revenue),
                )
                    ? Number(point.revenue)
                    : 0,
            format: (value: number, compact = false) =>
                money(value, currencyCode, compact),
        },
        orders: {
            label: t("Orders"),
            icon: ShoppingBag,
            value: (point: DailyPerformancePoint) =>
                Number.isFinite(
                    Number(point.orderCount),
                )
                    ? Number(point.orderCount)
                    : 0,
            format: (value: number) =>
                Math.round(value).toLocaleString(),
        },
        profit: {
            label: t("Gross profit"),
            icon: TrendingUp,
            value: (point: DailyPerformancePoint) =>
                Number.isFinite(
                    Number(point.grossProfit),
                )
                    ? Number(point.grossProfit)
                    : 0,
            format: (value: number, compact = false) =>
                money(value, currencyCode, compact),
        },
    } satisfies Record<
        PerformanceMode,
        {
            label: string;
            icon: typeof WalletCards;
            value: (point: DailyPerformancePoint) => number;
            format: (value: number, compact?: boolean) => string;
        }
    >;

    const configuration = modeConfiguration[mode];
    const values = useMemo(
        () => data.map(configuration.value),
        [configuration, data],
    );
    const total = values.reduce(
        (sum, value) => sum + value,
        0,
    );
    const average = data.length > 0
        ? total / data.length
        : 0;
    const maximum = Math.max(...values, 0);
    const graphMaximum = maximum > 0
        ? maximum * 1.18
        : 1;

    const points = values.map((value, index) => {
        const denominator = Math.max(values.length - 1, 1);
        return {
            x:
                margin.left +
                (index / denominator) * graphWidth,
            y:
                margin.top +
                graphHeight -
                (value / graphMaximum) * graphHeight,
            value,
        };
    });

    const linePath = points
        .map(
            (point, index) =>
                `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`,
        )
        .join(" ");
    const areaPath = points.length
        ? `${linePath} L ${points.at(-1)?.x ?? margin.left} ${margin.top + graphHeight} L ${points[0]?.x ?? margin.left} ${margin.top + graphHeight} Z`
        : "";

    const ticks = Array.from(
        { length: 5 },
        (_, index) =>
            graphMaximum -
            (index / 4) * graphMaximum,
    );
    const labelStep = Math.max(
        1,
        Math.ceil(data.length / 7),
    );
    const ActiveIcon = configuration.icon;

    return (
        <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <header className="flex flex-col gap-3 border-b border-slate-800 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                    <div className="flex items-center gap-2">
                        <h2 className="font-semibold text-white">
                            {t("Sales performance")}
                        </h2>
                        <span className="rounded-md border border-[#D98A16]/35 bg-[#D98A16]/10 px-2 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-[#F6C36E]">
                            {days} {t("days")}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                        {t("Compare revenue, orders and gross profit over time.")}
                    </p>
                </div>

                <div className="grid w-full grid-cols-3 rounded-xl border border-slate-800 bg-slate-950/45 p-1 sm:flex sm:w-auto">
                    {(
                        Object.keys(
                            modeConfiguration,
                        ) as PerformanceMode[]
                    ).map((option) => {
                        const OptionIcon =
                            modeConfiguration[option].icon;

                        return (
                            <button
                                key={option}
                                type="button"
                                onClick={() => setMode(option)}
                                aria-label={modeConfiguration[option].label}
                                title={modeConfiguration[option].label}
                                className={[
                                    "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition",
                                    mode === option
                                    ? "bg-[#D98A16] text-[#0B1F33]"
                                    : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-200",
                                ].join(" ")}
                            >
                                <OptionIcon size={14} />
                                <span className="hidden sm:inline">
                                    {modeConfiguration[option].label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </header>

            <div className="grid gap-3 px-5 pt-5 sm:grid-cols-2 sm:px-6">
                <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-950/35 px-4 py-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">
                        {t("Period total")}
                    </p>
                    <p className="mt-1 truncate whitespace-nowrap text-[clamp(1.25rem,7vw,1.5rem)] font-bold tabular-nums text-white">
                        {configuration.format(total)}
                    </p>
                </div>
                <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-950/35 px-4 py-3 sm:text-end">
                    <p className="text-xs text-slate-500">
                        {t("Daily average")}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-slate-200">
                        <ActiveIcon size={15} strokeWidth={1.8} className="text-[#F6C36E]" />
                        {configuration.format(average)}
                    </p>
                </div>
            </div>

            <div className="relative mx-4 mb-5 mt-5 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/55 sm:mx-6 sm:mb-6">
                <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="h-[220px] w-full sm:h-[280px]"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label={t("Dashboard performance chart")}
                    onMouseLeave={() => setActiveIndex(null)}
                >
                    {ticks.map((tick, index) => {
                        const y =
                            margin.top +
                            (index / 4) * graphHeight;

                        return (
                            <g key={`${tick}-${index}`}>
                                <line
                                    x1={margin.left}
                                    y1={y}
                                    x2={chartWidth - margin.right}
                                    y2={y}
                                    stroke="#1e293b"
                                    strokeDasharray="4 7"
                                />
                                <text
                                    x={margin.left - 14}
                                    y={y + 4}
                                    textAnchor="end"
                                    fill="#64748b"
                                    fontSize="11"
                                >
                                    {configuration.format(
                                        tick,
                                        true,
                                    )}
                                </text>
                            </g>
                        );
                    })}

                    {maximum > 0 && (
                        <>
                            <path
                                d={areaPath}
                                fill="#D98A16"
                                fillOpacity="0.12"
                            />
                            <path
                                d={linePath}
                                fill="none"
                                stroke="#D98A16"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </>
                    )}

                    {points.map((point, index) => {
                        const hitWidth =
                            graphWidth /
                            Math.max(points.length, 1);
                        const active = activeIndex === index;

                        return (
                            <g key={`${data[index]?.date}-${index}`}>
                                <rect
                                    x={point.x - hitWidth / 2}
                                    y={margin.top}
                                    width={hitWidth}
                                    height={graphHeight}
                                    fill="transparent"
                                    onMouseEnter={() =>
                                        setActiveIndex(index)
                                    }
                                />
                                {maximum > 0 && (
                                    <circle
                                        cx={point.x}
                                        cy={point.y}
                                        r={active ? 6 : 4}
                                        fill="#0f172a"
                                        stroke="#D98A16"
                                        strokeWidth="3"
                                    />
                                )}
                                {(index % labelStep === 0 ||
                                    index === data.length - 1) && (
                                    <text
                                        x={point.x}
                                        y={chartHeight - 15}
                                        textAnchor="middle"
                                        fill="#64748b"
                                        fontSize="11"
                                    >
                                        {data[index]
                                            ? dateLabel(data[index].date)
                                            : ""}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                </svg>

                {activeIndex !== null &&
                    data[activeIndex] && (
                        <div
                            className="pointer-events-none absolute top-4 rounded-xl border border-[#D98A16]/45 bg-[#0B1F33] px-3 py-2 shadow-xl"
                            style={{
                                left: `${Math.min(
                                    82,
                                    Math.max(
                                        4,
                                        ((points[activeIndex]?.x ?? 0) /
                                            chartWidth) *
                                            100,
                                    ),
                                )}%`,
                                transform: "translateX(-50%)",
                            }}
                        >
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                {dateLabel(data[activeIndex].date)}
                            </p>
                            <p className="mt-1 text-sm font-bold text-white">
                                {configuration.format(
                                    points[activeIndex]?.value ?? 0,
                                )}
                            </p>
                        </div>
                    )}

                {maximum === 0 && (
                    <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                        <div>
                            <BarChart3
                                size={24}
                                className="mx-auto text-slate-700"
                            />
                            <p className="mt-2 text-sm font-medium text-slate-500">
                                {t("No activity in this period")}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </article>
    );
}

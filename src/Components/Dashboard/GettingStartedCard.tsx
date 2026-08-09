import {
    CheckCircle2,
    Circle,
    LoaderCircle,
    Package,
} from "lucide-react";

import {
    Link,
} from "react-router";

interface GettingStartedCardProps {
    productCount: number | null;
    productCountError?: string | null;
}

interface SetupStep {
    title: string;
    description: string;
    completed: boolean;
    loading?: boolean;
}

export default function GettingStartedCard({
    productCount,
    productCountError = null,
}: GettingStartedCardProps) {
    const productCountLoading =
        productCount === null &&
        !productCountError;

    const hasProducts =
        productCount !== null &&
        productCount > 0;

    const steps: SetupStep[] = [
        {
            title: "Create your store profile",
            description:
                "Store information and regional settings are complete.",
            completed: true,
        },
        {
            title: "Add your first product",
            description: productCountError
                ? "The product status could not be checked."
                : productCountLoading
                  ? "Checking your product catalog..."
                  : hasProducts
                    ? productCount === 1
                        ? "Your first product has been added."
                        : `${productCount} products have been added to your catalog.`
                    : "Create a product with a price, stock and description.",
            completed: hasProducts,
            loading: productCountLoading,
        },
        {
            title: "Configure payments",
            description:
                "Connect a payment provider before accepting orders.",
            completed: false,
        },
        {
            title: "Publish your storefront",
            description:
                "Your website will be configured later.",
            completed: false,
        },
    ];

    const completedSteps =
        steps.filter(
            (step) => step.completed,
        ).length;

    return (
        <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h2 className="font-semibold text-white">
                        Getting started
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Complete these steps before
                        launching your store.
                    </p>
                </div>

                <span className="shrink-0 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-400">
                    {completedSteps}/{steps.length}
                </span>
            </div>

            <div className="mt-6 space-y-3">
                {steps.map(
                    (step, index) => (
                        <div
                            key={step.title}
                            className={[
                                "flex items-start gap-3 rounded-xl border p-3.5 transition",
                                step.completed
                                    ? "border-emerald-500/15 bg-emerald-500/[0.04]"
                                    : "border-slate-800 bg-slate-950/40",
                            ].join(" ")}
                        >
                            <div
                                className={[
                                    "mt-0.5 shrink-0",
                                    step.completed
                                        ? "text-emerald-300"
                                        : step.loading
                                          ? "text-violet-300"
                                          : "text-slate-600",
                                ].join(" ")}
                            >
                                {step.completed ? (
                                    <CheckCircle2
                                        size={19}
                                    />
                                ) : step.loading ? (
                                    <LoaderCircle
                                        size={19}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Circle
                                        size={19}
                                    />
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p
                                    className={[
                                        "text-sm font-medium",
                                        step.completed
                                            ? "text-slate-400 line-through"
                                            : "text-white",
                                    ].join(" ")}
                                >
                                    {step.title}
                                </p>

                                <p className="mt-1 text-xs leading-5 text-slate-500">
                                    {step.description}
                                </p>
                            </div>

                            <span className="shrink-0 text-xs text-slate-600">
                                {index + 1}/
                                {steps.length}
                            </span>
                        </div>
                    ),
                )}
            </div>

            {!productCountLoading &&
                !hasProducts && (
                    <Link
                        to="/products"
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 py-3 text-sm font-semibold text-violet-300 transition hover:bg-violet-500/15"
                    >
                        <Package size={17} />
                        Add your first product
                    </Link>
                )}

            {hasProducts && (
                <Link
                    to="/products"
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/15"
                >
                    <CheckCircle2 size={17} />
                    View your products
                </Link>
            )}

            {productCountLoading && (
                <div className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950/40 py-3 text-sm font-medium text-slate-500">
                    <LoaderCircle
                        size={17}
                        className="animate-spin"
                    />
                    Checking setup progress...
                </div>
            )}
        </article>
    );
}
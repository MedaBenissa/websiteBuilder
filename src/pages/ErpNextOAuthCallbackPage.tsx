import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    useAuth,
} from "@clerk/react";

import {
    CheckCircle2,
    CircleAlert,
    LoaderCircle,
    ShieldCheck,
} from "lucide-react";

import {
    useNavigate,
    useSearchParams,
} from "react-router";

import AppLayout from "../Components/layout/AppLayout/AppLayout";
import {
    useMerchant,
} from "../Context/MerchantContext";
import {
    clearRememberedOAuthMerchant,
    completeErpNextOAuth,
    readRememberedOAuthMerchant,
} from "../services/erpNextApi";

type CallbackStatus =
    | "working"
    | "success"
    | "error";

export default function ErpNextOAuthCallbackPage() {
    const { getToken } = useAuth();
    const { activeMerchant } = useMerchant();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const startedRef = useRef(false);

    const [status, setStatus] =
        useState<CallbackStatus>("working");
    const [message, setMessage] =
        useState(
            "Verifying the secure ERPNext connection...",
        );

    useEffect(() => {
        if (startedRef.current) {
            return;
        }
        startedRef.current = true;

        const oauthError =
            searchParams.get("error");
        const state = searchParams.get("state");
        const code = searchParams.get("code");

        window.history.replaceState(
            window.history.state,
            "",
            window.location.pathname,
        );

        if (oauthError) {
            setStatus("error");
            setMessage(
                oauthError === "access_denied"
                    ? "ERPNext access was not approved. Nothing was connected."
                    : "ERPNext could not complete the authorization request.",
            );
            return;
        }

        const merchantId =
            readRememberedOAuthMerchant() ??
            activeMerchant?.id ??
            null;

        if (
            !merchantId ||
            !state ||
            !code ||
            state.length > 512 ||
            code.length > 2048
        ) {
            setStatus("error");
            setMessage(
                "This ERPNext connection request is incomplete or has expired. Start the connection again.",
            );
            return;
        }

        void completeErpNextOAuth(
            getToken,
            merchantId,
            state,
            code,
        )
            .then(() => {
                clearRememberedOAuthMerchant();
                setStatus("success");
                setMessage(
                    "ERPNext was connected successfully. Redirecting to integrations...",
                );
                window.setTimeout(() => {
                    navigate(
                        "/merchant/integrations/erpnext?connected=erpnext",
                        { replace: true },
                    );
                }, 700);
            })
            .catch((exception: unknown) => {
                clearRememberedOAuthMerchant();
                setStatus("error");
                setMessage(
                    exception instanceof Error
                        ? exception.message
                        : "Could not complete the ERPNext connection.",
                );
            });
    }, [
        activeMerchant?.id,
        getToken,
        navigate,
        searchParams,
    ]);

    const Icon =
        status === "working"
            ? LoaderCircle
            : status === "success"
              ? CheckCircle2
              : CircleAlert;

    return (
        <AppLayout
            title="ERPNext connection"
            subtitle="Secure account authorization"
            contentMode="workspace"
        >
            <main className="grid min-h-[calc(100dvh-5rem)] place-items-center px-4 py-10">
                <section className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl shadow-black/25">
                    <div className="border-b border-slate-800 bg-gradient-to-br from-violet-500/10 via-transparent to-emerald-500/5 px-7 py-8 text-center">
                        <div
                            className={[
                                "mx-auto grid h-16 w-16 place-items-center rounded-2xl border",
                                status === "error"
                                    ? "border-rose-500/20 bg-rose-500/10 text-rose-300"
                                    : status ===
                                        "success"
                                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                                      : "border-violet-500/20 bg-violet-500/10 text-violet-300",
                            ].join(" ")}
                        >
                            <Icon
                                size={28}
                                className={
                                    status === "working"
                                        ? "animate-spin"
                                        : ""
                                }
                            />
                        </div>

                        <h1 className="mt-5 text-xl font-bold text-white">
                            {status === "working"
                                ? "Connecting ERPNext"
                                : status === "success"
                                  ? "Connection complete"
                                  : "Connection was not completed"}
                        </h1>
                        <p
                            role={
                                status === "error"
                                    ? "alert"
                                    : "status"
                            }
                            className="mt-3 text-sm leading-7 text-slate-400"
                        >
                            {message}
                        </p>
                    </div>

                    <div className="px-7 py-6">
                        <div className="flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                            <ShieldCheck
                                size={19}
                                className="mt-0.5 shrink-0 text-emerald-300"
                            />
                            <p className="text-xs leading-6 text-slate-500">
                                Your ERPNext password stays with ERPNext. Only encrypted authorization tokens are stored by the platform.
                            </p>
                        </div>

                        {status === "error" && (
                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/merchant/integrations/erpnext",
                                        { replace: true },
                                    )
                                }
                                className="mt-5 min-h-11 w-full rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition hover:bg-violet-500"
                            >
                                Back to integrations
                            </button>
                        )}
                    </div>
                </section>
            </main>
        </AppLayout>
    );
}

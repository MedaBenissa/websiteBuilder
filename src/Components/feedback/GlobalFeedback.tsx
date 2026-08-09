import {
    AlertCircle,
    CheckCircle2,
    Info,
    X,
} from "lucide-react";
import {
    useEffect,
    useRef,
    useState,
} from "react";

export type FeedbackKind = "success" | "error" | "info";

export interface FeedbackMessage {
    title: string;
    message?: string;
    kind?: FeedbackKind;
}

interface Toast extends Required<FeedbackMessage> {
    id: number;
}

const EVENT_NAME = "platform:feedback";

function fallbackMessage(kind: FeedbackKind): string {
    const arabic = document.documentElement.lang === "ar";
    if (kind === "error") {
        return arabic
            ? "تعذر إكمال العملية. يرجى المحاولة مرة أخرى."
            : "We could not complete that action. Please try again.";
    }
    return arabic ? "تمت العملية بنجاح." : "Done successfully.";
}

export function showFeedback(message: FeedbackMessage): void {
    window.dispatchEvent(new CustomEvent<FeedbackMessage>(EVENT_NAME, {
        detail: message,
    }));
}

function Icon({ kind }: { kind: FeedbackKind }) {
    if (kind === "success") return <CheckCircle2 size={20} />;
    if (kind === "error") return <AlertCircle size={20} />;
    return <Info size={20} />;
}

export default function GlobalFeedback() {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const sequence = useRef(0);

    useEffect(() => {
        function onFeedback(event: Event) {
            const detail = (event as CustomEvent<FeedbackMessage>).detail;
            const kind = detail?.kind ?? "info";
            const toast: Toast = {
                id: ++sequence.current,
                kind,
                title: detail?.title || fallbackMessage(kind),
                message: detail?.message || "",
            };
            setToasts(current => [...current.slice(-3), toast]);
            window.setTimeout(() => {
                setToasts(current => current.filter(item => item.id !== toast.id));
            }, kind === "error" ? 7000 : 4500);
        }

        window.addEventListener(EVENT_NAME, onFeedback);

        // Promise rejections from a future page must never dump a raw API body
        // into the customer-facing UI (or browser console). API failures already
        // publish a precise safe message; unknown failures get a generic one.
        function onUnhandledRejection(event: PromiseRejectionEvent) {
            event.preventDefault();
            const arabic = document.documentElement.lang === "ar";
            showFeedback({
                kind: "error",
                title: arabic ? "تعذر إكمال العملية" : "Could not complete action",
                message: fallbackMessage("error"),
            });
        }

        window.addEventListener("unhandledrejection", onUnhandledRejection);
        return () => {
            window.removeEventListener(EVENT_NAME, onFeedback);
            window.removeEventListener("unhandledrejection", onUnhandledRejection);
        };
    }, []);

    if (!toasts.length) return null;

    return (
        <div className="platform-feedback" aria-live="polite" aria-atomic="false">
            {toasts.map(toast => (
                <div
                    key={toast.id}
                    className={`platform-feedback__toast platform-feedback__toast--${toast.kind}`}
                    role={toast.kind === "error" ? "alert" : "status"}
                >
                    <Icon kind={toast.kind} />
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold">{toast.title}</p>
                        {toast.message && <p className="mt-0.5 text-sm opacity-80">{toast.message}</p>}
                    </div>
                    <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setToasts(current => current.filter(item => item.id !== toast.id))}
                        className="rounded-lg p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100"
                    >
                        <X size={17} />
                    </button>
                </div>
            ))}
        </div>
    );
}

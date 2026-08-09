import {
    AlertTriangle,
    CheckCircle2,
    Info,
    X,
} from "lucide-react";

import {
    createPortal,
} from "react-dom";

export type StorefrontToastKind =
    | "success"
    | "warning"
    | "info";

export interface StorefrontToast {
    id: string;
    kind: StorefrontToastKind;
    title: string;
    message?: string;
}

interface StorefrontToastViewportProps {
    toasts: readonly StorefrontToast[];
    overlayRoot?: HTMLElement | null;
    onDismiss: (toastId: string) => void;
}

function ToastIcon({
    kind,
}: {
    kind: StorefrontToastKind;
}) {
    if (kind === "success") {
        return <CheckCircle2 size={20} />;
    }

    if (kind === "warning") {
        return <AlertTriangle size={20} />;
    }

    return <Info size={20} />;
}

export default function StorefrontToastViewport({
    toasts,
    overlayRoot = null,
    onDismiss,
}: StorefrontToastViewportProps) {
    if (toasts.length === 0) {
        return null;
    }

    const viewport = (
        <div
            className={[
                "sf-toast-viewport",
                overlayRoot
                    ? "sf-toast-viewport--embedded"
                    : "",
            ].join(" ")}
            aria-live="polite"
            aria-atomic="false"
        >
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    className={[
                        "sf-toast",
                        `sf-toast--${toast.kind}`,
                    ].join(" ")}
                    role={
                        toast.kind === "warning"
                            ? "alert"
                            : "status"
                    }
                >
                    <span className="sf-toast__icon">
                        <ToastIcon kind={toast.kind} />
                    </span>

                    <div className="sf-toast__content">
                        <strong>{toast.title}</strong>

                        {toast.message && (
                            <p>{toast.message}</p>
                        )}
                    </div>

                    <button
                        type="button"
                        className="sf-toast__close"
                        aria-label="Dismiss notification"
                        onClick={() =>
                            onDismiss(toast.id)
                        }
                    >
                        <X size={16} />
                    </button>
                </div>
            ))}
        </div>
    );

    return overlayRoot
        ? createPortal(viewport, overlayRoot)
        : viewport;
}
import {
    LoaderCircle,
    Truck,
    Unplug,
    X,
} from "lucide-react";

interface DisconnectDarbAssabilModalProps {
    open: boolean;
    disconnecting: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}

export default function DisconnectDarbAssabilModal({
    open,
    disconnecting,
    onCancel,
    onConfirm,
}: DisconnectDarbAssabilModalProps) {
    if (!open) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
            role="presentation"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !disconnecting
                ) {
                    onCancel();
                }
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="disconnect-darb-assabil-title"
                className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-700 bg-[#0b0f1a] shadow-2xl shadow-black/50"
            >
                <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-5">
                    <div className="flex min-w-0 gap-3">
                        <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-500/10 text-rose-300">
                            <Truck size={20} />
                            <Unplug
                                size={12}
                                className="absolute -bottom-1 -end-1 rounded-full bg-[#0b0f1a] p-0.5"
                            />
                        </div>

                        <div>
                            <h2
                                id="disconnect-darb-assabil-title"
                                className="font-semibold text-white"
                            >
                                Disconnect Darb Assabil?
                            </h2>
                            <p className="mt-1 text-sm leading-6 text-slate-400">
                                Stored API credentials will be removed. Existing shipment records remain visible but cannot be synced or cancelled until you reconnect. If this storefront is published, it will be unpublished immediately because delivery is currently required for every order.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        aria-label="Close"
                        disabled={disconnecting}
                        onClick={onCancel}
                        className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-800 hover:text-white disabled:opacity-40"
                    >
                        <X size={18} />
                    </button>
                </header>

                <footer className="flex flex-col-reverse gap-3 px-6 py-5 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        disabled={disconnecting}
                        onClick={onCancel}
                        className="min-h-11 rounded-xl border border-slate-700 px-5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-40"
                    >
                        Keep connected
                    </button>

                    <button
                        type="button"
                        disabled={disconnecting}
                        onClick={onConfirm}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-5 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {disconnecting ? (
                            <LoaderCircle
                                size={17}
                                className="animate-spin"
                            />
                        ) : (
                            <Unplug size={17} />
                        )}
                        {disconnecting
                            ? "Disconnecting..."
                            : "Disconnect"}
                    </button>
                </footer>
            </section>
        </div>
    );
}

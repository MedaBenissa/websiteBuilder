import {
    AlertTriangle,
} from "lucide-react";

import type {
    Product,
} from "../../services/productApi";

interface DeleteProductModalProps {
    product: Product;
    deleting: boolean;
    error: string | null;
    onClose: () => void;
    onConfirm: () => Promise<void>;
}

export default function DeleteProductModal({
    product,
    deleting,
    error,
    onClose,
    onConfirm,
}: DeleteProductModalProps) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-[#0b0f1a] p-6 shadow-2xl">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-300">
                    <AlertTriangle size={23} />
                </div>

                <h2 className="mt-5 text-lg font-semibold text-white">
                    Delete product?
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-400">
                    This will permanently delete{" "}
                    <span className="font-medium text-white">
                        {product.name}
                    </span>
                    . This action cannot be undone.
                </p>

                {error && (
                    <div className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                        {error}
                    </div>
                )}

                <div className="mt-7 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={deleting}
                        className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 cursor-pointer"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            void onConfirm();
                        }}
                        disabled={deleting}
                        className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60 cursor-pointer"
                    >
                        {deleting
                            ? "Deleting..."
                            : "Delete product"}
                    </button>
                </div>
            </div>
        </div>
    );
}
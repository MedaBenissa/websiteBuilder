import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    useAuth,
} from "@clerk/react";

import {
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    Clock3,
    FileSpreadsheet,
    Hash,
    LoaderCircle,
    Mail,
    Phone,
    Plus,
    RefreshCw,
    Search,
    ShoppingBag,
    Trash2,
    UserRound,
    Users,
    X,
} from "lucide-react";

import AppLayout from "../Components/layout/AppLayout/AppLayout";

import {
    useMerchant,
} from "../Context/MerchantContext";

import {
    createCustomer,
    deleteCustomer,
    getAllCustomers,
    getCustomers,
    type Customer,
    type CustomerPageResponse,
} from "../services/customerApi";

import {
    exportDateStamp,
    exportRowsToExcel,
} from "../utils/excelExport";

const PAGE_SIZE = 20;

const EMPTY_PAGE: CustomerPageResponse = {
    content: [],
    page: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
    first: true,
    last: true,
    hasNext: false,
    hasPrevious: false,
};

function formatDateTime(value: string): {
    date: string;
    time: string;
} {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return {
            date: "Unknown date",
            time: "",
        };
    }

    return {
        date: date.toLocaleDateString(
            "en-US",
            {
                year: "numeric",
                month: "short",
                day: "numeric",
            },
        ),
        time: date.toLocaleTimeString(
            "en-US",
            {
                hour: "2-digit",
                minute: "2-digit",
            },
        ),
    };
}

interface CustomerFormModalProps {
    saving: boolean;
    error: string | null;
    onClose: () => void;
    onSubmit: (values: {
        name: string;
        email: string;
        phone: string | null;
    }) => Promise<void>;
}

function CustomerFormModal({
    saving,
    error,
    onClose,
    onSubmit,
}: CustomerFormModalProps) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [validationError, setValidationError] =
        useState<string | null>(null);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();
        setValidationError(null);

        const normalizedName = name.trim();
        const normalizedEmail = email.trim();
        const normalizedPhone = phone.trim();

        if (!normalizedName) {
            setValidationError(
                "Customer name is required.",
            );
            return;
        }

        if (!normalizedEmail) {
            setValidationError(
                "Customer email is required.",
            );
            return;
        }

        await onSubmit({
            name: normalizedName,
            email: normalizedEmail,
            phone: normalizedPhone || null,
        });
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-8 backdrop-blur-sm">
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-700 bg-[#0b0f1a] shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                            <UserRound size={20} />
                        </div>
                        <div>
                            <h2 className="font-semibold text-white">
                                Create customer
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Customer details are private to this merchant.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="space-y-5 p-6">
                    <label className="block text-sm font-medium text-slate-300">
                        Name
                        <input
                            value={name}
                            onChange={(event) =>
                                setName(event.target.value)
                            }
                            maxLength={160}
                            autoFocus
                            className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                        />
                    </label>

                    <label className="block text-sm font-medium text-slate-300">
                        Email
                        <input
                            value={email}
                            onChange={(event) =>
                                setEmail(event.target.value)
                            }
                            type="email"
                            maxLength={254}
                            className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                        />
                    </label>

                    <label className="block text-sm font-medium text-slate-300">
                        Phone
                        <input
                            value={phone}
                            onChange={(event) =>
                                setPhone(event.target.value)
                            }
                            maxLength={40}
                            placeholder="Optional"
                            className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                        />
                    </label>

                    {(validationError || error) && (
                        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {validationError ?? error}
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-3 border-t border-slate-800 px-6 py-5">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving && (
                            <LoaderCircle
                                size={16}
                                className="animate-spin"
                            />
                        )}
                        Create customer
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function CustomersPage() {
    const { getToken } = useAuth();
    const { activeMerchant } = useMerchant();

    const merchantId =
        activeMerchant?.id ?? null;

    const [customers, setCustomers] =
        useState<CustomerPageResponse>(EMPTY_PAGE);
    const [page, setPage] = useState(0);
    const [searchInput, setSearchInput] =
        useState("");
    const [search, setSearch] = useState("");
    const [loading, setLoading] =
        useState(true);
    const [exporting, setExporting] =
        useState(false);
    const [error, setError] =
        useState<string | null>(null);
    const [formOpen, setFormOpen] =
        useState(false);
    const [saving, setSaving] =
        useState(false);
    const [formError, setFormError] =
        useState<string | null>(null);
    const [deletingId, setDeletingId] =
        useState<number | null>(null);
    const [deleteTarget, setDeleteTarget] =
        useState<Customer | null>(null);

    const lastFocusRefreshRef = useRef(0);

    const loadCustomers = useCallback(
        async () => {
            if (merchantId === null) {
                return;
            }

            try {
                setLoading(true);
                setError(null);

                const response = await getCustomers(
                    getToken,
                    merchantId,
                    page,
                    PAGE_SIZE,
                    search,
                );

                setCustomers(response);
            } catch (exception) {
                setError(
                    exception instanceof Error
                        ? exception.message
                        : "Could not load customers.",
                );
            } finally {
                setLoading(false);
            }
        },
        [getToken, merchantId, page, search],
    );

    useEffect(() => {
        setPage(0);
        setCustomers(EMPTY_PAGE);
    }, [merchantId]);

    useEffect(() => {
        void loadCustomers();
    }, [loadCustomers]);

    useEffect(() => {
        if (!deleteTarget) {
            return;
        }

        const previousOverflow =
            document.body.style.overflow;

        function handleEscape(event: KeyboardEvent) {
            if (
                event.key === "Escape" &&
                deletingId === null
            ) {
                setDeleteTarget(null);
            }
        }

        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleEscape);
        };
    }, [deleteTarget, deletingId]);

    /*
     * A storefront order may be created in another tab. Refresh when the
     * merchant returns so the automatically created customer appears.
     */
    useEffect(() => {
        function refreshWhenVisible() {
            if (
                document.visibilityState !==
                "visible"
            ) {
                return;
            }

            const now = Date.now();
            if (
                now -
                    lastFocusRefreshRef.current <
                600
            ) {
                return;
            }

            lastFocusRefreshRef.current = now;
            void loadCustomers();
        }

        window.addEventListener(
            "focus",
            refreshWhenVisible,
        );
        document.addEventListener(
            "visibilitychange",
            refreshWhenVisible,
        );

        return () => {
            window.removeEventListener(
                "focus",
                refreshWhenVisible,
            );
            document.removeEventListener(
                "visibilitychange",
                refreshWhenVisible,
            );
        };
    }, [loadCustomers]);

    function openCreate() {
        setFormError(null);
        setFormOpen(true);
    }

    async function saveCustomer(values: {
        name: string;
        email: string;
        phone: string | null;
    }) {
        if (merchantId === null) {
            return;
        }

        try {
            setSaving(true);
            setFormError(null);

            await createCustomer(
                getToken,
                merchantId,
                values,
            );

            setFormOpen(false);
            await loadCustomers();
        } catch (exception) {
            setFormError(
                exception instanceof Error
                    ? exception.message
                    : "Could not save the customer.",
            );
        } finally {
            setSaving(false);
        }
    }

    async function removeCustomer(
        customer: Customer,
    ) {
        if (merchantId === null) {
            return;
        }

        try {
            setDeletingId(customer.id);
            setError(null);

            await deleteCustomer(
                getToken,
                merchantId,
                customer.id,
            );

            if (
                customers.content.length === 1 &&
                page > 0
            ) {
                setPage((current) => current - 1);
            } else {
                await loadCustomers();
            }

            setDeleteTarget(null);
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not delete the customer.",
            );
        } finally {
            setDeletingId(null);
        }
    }

    async function handleExportCustomers() {
        if (merchantId === null || exporting) {
            return;
        }

        try {
            setExporting(true);
            setError(null);

            const allCustomers = await getAllCustomers(
                getToken,
                merchantId,
                search,
            );

            exportRowsToExcel({
                fileName: `customers-${exportDateStamp()}.xls`,
                sheetName: "Customers",
                rows: allCustomers,
                columns: [
                    { header: "Customer ID", value: (customer) => customer.id },
                    { header: "Name", value: (customer) => customer.name },
                    { header: "Email", value: (customer) => customer.email },
                    { header: "Phone", value: (customer) => customer.phone ?? "" },
                    { header: "Orders", value: (customer) => customer.orderCount },
                    { header: "Created at", value: (customer) => new Date(customer.createdAt) },
                    { header: "Updated at", value: (customer) => new Date(customer.updatedAt) },
                ],
            });
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not export customers.",
            );
        } finally {
            setExporting(false);
        }
    }

    if (!activeMerchant) {
        return null;
    }

    return (
        <AppLayout
            title="Customers"
            subtitle={`${customers.totalElements} customers`}
            contentMode="workspace"
        >
            <main className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <div className="w-full max-w-none">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h1 className="text-2xl font-bold text-white">
                                Customers
                            </h1>
                            <p className="mt-1 text-sm text-slate-500">
                                Customers are added automatically after checkout and can also be managed manually.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="button"
                                disabled={loading || exporting}
                                onClick={() => void handleExportCustomers()}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:border-emerald-400/50 hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {exporting ? (
                                    <LoaderCircle
                                        size={16}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <FileSpreadsheet size={16} />
                                )}
                                {exporting
                                    ? "Exporting..."
                                    : "Export to Excel"}
                            </button>
                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => {
                                    void loadCustomers();
                                }}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <RefreshCw
                                    size={16}
                                    className={
                                        loading
                                            ? "animate-spin"
                                            : ""
                                    }
                                />
                                Refresh
                            </button>
                            <button
                                type="button"
                                onClick={openCreate}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
                            >
                                <Plus size={17} />
                                Add customer
                            </button>
                        </div>
                    </div>

                    <form
                        className="mt-6 flex flex-col gap-3 sm:flex-row"
                        onSubmit={(event) => {
                            event.preventDefault();
                            setPage(0);
                            setSearch(
                                searchInput.trim(),
                            );
                        }}
                    >
                        <div className="relative flex-1">
                            <Search
                                size={17}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                            />
                            <input
                                value={searchInput}
                                onChange={(event) =>
                                    setSearchInput(
                                        event.target.value,
                                    )
                                }
                                placeholder="Search by name, email or phone"
                                className="w-full rounded-xl border border-slate-800 bg-slate-900 py-3 pl-11 pr-4 text-sm text-white outline-none transition focus:border-violet-500"
                            />
                        </div>
                        <button
                            type="submit"
                            className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
                        >
                            Search
                        </button>
                    </form>

                    {error && (
                        <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {error}
                        </div>
                    )}

                    <section className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
                        {loading &&
                        customers.content.length === 0 ? (
                            <div className="flex min-h-72 items-center justify-center gap-2 text-sm text-slate-500">
                                <LoaderCircle
                                    size={18}
                                    className="animate-spin"
                                />
                                Loading customers...
                            </div>
                        ) : customers.content.length === 0 ? (
                            <div className="flex min-h-96 flex-col items-center justify-center px-6 text-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
                                    <Users size={28} />
                                </div>
                                <h2 className="mt-5 font-semibold text-white">
                                    No customers found
                                </h2>
                                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                                    Place a storefront order or add a customer manually.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="data-table-scroll overflow-x-auto">
                                    <table className="data-table w-full min-w-[1180px] table-fixed">
                                        <colgroup>
                                            <col className="w-[8%]" />
                                            <col className="w-[22%]" />
                                            <col className="w-[22%]" />
                                            <col className="w-[14%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[10%]" />
                                        </colgroup>
                                        <thead className="border-b border-slate-800 bg-slate-950/40">
                                            <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                <th className="px-6 py-4">ID</th>
                                                <th className="px-6 py-4">Customer</th>
                                                <th className="px-6 py-4">Contact</th>
                                                <th className="px-6 py-4">Order activity</th>
                                                <th className="px-6 py-4">Created</th>
                                                <th className="px-6 py-4">Last updated</th>
                                                <th className="px-6 py-4 text-end">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800">
                                            {customers.content.map(
                                                (customer) => {
                                                    const created =
                                                        formatDateTime(
                                                            customer.createdAt,
                                                        );
                                                    const updated =
                                                        formatDateTime(
                                                            customer.updatedAt,
                                                        );

                                                    return (
                                                        <tr
                                                            key={customer.id}
                                                            className="transition hover:bg-slate-800/30"
                                                        >
                                                            <td className="px-6 py-5 align-top">
                                                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 font-mono text-xs text-slate-400">
                                                                    <Hash size={12} />
                                                                    {customer.id}
                                                                </span>
                                                            </td>

                                                            <td className="px-6 py-5 align-top">
                                                                <div className="flex items-start gap-3">
                                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                                                                        <UserRound size={19} />
                                                                    </div>
                                                                    <div>
                                                                        <p className="max-w-64 truncate text-sm font-medium text-white">
                                                                            {customer.name}
                                                                        </p>
                                                                        <p className="mt-1 text-xs text-slate-500">
                                                                            Merchant customer
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            <td className="px-6 py-5 align-top">
                                                                <p className="flex items-center gap-2 text-sm text-slate-300">
                                                                    <Mail size={14} className="text-slate-600" />
                                                                    <span className="max-w-64 truncate">
                                                                        {customer.email}
                                                                    </span>
                                                                </p>
                                                                <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                                                                    <Phone size={14} className="text-slate-600" />
                                                                    {customer.phone || "No phone"}
                                                                </p>
                                                            </td>

                                                            <td className="px-6 py-5 align-top">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">
                                                                        <ShoppingBag size={17} />
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-sm font-semibold text-white">
                                                                            {customer.orderCount}
                                                                        </p>
                                                                        <p className="mt-1 text-xs text-slate-500">
                                                                            {customer.orderCount === 0
                                                                                ? "No orders"
                                                                                : customer.orderCount === 1
                                                                                  ? "1 order placed"
                                                                                  : `${customer.orderCount} orders placed`}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            <td className="whitespace-nowrap px-6 py-5 align-top">
                                                                <p className="text-sm text-slate-300">
                                                                    {created.date}
                                                                </p>
                                                                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                                                    <Clock3 size={12} />
                                                                    {created.time}
                                                                </p>
                                                            </td>

                                                            <td className="whitespace-nowrap px-6 py-5 align-top">
                                                                <p className="text-sm text-slate-300">
                                                                    {updated.date}
                                                                </p>
                                                                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                                                    <Clock3 size={12} />
                                                                    {updated.time}
                                                                </p>
                                                            </td>

                                                            <td className="px-6 py-5 align-top">
                                                                <div className="flex justify-end gap-2">
                                                                    <button
                                                                        type="button"
                                                                        title="Delete customer"
                                                                        disabled={deletingId === customer.id}
                                                                        onClick={() => {
                                                                            setDeleteTarget(customer);
                                                                        }}
                                                                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                                                                    >
                                                                        {deletingId === customer.id ? (
                                                                            <LoaderCircle
                                                                                size={14}
                                                                                className="animate-spin"
                                                                            />
                                                                        ) : (
                                                                            <Trash2 size={14} />
                                                                        )}
                                                                        Delete
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                },
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="flex flex-col justify-between gap-4 border-t border-slate-800 px-6 py-4 sm:flex-row sm:items-center">
                                    <p className="text-sm text-slate-500">
                                        Page {customers.page + 1} of {Math.max(customers.totalPages, 1)}
                                    </p>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            disabled={!customers.hasPrevious}
                                            onClick={() =>
                                                setPage((current) =>
                                                    Math.max(current - 1, 0),
                                                )
                                            }
                                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <ChevronLeft size={16} />
                                            Previous
                                        </button>
                                        <button
                                            type="button"
                                            disabled={!customers.hasNext}
                                            onClick={() =>
                                                setPage((current) => current + 1)
                                            }
                                            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Next
                                            <ChevronRight size={16} />
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </main>

            {formOpen && (
                <CustomerFormModal
                    saving={saving}
                    error={formError}
                    onClose={() => {
                        if (!saving) {
                            setFormOpen(false);
                            setFormError(null);
                        }
                    }}
                    onSubmit={saveCustomer}
                />
            )}

            {deleteTarget && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-customer-title"
                    onClick={() => {
                        if (deletingId === null) {
                            setDeleteTarget(null);
                        }
                    }}
                >
                    <div
                        className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0b0f1a] p-6 shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">
                                <AlertTriangle size={21} />
                            </div>
                            <div>
                                <h3
                                    id="delete-customer-title"
                                    className="font-semibold text-white"
                                >
                                    Delete {deleteTarget.name}?
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-slate-400">
                                    This customer will be removed, but historical orders will remain available.
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={deletingId !== null}
                                onClick={() => setDeleteTarget(null)}
                                className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                autoFocus
                                disabled={deletingId !== null}
                                onClick={() => void removeCustomer(deleteTarget)}
                                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {deletingId !== null && (
                                    <LoaderCircle size={16} className="animate-spin" />
                                )}
                                Delete customer
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

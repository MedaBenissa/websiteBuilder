import {
    useEffect,
    useMemo,
    useState,
    type FormEvent,
} from "react";

import { useAuth } from "@clerk/react";

import {
    Banknote,
    Building2,
    Globe2,
    Landmark,
    LoaderCircle,
    LockKeyhole,
    Mail,
    Phone,
    ShieldCheck,
    Store,
    Tags,
} from "lucide-react";

import AppLayout from "../Components/layout/AppLayout/AppLayout";
import { useMerchant } from "../Context/MerchantContext";
import { useI18n } from "../i18n/I18nProvider";
import { updateMerchant } from "../services/merchantApi";
import {
    getMerchantPaymentSettings,
    updateMerchantPaymentSettings,
} from "../services/paymentSettingsApi";
import {
    LIBYAN_DIALING_CODE,
    normalizeLibyanLocalPhone,
    toLibyanInternationalPhone,
} from "../utils/libyanPhone";

function formatCategory(category: string): string {
    return category
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (character) =>
            character.toUpperCase(),
        );
}

export default function MerchantSettingsPage() {
    const { getToken } = useAuth();
    const { t } = useI18n();
    const { activeMerchant, replaceMerchant } = useMerchant();

    const [description, setDescription] = useState("");
    const [contactEmail, setContactEmail] = useState("");
    const [contactPhone, setContactPhone] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const [cashEnabled, setCashEnabled] = useState(true);
    const [bankTransferEnabled, setBankTransferEnabled] =
        useState(false);
    const [bankName, setBankName] = useState("");
    const [accountHolderName, setAccountHolderName] =
        useState("");
    const [accountNumber, setAccountNumber] = useState("");
    const [iban, setIban] = useState("");
    const [transferInstructions, setTransferInstructions] =
        useState("");
    const [paymentLoading, setPaymentLoading] = useState(true);
    const [paymentSaving, setPaymentSaving] = useState(false);
    const [paymentError, setPaymentError] =
        useState<string | null>(null);
    const [paymentSuccess, setPaymentSuccess] =
        useState<string | null>(null);
    const [paymentSnapshot, setPaymentSnapshot] = useState("");

    useEffect(() => {
        if (!activeMerchant) {
            return;
        }

        setDescription(activeMerchant.description ?? "");
        setContactEmail(activeMerchant.contactEmail ?? "");
        setContactPhone(normalizeLibyanLocalPhone(activeMerchant.contactPhone));
    }, [activeMerchant?.id]);

    useEffect(() => {
        let cancelled = false;

        if (!activeMerchant) {
            setPaymentLoading(false);
            return;
        }

        setPaymentLoading(true);
        setPaymentError(null);

        void getMerchantPaymentSettings(
            getToken,
            activeMerchant.id,
        )
            .then((settings) => {
                if (cancelled) {
                    return;
                }
                setCashEnabled(settings.cashEnabled);
                setBankTransferEnabled(
                    settings.bankTransferEnabled,
                );
                setBankName(settings.bankName ?? "");
                setAccountHolderName(
                    settings.accountHolderName ?? "",
                );
                setAccountNumber(
                    settings.accountNumber ?? "",
                );
                setIban(settings.iban ?? "");
                setTransferInstructions(
                    settings.transferInstructions ?? "",
                );
                setPaymentSnapshot(
                    JSON.stringify({
                        cashEnabled: settings.cashEnabled,
                        bankTransferEnabled:
                            settings.bankTransferEnabled,
                        bankName: settings.bankName ?? "",
                        accountHolderName:
                            settings.accountHolderName ?? "",
                        accountNumber:
                            settings.accountNumber ?? "",
                        iban: settings.iban ?? "",
                        transferInstructions:
                            settings.transferInstructions ?? "",
                    }),
                );
            })
            .catch((exception) => {
                if (!cancelled) {
                    setPaymentError(
                        exception instanceof Error
                            ? exception.message
                            : t(
                                  "Could not load payment settings.",
                              ),
                    );
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setPaymentLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [activeMerchant?.id, getToken, t]);

    const hasChanges = activeMerchant
        ? description.trim() !== activeMerchant.description ||
          contactEmail.trim().toLowerCase() !==
              activeMerchant.contactEmail ||
          contactPhone.trim() !==
              (activeMerchant.contactPhone ?? "")
        : false;

    const currentPaymentSnapshot = useMemo(
        () =>
            JSON.stringify({
                cashEnabled,
                bankTransferEnabled,
                bankName: bankName.trim(),
                accountHolderName:
                    accountHolderName.trim(),
                accountNumber: accountNumber.trim(),
                iban: iban.trim(),
                transferInstructions:
                    transferInstructions.trim(),
            }),
        [
            accountHolderName,
            accountNumber,
            bankName,
            bankTransferEnabled,
            cashEnabled,
            iban,
            transferInstructions,
        ],
    );

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (!activeMerchant) {
            return;
        }

        const normalizedDescription = description.trim();
        const normalizedEmail = contactEmail
            .trim()
            .toLowerCase();
        const normalizedPhone = toLibyanInternationalPhone(contactPhone);

        setError(null);
        setSuccess(null);

        if (!normalizedDescription) {
            setError(t("Store description is required."));
            return;
        }
        if (!normalizedEmail) {
            setError(t("Business email is required."));
            return;
        }
        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                normalizedEmail,
            )
        ) {
            setError(t("Enter a valid business email."));
            return;
        }
        if (
            normalizedPhone &&
            !/^\+218\d{7,9}$/.test(normalizedPhone)
        ) {
            setError(
                t(
                    "Enter a valid Libyan phone number.",
                ),
            );
            return;
        }

        try {
            setSaving(true);
            const updatedMerchant = await updateMerchant(
                getToken,
                activeMerchant.id,
                {
                    description: normalizedDescription,
                    contactEmail: normalizedEmail,
                    contactPhone: normalizedPhone,
                },
            );
            replaceMerchant(updatedMerchant);
            setSuccess(
                t(
                    "Store settings were updated successfully.",
                ),
            );
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : t("Could not update store settings."),
            );
        } finally {
            setSaving(false);
        }
    }

    async function handlePaymentSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (!activeMerchant) {
            return;
        }

        setPaymentError(null);
        setPaymentSuccess(null);

        if (!cashEnabled && !bankTransferEnabled) {
            setPaymentError(
                t("Enable at least one payment method."),
            );
            return;
        }
        if (bankTransferEnabled) {
            if (!bankName.trim()) {
                setPaymentError(t("Bank name is required."));
                return;
            }
            if (!accountHolderName.trim()) {
                setPaymentError(
                    t("Account holder name is required."),
                );
                return;
            }
            if (!accountNumber.trim() && !iban.trim()) {
                setPaymentError(
                    t(
                        "Provide an account number or IBAN.",
                    ),
                );
                return;
            }
        }

        try {
            setPaymentSaving(true);
            const updated =
                await updateMerchantPaymentSettings(
                    getToken,
                    activeMerchant.id,
                    {
                        cashEnabled,
                        bankTransferEnabled,
                        bankName: bankName.trim() || null,
                        accountHolderName:
                            accountHolderName.trim() || null,
                        accountNumber:
                            accountNumber.trim() || null,
                        iban: iban.trim() || null,
                        transferInstructions:
                            transferInstructions.trim() || null,
                    },
                );

            setPaymentSnapshot(
                JSON.stringify({
                    cashEnabled: updated.cashEnabled,
                    bankTransferEnabled:
                        updated.bankTransferEnabled,
                    bankName: updated.bankName ?? "",
                    accountHolderName:
                        updated.accountHolderName ?? "",
                    accountNumber:
                        updated.accountNumber ?? "",
                    iban: updated.iban ?? "",
                    transferInstructions:
                        updated.transferInstructions ?? "",
                }),
            );
            setPaymentSuccess(
                t(
                    "Payment settings were updated successfully.",
                ),
            );
        } catch (exception) {
            setPaymentError(
                exception instanceof Error
                    ? exception.message
                    : t("Could not update payment settings."),
            );
        } finally {
            setPaymentSaving(false);
        }
    }

    if (!activeMerchant) {
        return null;
    }

    return (
        <AppLayout
            title="Store settings"
            subtitle="Manage your merchant information"
            contentMode="workspace"
        >
            <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <div className="mx-auto max-w-5xl">
                    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
                        <aside className="h-fit rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                                    <Building2 size={21} />
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate font-semibold text-white">
                                        {activeMerchant.name}
                                    </p>
                                    <p className="truncate text-xs text-slate-500">
                                        {activeMerchant.slug}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-6 space-y-4 border-t border-slate-800 pt-5">
                                <div className="flex gap-3">
                                    <Tags
                                        size={17}
                                        className="mt-0.5 text-slate-500"
                                    />
                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Category
                                        </p>
                                        <p className="mt-1 text-sm text-white">
                                            {formatCategory(
                                                activeMerchant.category,
                                            )}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <Globe2
                                        size={17}
                                        className="mt-0.5 text-slate-500"
                                    />
                                    <div>
                                        <p className="text-xs text-slate-500">
                                            Region
                                        </p>
                                        <p className="mt-1 text-sm text-white">
                                            {activeMerchant.country} ·{" "}
                                            {
                                                activeMerchant.currencyCode
                                            }
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <LockKeyhole
                                        size={17}
                                        className="mt-0.5 text-slate-500"
                                    />
                                    <p className="text-xs leading-5 text-slate-500">
                                        Store name, slug, category,
                                        country and currency cannot be
                                        changed here.
                                    </p>
                                </div>
                                <div className="rounded-xl border border-cyan-500/15 bg-cyan-500/5 p-3 text-xs leading-5 text-cyan-200">
                                    <ShieldCheck
                                        size={16}
                                        className="mb-2"
                                    />
                                    {t(
                                        "Bank details are shown only on the published checkout. Customers copy them to complete the transfer before delivery.",
                                    )}
                                </div>
                            </div>
                        </aside>

                        <div className="space-y-6">
                            <form
                                onSubmit={handleSubmit}
                                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-7"
                            >
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                                    <Store size={21} />
                                </div>
                                <h1 className="mt-5 text-xl font-semibold text-white">
                                    Store profile
                                </h1>
                                <p className="mt-1 text-sm text-slate-400">
                                    Update the information customers
                                    use to identify and contact your
                                    business.
                                </p>

                                {error && (
                                    <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                                        {error}
                                    </div>
                                )}
                                {success && (
                                    <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                                        {success}
                                    </div>
                                )}

                                <div className="mt-7 space-y-5">
                                    <label className="block">
                                        <div className="flex justify-between">
                                            <span className="text-sm font-medium text-slate-300">
                                                Description
                                            </span>
                                            <span className="text-xs text-slate-600">
                                                {description.length}/2000
                                            </span>
                                        </div>
                                        <textarea
                                            value={description}
                                            onChange={(event) =>
                                                setDescription(
                                                    event.target.value,
                                                )
                                            }
                                            maxLength={2000}
                                            rows={6}
                                            className="mt-2 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                                        />
                                    </label>

                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            Business email
                                        </span>
                                        <div className="relative mt-2">
                                            <Mail
                                                size={17}
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                                            />
                                            <input
                                                type="email"
                                                value={contactEmail}
                                                onChange={(event) =>
                                                    setContactEmail(
                                                        event.target
                                                            .value,
                                                    )
                                                }
                                                maxLength={254}
                                                autoComplete="email"
                                                className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 pl-11 pr-4 text-sm text-white outline-none focus:border-violet-500"
                                            />
                                        </div>
                                    </label>

                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            Business phone
                                        </span>
                                        <div className="relative mt-2">
                                            <Phone
                                                size={17}
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                                            />
                                            <span className="absolute left-11 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-300">
                                                {LIBYAN_DIALING_CODE}
                                            </span>
                                            <input
                                                type="tel"
                                                value={contactPhone}
                                                onChange={(event) =>
                                                    setContactPhone(
                                                        normalizeLibyanLocalPhone(event.target.value),
                                                    )
                                                }
                                                placeholder="9XXXXXXXX"
                                                inputMode="numeric"
                                                autoComplete="tel-national"
                                                maxLength={9}
                                                className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 pl-24 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                                            />
                                        </div>
                                        <p className="mt-2 text-xs text-slate-500">
                                            Leave it empty to remove the
                                            business phone number.
                                        </p>
                                    </label>
                                </div>

                                <div className="mt-7 flex justify-end border-t border-slate-800 pt-6">
                                    <button
                                        type="submit"
                                        disabled={
                                            saving || !hasChanges
                                        }
                                        className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {saving
                                            ? "Saving..."
                                            : "Save store settings"}
                                    </button>
                                </div>
                            </form>

                            <form
                                onSubmit={handlePaymentSubmit}
                                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-7"
                            >
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                                    <Landmark size={21} />
                                </div>
                                <h2 className="mt-5 text-xl font-semibold text-white">
                                    {t("Payment methods")}
                                </h2>
                                <p className="mt-1 text-sm leading-6 text-slate-400">
                                    {t("Choose how customers can pay. Bank transfer customers receive your account details at checkout. Digital orders require an uploaded transfer receipt before payment can be approved.")}
                                </p>

                                {paymentError && (
                                    <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                                        {paymentError}
                                    </div>
                                )}
                                {paymentSuccess && (
                                    <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
                                        {paymentSuccess}
                                    </div>
                                )}

                                {paymentLoading ? (
                                    <div className="mt-7 flex min-h-32 items-center justify-center gap-3 text-sm text-slate-400">
                                        <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                        />
                                        {t("Loading payment settings...")}
                                    </div>
                                ) : (
                                    <>
                                        <div className="mt-7 grid gap-3 sm:grid-cols-2">
                                            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-700 bg-slate-950/60 p-4">
                                                <input
                                                    type="checkbox"
                                                    checked={cashEnabled}
                                                    onChange={(event) =>
                                                        setCashEnabled(
                                                            event.target
                                                                .checked,
                                                        )
                                                    }
                                                    className="mt-1 h-4 w-4 accent-cyan-500"
                                                />
                                                <span>
                                                    <span className="flex items-center gap-2 font-semibold text-white">
                                                        <Banknote
                                                            size={17}
                                                        />
                                                        {t("Cash on delivery")}
                                                    </span>
                                                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                                                        {t("The order remains unpaid until cash collection is confirmed.")}
                                                    </span>
                                                </span>
                                            </label>

                                            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-700 bg-slate-950/60 p-4">
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        bankTransferEnabled
                                                    }
                                                    onChange={(event) =>
                                                        setBankTransferEnabled(
                                                            event.target
                                                                .checked,
                                                        )
                                                    }
                                                    className="mt-1 h-4 w-4 accent-cyan-500"
                                                />
                                                <span>
                                                    <span className="flex items-center gap-2 font-semibold text-white">
                                                        <Landmark
                                                            size={17}
                                                        />
                                                        {t("Bank transfer")}
                                                    </span>
                                                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                                                        {t("Customers see your bank details and upload a receipt.")}
                                                    </span>
                                                </span>
                                            </label>
                                        </div>

                                        {bankTransferEnabled && (
                                            <div className="mt-6 space-y-5 rounded-2xl border border-cyan-500/15 bg-cyan-500/5 p-5">
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <label className="block">
                                                        <span className="text-sm font-medium text-slate-300">
                                                            {t("Bank name")}
                                                        </span>
                                                        <input
                                                            value={
                                                                bankName
                                                            }
                                                            onChange={(
                                                                event,
                                                            ) =>
                                                                setBankName(
                                                                    event
                                                                        .target
                                                                        .value,
                                                                )
                                                            }
                                                            maxLength={120}
                                                            className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-cyan-500"
                                                        />
                                                    </label>
                                                    <label className="block">
                                                        <span className="text-sm font-medium text-slate-300">
                                                            {t("Account holder name")}
                                                        </span>
                                                        <input
                                                            value={
                                                                accountHolderName
                                                            }
                                                            onChange={(
                                                                event,
                                                            ) =>
                                                                setAccountHolderName(
                                                                    event
                                                                        .target
                                                                        .value,
                                                                )
                                                            }
                                                            maxLength={160}
                                                            className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-cyan-500"
                                                        />
                                                    </label>
                                                    <label className="block">
                                                        <span className="text-sm font-medium text-slate-300">
                                                            {t("Account number")}
                                                        </span>
                                                        <input
                                                            value={
                                                                accountNumber
                                                            }
                                                            onChange={(
                                                                event,
                                                            ) =>
                                                                setAccountNumber(
                                                                    event
                                                                        .target
                                                                        .value,
                                                                )
                                                            }
                                                            maxLength={80}
                                                            autoComplete="off"
                                                            className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-cyan-500"
                                                        />
                                                    </label>
                                                    <label className="block">
                                                        <span className="text-sm font-medium text-slate-300">
                                                            {t("IBAN")}
                                                        </span>
                                                        <input
                                                            value={iban}
                                                            onChange={(
                                                                event,
                                                            ) =>
                                                                setIban(
                                                                    event
                                                                        .target
                                                                        .value,
                                                                )
                                                            }
                                                            maxLength={80}
                                                            autoComplete="off"
                                                            className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-cyan-500"
                                                        />
                                                    </label>
                                                </div>
                                            </div>
                                        )}

                                        <div className="mt-7 flex justify-end border-t border-slate-800 pt-6">
                                            <button
                                                type="submit"
                                                disabled={
                                                    paymentSaving ||
                                                    currentPaymentSnapshot ===
                                                        paymentSnapshot
                                                }
                                                className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {paymentSaving
                                                    ? t("Saving payment settings...")
                                                    : t("Save payment settings")}
                                            </button>
                                        </div>
                                    </>
                                )}
                            </form>
                        </div>
                    </div>
                </div>
            </main>
        </AppLayout>
    );
}

import {
    useMemo,
    useState,
} from "react";

import {
    useAuth,
} from "@clerk/react";

import {
    ArrowLeft,
    ArrowRight,
    Banknote,
    Check,
    Globe2,
    Landmark,
    Mail,
    MapPin,
    Phone,
    Store,
    Tags,
} from "lucide-react";

import {
    useNavigate,
} from "react-router";

import {
    useMerchant,
} from "../Context/MerchantContext";
import {
    LIBYAN_DIALING_CODE,
    normalizeLibyanLocalPhone,
    toLibyanInternationalPhone,
} from "../utils/libyanPhone";

import LanguageSwitcher
    from "../Components/LanguageSwitcher";

import {
    createMerchant,
    type Merchant,
    type MerchantCategory,
} from "../services/merchantApi";

import {
    updateMerchantPaymentSettings,
} from "../services/paymentSettingsApi";

const categories: Array<{
    value: MerchantCategory;
    label: string;
}> = [
    {
        value: "ELECTRONICS",
        label: "Electronics",
    },
    {
        value: "FASHION",
        label: "Fashion",
    },
    {
        value: "BEAUTY",
        label: "Beauty",
    },
    {
        value: "HEALTH_AND_WELLNESS",
        label: "Health and wellness",
    },
    {
        value: "HOME_AND_GARDEN",
        label: "Home and garden",
    },
    {
        value: "FOOD_AND_BEVERAGE",
        label: "Food and beverage",
    },
    {
        value: "SPORTS_AND_FITNESS",
        label: "Sports and fitness",
    },
    {
        value: "BOOKS_AND_MEDIA",
        label: "Books and media",
    },
    {
        value: "DIGITAL_PRODUCTS",
        label: "Digital products",
    },
    {
        value: "SOFTWARE",
        label: "Software",
    },
    {
        value: "SERVICES",
        label: "Services",
    },
    {
        value: "AUTOMOTIVE",
        label: "Automotive",
    },
    {
        value: "JEWELRY_AND_ACCESSORIES",
        label: "Jewelry and accessories",
    },
    {
        value: "TOYS_AND_GAMES",
        label: "Toys and games",
    },
    {
        value: "PET_SUPPLIES",
        label: "Pet supplies",
    },
    {
        value: "ARTS_AND_CRAFTS",
        label: "Arts and crafts",
    },
    {
        value: "OTHER",
        label: "Other",
    },
];

const countries = [
    {
        value: "Netherlands",
        label: "Netherlands",
        currency: "EUR",
    },
    {
        value: "Libya",
        label: "Libya",
        currency: "LYD",
    },
    {
        value: "Germany",
        label: "Germany",
        currency: "EUR",
    },
    {
        value: "Belgium",
        label: "Belgium",
        currency: "EUR",
    },
    {
        value: "France",
        label: "France",
        currency: "EUR",
    },
    {
        value: "United Kingdom",
        label: "United Kingdom",
        currency: "GBP",
    },
    {
        value: "United States",
        label: "United States",
        currency: "USD",
    },
    {
        value: "Canada",
        label: "Canada",
        currency: "CAD",
    },
    {
        value: "United Arab Emirates",
        label: "United Arab Emirates",
        currency: "AED",
    },
    {
        value: "Saudi Arabia",
        label: "Saudi Arabia",
        currency: "SAR",
    },
    {
        value: "Egypt",
        label: "Egypt",
        currency: "EGP",
    },
    {
        value: "Tunisia",
        label: "Tunisia",
        currency: "TND",
    },
];

const currencies = [
    "EUR",
    "USD",
    "GBP",
    "CAD",
    "LYD",
    "AED",
    "SAR",
    "EGP",
    "TND",
];

const steps = [
    {
        title: "Store Identity",
        description:
            "Name and describe your store.",
        icon: Store,
    },
    {
        title: "Regional Settings",
        description:
            "Choose your country and currency.",
        icon: Globe2,
    },
    {
        title: "Contact Details",
        description:
            "Add customer-facing contact information.",
        icon: Mail,
    },
];

function generateSlugPreview(
    name: string,
): string {
    return name
        .normalize("NFKC")
        .trim()
        .toLowerCase()
        .replace(
            /[^\p{L}\p{N}]+/gu,
            "-",
        )
        .replace(/^-+|-+$/g, "");
}

export default function MerchantOnboardingPage() {
    const { getToken } = useAuth();

    const {
        addMerchant,
    } = useMerchant();

    const navigate = useNavigate();

    const [step, setStep] =
        useState(0);

    const [name, setName] =
        useState("");

    const [description, setDescription] =
        useState("");

    const [category, setCategory] =
        useState<MerchantCategory | "">("");

    const [country, setCountry] =
        useState("");

    const [currencyCode, setCurrencyCode] =
        useState("");

    const [cashEnabled, setCashEnabled] =
        useState(true);

    const [bankTransferEnabled, setBankTransferEnabled] =
        useState(false);

    const [bankName, setBankName] =
        useState("");

    const [accountHolderName, setAccountHolderName] =
        useState("");

    const [accountNumber, setAccountNumber] =
        useState("");

    const [iban, setIban] =
        useState("");

    const [contactEmail, setContactEmail] =
        useState("");

    const [contactPhone, setContactPhone] =
        useState("");

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const [createdMerchant, setCreatedMerchant] =
        useState<Merchant | null>(null);

    const slugPreview = useMemo(
        () => generateSlugPreview(name),
        [name],
    );

    function validateCurrentStep(): boolean {
        setError(null);

        if (step === 0) {
            if (!name.trim()) {
                setError(
                    "Store name is required.",
                );
                return false;
            }

            if (!slugPreview) {
                setError(
                    "The store name cannot generate a valid URL.",
                );
                return false;
            }

            if (!description.trim()) {
                setError(
                    "Store description is required.",
                );
                return false;
            }

            if (!category) {
                setError(
                    "Select a store category.",
                );
                return false;
            }
        }

        if (step === 1) {
            if (!country) {
                setError(
                    "Select your store country.",
                );
                return false;
            }

            if (!currencyCode) {
                setError(
                    "Select your store currency.",
                );
                return false;
            }

            if (!cashEnabled && !bankTransferEnabled) {
                setError(
                    "Enable at least one payment method.",
                );
                return false;
            }

            if (bankTransferEnabled) {
                if (!bankName.trim()) {
                    setError(
                        "Bank name is required when bank transfer is enabled.",
                    );
                    return false;
                }

                if (!accountHolderName.trim()) {
                    setError(
                        "Account holder name is required when bank transfer is enabled.",
                    );
                    return false;
                }

                if (!accountNumber.trim() && !iban.trim()) {
                    setError(
                        "Provide an account number or IBAN.",
                    );
                    return false;
                }
            }
        }

        if (step === 2) {
            const normalizedEmail =
                contactEmail.trim();

            if (!normalizedEmail) {
                setError(
                    "Contact email is required.",
                );
                return false;
            }

            if (
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                    normalizedEmail,
                )
            ) {
                setError(
                    "Enter a valid contact email.",
                );
                return false;
            }

            if (!contactPhone.trim()) {
                setError(
                    "Contact phone number is required.",
                );
                return false;
            }
        }

        return true;
    }

    function goNext() {
        if (!validateCurrentStep()) {
            return;
        }

        setStep((current) =>
            Math.min(
                current + 1,
                steps.length - 1,
            ),
        );
    }

    function handleCountryChange(
        selectedCountry: string,
    ) {
        setCountry(selectedCountry);

        const match = countries.find(
            (item) =>
                item.value ===
                selectedCountry,
        );

        if (match) {
            setCurrencyCode(
                match.currency,
            );
        }
    }

    async function handleCreateStore() {
        if (step !== 2) {
            return;
        }

        if (!validateCurrentStep()) {
            return;
        }

        if (!category) {
            setError(
                "Select a store category.",
            );
            return;
        }

        try {
            setSubmitting(true);
            setError(null);

            let merchant = createdMerchant;

            if (!merchant) {
                merchant = await createMerchant(
                    getToken,
                    {
                        name: name.trim(),
                        description:
                            description.trim(),

                        /*
                        * This is now the exact Java
                        * enum value, such as ELECTRONICS.
                        */
                        category,

                        country,
                        currencyCode,

                        contactEmail:
                            contactEmail
                                .trim()
                                .toLowerCase(),

                        contactPhone: toLibyanInternationalPhone(contactPhone),
                    },
                );

                setCreatedMerchant(merchant);
            }

            await updateMerchantPaymentSettings(
                getToken,
                merchant.id,
                {
                    cashEnabled,
                    bankTransferEnabled,
                    bankName: bankTransferEnabled
                        ? bankName.trim()
                        : null,
                    accountHolderName: bankTransferEnabled
                        ? accountHolderName.trim()
                        : null,
                    accountNumber: bankTransferEnabled
                        ? accountNumber.trim() || null
                        : null,
                    iban: bankTransferEnabled
                        ? iban.trim() || null
                        : null,
                },
            );

            addMerchant(merchant);

            navigate(
                "/dashboard",
                {
                    replace: true,
                },
            );
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not create your store.",
            );
        } finally {
            setSubmitting(false);
        }
    }

    const CurrentStepIcon =
        steps[step].icon;

    return (
        <div className="relative min-h-screen bg-[#070a13] px-4 pb-8 pt-20 text-slate-100 sm:px-6 lg:px-8 lg:py-8">
            <LanguageSwitcher className="absolute end-5 top-5 z-20 sm:end-8 sm:top-8" />

            <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl overflow-hidden rounded-3xl border border-slate-800 bg-[#0b0f1a] shadow-2xl lg:grid-cols-[340px_1fr]">
                <aside className="border-b border-slate-800 bg-slate-950/50 p-6 sm:p-8 lg:border-b-0 lg:border-r">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600 font-bold text-white">
                            P
                        </div>

                        <div>
                            <p className="font-bold text-white">
                                Platform
                            </p>

                            <p className="text-xs text-slate-500">
                                Create your commerce workspace
                            </p>
                        </div>
                    </div>

                    <div className="mt-10">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
                            Store setup
                        </p>

                        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
                            Let&apos;s build your store
                        </h1>

                        <p className="mt-3 text-sm leading-6 text-slate-400">
                            Complete these three steps to
                            create your merchant workspace.
                        </p>
                    </div>

                    <div className="mt-9 space-y-3">
                        {steps.map(
                            (
                                item,
                                index,
                            ) => {
                                const Icon =
                                    item.icon;

                                const completed =
                                    index < step;

                                const active =
                                    index === step;

                                return (
                                    <div
                                        key={
                                            item.title
                                        }
                                        className={[
                                            "flex gap-3 rounded-2xl border p-4 transition",
                                            active
                                                ? "border-violet-500/40 bg-violet-500/10"
                                                : "border-transparent",
                                        ].join(
                                            " ",
                                        )}
                                    >
                                        <div
                                            className={[
                                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                                                completed
                                                    ? "bg-emerald-500/10 text-emerald-300"
                                                    : active
                                                      ? "bg-violet-600 text-white"
                                                      : "bg-slate-900 text-slate-500",
                                            ].join(
                                                " ",
                                            )}
                                        >
                                            {completed ? (
                                                <Check
                                                    size={
                                                        18
                                                    }
                                                />
                                            ) : (
                                                <Icon
                                                    size={
                                                        18
                                                    }
                                                />
                                            )}
                                        </div>

                                        <div>
                                            <p
                                                className={[
                                                    "text-sm font-semibold",
                                                    active ||
                                                    completed
                                                        ? "text-white"
                                                        : "text-slate-500",
                                                ].join(
                                                    " ",
                                                )}
                                            >
                                                {
                                                    item.title
                                                }
                                            </p>

                                            <p className="mt-1 text-xs leading-5 text-slate-500">
                                                {
                                                    item.description
                                                }
                                            </p>
                                        </div>
                                    </div>
                                );
                            },
                        )}
                    </div>
                </aside>

                <main className="flex flex-col p-6 sm:p-10 lg:p-12">
                    <div className="flex-1">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
                            <CurrentStepIcon
                                size={23}
                            />
                        </div>

                        <p className="mt-6 text-sm font-semibold text-violet-300">
                            Step {step + 1} of{" "}
                            {steps.length}
                        </p>

                        <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                            {
                                steps[step]
                                    .title
                            }
                        </h2>

                        <p className="mt-2 text-sm text-slate-400">
                            {
                                steps[step]
                                    .description
                            }
                        </p>

                        {error && (
                            <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                                {error}
                            </div>
                        )}

                        <div className="mt-8">
                            {step === 0 && (
                                <div className="space-y-5">
                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            Store
                                            name
                                        </span>

                                        <input
                                            value={
                                                name
                                            }
                                            onChange={(
                                                event,
                                            ) =>
                                                setName(
                                                    event
                                                        .target
                                                        .value,
                                                )
                                            }
                                            maxLength={
                                                150
                                            }
                                            placeholder="Enter your store name"
                                            autoFocus
                                            className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                                        />
                                    </label>

                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            Slug
                                        </span>

                                        <input
                                            value={slugPreview}
                                            readOnly
                                            tabIndex={-1}
                                            placeholder="generated-store-slug"
                                            className="mt-2 h-12 w-full cursor-not-allowed rounded-xl border border-slate-800 bg-slate-950/60 px-4 text-sm text-slate-500 outline-none"
                                        />

                                        <p className="mt-2 text-xs text-slate-500">
                                            Generated automatically from the
                                            store name and cannot be edited.
                                        </p>
                                    </label>

                                    <label className="block">
                                        <div className="flex justify-between">
                                            <span className="text-sm font-medium text-slate-300">
                                                Description
                                            </span>

                                            <span className="text-xs text-slate-600">
                                                {
                                                    description.length
                                                }
                                                /500
                                            </span>
                                        </div>

                                        <textarea
                                            value={
                                                description
                                            }
                                            onChange={(
                                                event,
                                            ) =>
                                                setDescription(
                                                    event
                                                        .target
                                                        .value,
                                                )
                                            }
                                            maxLength={
                                                500
                                            }
                                            rows={5}
                                            placeholder="Tell customers what your store offers..."
                                            className="mt-2 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                                        />
                                    </label>

                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            Category
                                        </span>

                                        <div className="relative mt-2">
                                            <Tags
                                                size={
                                                    17
                                                }
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                                            />

                                            <select
                                                value={category}
                                                onChange={(event) =>
                                                    setCategory(
                                                        event.target.value as
                                                            | MerchantCategory
                                                            | "",
                                                    )
                                                }
                                                className="h-12 w-full appearance-none rounded-xl border border-slate-700 bg-slate-950 pl-11 pr-4 text-sm text-white outline-none focus:border-violet-500"
                                            >
                                                <option value="">
                                                    Select a category
                                                </option>

                                                {categories.map((item) => (
                                                    <option
                                                        key={item.value}
                                                        value={item.value}
                                                    >
                                                        {item.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </label>
                                </div>
                            )}

                            {step === 1 && (
                                <div className="space-y-5">
                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            Country
                                        </span>

                                        <div className="relative mt-2">
                                            <MapPin
                                                size={
                                                    17
                                                }
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                                            />

                                            <select
                                                value={
                                                    country
                                                }
                                                onChange={(
                                                    event,
                                                ) =>
                                                    handleCountryChange(
                                                        event
                                                            .target
                                                            .value,
                                                    )
                                                }
                                                className="h-12 w-full appearance-none rounded-xl border border-slate-700 bg-slate-950 pl-11 pr-4 text-sm text-white outline-none focus:border-violet-500"
                                            >
                                                <option value="">
                                                    Select
                                                    country
                                                </option>

                                                {countries.map(
                                                    (
                                                        item,
                                                    ) => (
                                                        <option
                                                            key={
                                                                item.value
                                                            }
                                                            value={
                                                                item.value
                                                            }
                                                        >
                                                            {
                                                                item.label
                                                            }
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        </div>
                                    </label>

                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            Default
                                            currency
                                        </span>

                                        <select
                                            value={
                                                currencyCode
                                            }
                                            onChange={(
                                                event,
                                            ) =>
                                                setCurrencyCode(
                                                    event
                                                        .target
                                                        .value,
                                                )
                                            }
                                            className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                                        >
                                            <option value="">
                                                Select
                                                currency
                                            </option>

                                            {currencies.map(
                                                (
                                                    currency,
                                                ) => (
                                                    <option
                                                        key={
                                                            currency
                                                        }
                                                        value={
                                                            currency
                                                        }
                                                    >
                                                        {
                                                            currency
                                                        }
                                                    </option>
                                                ),
                                            )}
                                        </select>

                                        <p className="mt-2 text-xs leading-5 text-slate-500">
                                            This will be
                                            the default
                                            currency for
                                            products and
                                            orders.
                                        </p>
                                    </label>

                                    <section className="rounded-2xl border border-slate-800 bg-slate-950/40 p-5">
                                        <div>
                                            <h3 className="text-sm font-semibold text-white">
                                                Payment methods
                                            </h3>

                                            <p className="mt-1 text-xs leading-5 text-slate-500">
                                                Choose how customers can pay for storefront orders.
                                            </p>
                                        </div>

                                        <div className="mt-5 grid gap-3 sm:grid-cols-2">
                                            <label
                                                className={[
                                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
                                                    cashEnabled
                                                        ? "border-violet-500/40 bg-violet-500/10"
                                                        : "border-slate-800 bg-slate-950/60 hover:border-slate-700",
                                                ].join(" ")}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={cashEnabled}
                                                    onChange={(event) =>
                                                        setCashEnabled(
                                                            event.target.checked,
                                                        )
                                                    }
                                                    className="mt-1 h-4 w-4 shrink-0 accent-violet-600"
                                                />

                                                <span>
                                                    <span className="flex items-center gap-2 text-sm font-semibold text-white">
                                                        <Banknote size={17} />
                                                        Cash on delivery
                                                    </span>

                                                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                                                        Customers pay when the order is delivered.
                                                    </span>
                                                </span>
                                            </label>

                                            <label
                                                className={[
                                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
                                                    bankTransferEnabled
                                                        ? "border-violet-500/40 bg-violet-500/10"
                                                        : "border-slate-800 bg-slate-950/60 hover:border-slate-700",
                                                ].join(" ")}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={bankTransferEnabled}
                                                    onChange={(event) =>
                                                        setBankTransferEnabled(
                                                            event.target.checked,
                                                        )
                                                    }
                                                    className="mt-1 h-4 w-4 shrink-0 accent-violet-600"
                                                />

                                                <span>
                                                    <span className="flex items-center gap-2 text-sm font-semibold text-white">
                                                        <Landmark size={17} />
                                                        Bank transfer
                                                    </span>

                                                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                                                        Bank transfer customers receive your account details at checkout. Digital orders require an uploaded transfer receipt before payment can be approved.
                                                    </span>
                                                </span>
                                            </label>
                                        </div>

                                        {bankTransferEnabled && (
                                            <div className="mt-5 grid gap-4 border-t border-slate-800 pt-5 sm:grid-cols-2">
                                                <label className="block">
                                                    <span className="text-sm font-medium text-slate-300">
                                                        Bank name
                                                    </span>

                                                    <input
                                                        value={bankName}
                                                        onChange={(event) =>
                                                            setBankName(
                                                                event.target.value,
                                                            )
                                                        }
                                                        maxLength={120}
                                                        dir="auto"
                                                        className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                                                    />
                                                </label>

                                                <label className="block">
                                                    <span className="text-sm font-medium text-slate-300">
                                                        Account holder name
                                                    </span>

                                                    <input
                                                        value={accountHolderName}
                                                        onChange={(event) =>
                                                            setAccountHolderName(
                                                                event.target.value,
                                                            )
                                                        }
                                                        maxLength={160}
                                                        dir="auto"
                                                        className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                                                    />
                                                </label>

                                                <label className="block">
                                                    <span className="text-sm font-medium text-slate-300">
                                                        Account number
                                                    </span>

                                                    <input
                                                        value={accountNumber}
                                                        onChange={(event) =>
                                                            setAccountNumber(
                                                                event.target.value,
                                                            )
                                                        }
                                                        maxLength={80}
                                                        autoComplete="off"
                                                        dir="ltr"
                                                        className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                                                    />
                                                </label>

                                                <label className="block">
                                                    <span className="text-sm font-medium text-slate-300">
                                                        IBAN
                                                    </span>

                                                    <input
                                                        value={iban}
                                                        onChange={(event) =>
                                                            setIban(
                                                                event.target.value,
                                                            )
                                                        }
                                                        maxLength={80}
                                                        autoComplete="off"
                                                        dir="ltr"
                                                        className="mt-2 h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                                                    />
                                                </label>
                                            </div>
                                        )}
                                    </section>
                                </div>
                            )}

                            {step === 2 && (
                                <div className="space-y-5">
                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            Contact
                                            email
                                        </span>

                                        <div className="relative mt-2">
                                            <Mail
                                                size={
                                                    17
                                                }
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                                            />

                                            <input
                                                type="email"
                                                value={
                                                    contactEmail
                                                }
                                                onChange={(
                                                    event,
                                                ) =>
                                                    setContactEmail(
                                                        event
                                                            .target
                                                            .value,
                                                    )
                                                }
                                                placeholder="support@store.com"
                                                className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                                            />
                                        </div>
                                    </label>

                                    <label className="block">
                                        <span className="text-sm font-medium text-slate-300">
                                            Contact
                                            phone
                                        </span>

                                        <div className="relative mt-2">
                                            <Phone
                                                size={
                                                    17
                                                }
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                                            />

                                            <span className="absolute left-11 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-300">
                                                {LIBYAN_DIALING_CODE}
                                            </span>
                                            <input
                                                type="tel"
                                                value={
                                                    contactPhone
                                                }
                                                onChange={(
                                                    event,
                                                ) =>
                                                    setContactPhone(
                                                        normalizeLibyanLocalPhone(event.target.value),
                                                    )
                                                }
                                                inputMode="numeric"
                                                autoComplete="tel-national"
                                                maxLength={9}
                                                placeholder="9XXXXXXXX"
                                                className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 pl-24 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                                            />
                                        </div>

                                        <p className="mt-2 text-xs text-slate-500">
                                            Enter the Libyan number without the country code.
                                        </p>
                                    </label>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="mt-10 flex items-center justify-between border-t border-slate-800 pt-6">
                        <button
                            type="button"
                            onClick={() =>
                                setStep((current,) =>
                                        Math.max(
                                            current -
                                                1,
                                            0,
                                        ),
                                )
                            }
                            disabled={
                                step === 0 ||
                                submitting
                            }
                            className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-400 hover:bg-slate-800 hover:text-white disabled:invisible"
                        >
                            <ArrowLeft size={17}/>
                            Back
                        </button>

                        {step < steps.length - 1 ? (
                            <button
                                type="button"
                                onClick={goNext}
                                className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
                            >
                                Continue
                                <ArrowRight size={17}
                                />
                            </button>
                        ) : (
                            <button
                                key="create-store-button"
                                type="button"
                                onClick={() => {
                                    void handleCreateStore();
                                }}
                                disabled={submitting}
                                className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {submitting
                                    ? "Creating store..."
                                    : "Create store"}

                                {!submitting && (
                                    <ArrowRight
                                        size={
                                            17
                                        }
                                    />
                                )}
                            </button>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}

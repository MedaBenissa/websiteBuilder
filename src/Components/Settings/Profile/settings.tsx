import {
    useEffect,
    useMemo,
    useState,
    type FormEvent,
} from "react";

import {
    useAuth,
    useUser,
} from "@clerk/react";

import {
    updateCurrentUser,
} from "../../../services/userApi";

import {
    useCurrentUser,
} from "../../../Context/CurrentUserContext";

export default function ProfileSettings() {
    const { getToken } = useAuth();

    const {
        user: clerkUser,
        isLoaded: clerkLoaded,
    } = useUser();

    const {
        currentUser,
        loading,
        error: profileLoadError,
        updateCurrentUserCache,
    } = useCurrentUser();

    const [firstName, setFirstName] =
        useState("");

    const [lastName, setLastName] =
        useState("");

    const [phoneNumber, setPhoneNumber] =
        useState("");

    const [saving, setSaving] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const [warning, setWarning] =
        useState<string | null>(null);

    const [success, setSuccess] =
        useState<string | null>(null);

    useEffect(() => {
        if (!currentUser) {
            return;
        }

        setFirstName(
            currentUser.firstName ?? "",
        );

        setLastName(
            currentUser.lastName ?? "",
        );

        setPhoneNumber(
            currentUser.phoneNumber ?? "",
        );
    }, [
        currentUser?.id,
        currentUser?.firstName,
        currentUser?.lastName,
        currentUser?.phoneNumber,
    ]);

    const normalizedFirstName =
        firstName.trim();

    const normalizedLastName =
        lastName.trim();

    const normalizedPhoneNumber =
        phoneNumber.trim();

    const hasChanges = useMemo(() => {
        if (!currentUser) {
            return false;
        }

        return (
            normalizedFirstName !==
                currentUser.firstName ||
            normalizedLastName !==
                currentUser.lastName ||
            normalizedPhoneNumber !==
                (currentUser.phoneNumber ?? "")
        );
    }, [
        currentUser,
        normalizedFirstName,
        normalizedLastName,
        normalizedPhoneNumber,
    ]);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        setError(null);
        setWarning(null);
        setSuccess(null);

        if (
            !normalizedFirstName ||
            !normalizedLastName
        ) {
            setError(
                "First name and last name are required.",
            );
            return;
        }

        /*
         * E.164-style international format:
         * + followed by 8 to 15 digits.
         */
        if (
            normalizedPhoneNumber &&
            !/^\+[1-9]\d{7,14}$/.test(
                normalizedPhoneNumber,
            )
        ) {
            setError(
                "Use international format, for example +31612345678.",
            );
            return;
        }

        if (!clerkLoaded || !clerkUser) {
            setError(
                "Your authentication profile is unavailable.",
            );
            return;
        }

        try {
            setSaving(true);
            setError(null);
            setWarning(null);
            setSuccess(null);

            const clerkNameChanged =
                clerkUser.firstName !== normalizedFirstName ||
                clerkUser.lastName !== normalizedLastName;

            // Update Spring Boot.
            await updateCurrentUser(getToken, {
                firstName: normalizedFirstName,
                lastName: normalizedLastName,
                phoneNumber: normalizedPhoneNumber,
            });

            // Update local context without another GET request.
            updateCurrentUserCache({
                firstName: normalizedFirstName,
                lastName: normalizedLastName,
                phoneNumber:
                    normalizedPhoneNumber || null,
            });

            // Only contact Clerk when the name actually changed.
            if (clerkNameChanged) {
                try {
                    await clerkUser.update({
                        firstName: normalizedFirstName,
                        lastName: normalizedLastName,
                    });

                    // Do not call clerkUser.reload().
                } catch {

                    setWarning(
                        "Your platform profile was saved, but the authentication display name could not be synchronized.",
                    );

                    return;
                }
            }

            setSuccess(
                "Your profile was updated successfully.",
            );
        } catch (exception) {
            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not update your profile.",
            );
        } finally {
            setSaving(false);
        }
    }

    if (loading && !currentUser) {
        return (
            <p className="text-sm text-slate-400">
                Loading profile...
            </p>
        );
    }

    if (!currentUser) {
        return (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                {profileLoadError ??
                    "Your profile could not be loaded."}
            </div>
        );
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-6"
        >
            <div>
                <h2 className="text-lg font-semibold text-white">
                    Profile information
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                    Update your personal and contact
                    information.
                </p>
            </div>

            {error && (
                <div
                    role="alert"
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
                >
                    {error}
                </div>
            )}

            {warning && (
                <div
                    role="alert"
                    className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300"
                >
                    {warning}
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
                >
                    {success}
                </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                    <span className="text-sm font-medium text-slate-300">
                        First name
                    </span>

                    <input
                        type="text"
                        value={firstName}
                        onChange={(event) =>
                            setFirstName(
                                event.target.value,
                            )
                        }
                        required
                        maxLength={100}
                        autoComplete="given-name"
                        className="mt-2 h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                    />
                </label>

                <label className="block">
                    <span className="text-sm font-medium text-slate-300">
                        Last name
                    </span>

                    <input
                        type="text"
                        value={lastName}
                        onChange={(event) =>
                            setLastName(
                                event.target.value,
                            )
                        }
                        required
                        maxLength={100}
                        autoComplete="family-name"
                        className="mt-2 h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-violet-500"
                    />
                </label>
            </div>

            <label className="block">
                <span className="text-sm font-medium text-slate-300">
                    Email address
                </span>

                <input
                    type="email"
                    value={currentUser.email}
                    readOnly
                    disabled
                    className="mt-2 h-11 w-full cursor-not-allowed rounded-xl border border-slate-800 bg-slate-950/60 px-4 text-sm text-slate-500"
                />

                <p className="mt-2 text-xs text-slate-500">
                    Email changes are managed through
                    your authentication account.
                </p>
            </label>

            <label className="block">
                <span className="text-sm font-medium text-slate-300">
                    Contact phone number
                </span>

                <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(event) =>
                        setPhoneNumber(
                            event.target.value,
                        )
                    }
                    placeholder="+31612345678"
                    maxLength={30}
                    autoComplete="tel"
                    inputMode="tel"
                    className="mt-2 h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                />

                <p className="mt-2 text-xs leading-5 text-slate-500">
                    Use international format. This is
                    stored as a platform contact number.
                    Leave it empty to remove it.
                </p>
            </label>

            <div className="flex justify-end border-t border-slate-800 pt-6">
                <button
                    type="submit"
                    disabled={
                        saving || !hasChanges
                    }
                    className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {saving
                        ? "Saving..."
                        : "Save changes"}
                </button>
            </div>
        </form>
    );
}

import {
    useState,
    type FormEvent,
} from "react";

import {
    useAuth,
    useUser,
    useReverification,
} from "@clerk/react";

import {
    isReverificationCancelledError,
} from "@clerk/react/errors";

import {
    AlertTriangle,
    Trash2,
} from "lucide-react";

import {
    deleteCurrentUserWithToken,
} from "../../services/userApi";

import {
    useCurrentUser,
} from "../../Context/CurrentUserContext";

export default function SecuritySettings() {
    const {
        getToken,
    } = useAuth();

    const {
        user: clerkUser,
        isLoaded: clerkLoaded,
    } = useUser();

    const deleteClerkAccount =
    useReverification(async () => {
        if (!clerkUser) {
            throw new Error(
                "Your Clerk account is unavailable.",
            );
        }

        await clerkUser.delete();
    });

    const { currentUser } =
        useCurrentUser();

    const [understood, setUnderstood] =
        useState(false);

    const [confirmation, setConfirmation] =
        useState("");

    const [deleting, setDeleting] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const accountEmail =
        currentUser?.email ??
        clerkUser?.primaryEmailAddress
            ?.emailAddress ??
        "";

    const emailMatches =
        confirmation.trim().toLowerCase() ===
        accountEmail.trim().toLowerCase();

    const deletionConfirmed =
        understood &&
        Boolean(accountEmail) &&
        emailMatches;

    async function handleDelete(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        setError(null);

        if (!deletionConfirmed) {
            setError(
                "Confirm the warning and enter your exact email address.",
            );
            return;
        }

        if (
            !clerkLoaded ||
            !clerkUser
        ) {
            setError(
                "Your authentication account is unavailable.",
            );
            return;
        }

        const finalConfirmation =
            window.confirm(
                "This permanently deletes your account and platform profile. This action cannot be undone. Continue?",
            );

        if (!finalConfirmation) {
            return;
        }

        try {
            setDeleting(true);

            /*
            * Capture the backend token before Clerk
            * deletes the account and its session.
            */
            const token = await getToken({
                skipCache: true,
            });

            if (!token) {
                throw new Error(
                    "Could not retrieve an authentication token.",
                );
            }

            /*
            * Clerk displays the reverification modal.
            * The delete call is automatically retried
            * after successful verification.
            */
            await deleteClerkAccount();

            /*
            * Clerk deletion succeeded, so now clean up
            * the local database using the captured token.
            */
            await deleteCurrentUserWithToken(
                token,
            );

            window.location.assign(
                "/sign-in",
            );
        } catch (exception) {
            if (
                isReverificationCancelledError(
                    exception,
                )
            ) {
                setError(
                    "Account deletion was cancelled. No changes were made.",
                );

                return;
            }

            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not delete your account.",
            );
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-lg font-semibold text-white">
                    Security
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                    Manage sensitive account actions.
                </p>
            </div>

            <section className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6">
                <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">
                        <Trash2 size={21} />
                    </div>

                    <div>
                        <h3 className="font-semibold text-white">
                            Delete account
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-slate-400">
                            This permanently removes your
                            platform profile and
                            authentication account.
                        </p>
                    </div>
                </div>

                <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                    <AlertTriangle
                        size={19}
                        className="mt-0.5 shrink-0 text-amber-300"
                    />

                    <p className="text-sm leading-6 text-amber-200/80">
                        Orders, customer records, products,
                        integrations, and other owned data
                        may also become unavailable. Make
                        sure you have exported anything
                        important first.
                    </p>
                </div>

                <form
                    onSubmit={handleDelete}
                    className="mt-6 space-y-5"
                >
                    {error && (
                        <div
                            role="alert"
                            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm leading-6 text-rose-300"
                        >
                            {error}
                        </div>
                    )}

                    <label className="flex items-start gap-3">
                        <input
                            type="checkbox"
                            checked={understood}
                            onChange={(event) =>
                                setUnderstood(
                                    event.target
                                        .checked,
                                )
                            }
                            className="mt-1 h-4 w-4 accent-rose-500"
                        />

                        <span className="text-sm leading-6 text-slate-300">
                            I understand that this action
                            is permanent and cannot be
                            undone.
                        </span>
                    </label>

                    <label className="block">
                        <span className="text-sm font-medium text-slate-300">
                            Enter{" "}
                            <strong className="text-white">
                                {accountEmail}
                            </strong>{" "}
                            to confirm
                        </span>

                        <input
                            type="email"
                            value={confirmation}
                            onChange={(event) =>
                                setConfirmation(
                                    event.target
                                        .value,
                                )
                            }
                            autoComplete="off"
                            spellCheck={false}
                            placeholder={accountEmail}
                            className="mt-2 h-11 w-full rounded-xl border border-rose-500/30 bg-slate-950 px-4 text-sm text-white outline-none placeholder:text-slate-700 focus:border-rose-500"
                        />
                    </label>

                    <button
                        type="submit"
                        disabled={
                            !deletionConfirmed ||
                            deleting
                        }
                        className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {deleting
                            ? "Deleting account..."
                            : "Permanently delete account"}
                    </button>
                </form>
            </section>
        </div>
    );
}

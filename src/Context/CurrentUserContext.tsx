import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    useAuth,
    useUser,
} from "@clerk/react";

import {
    ensureCurrentUser,
    type BackendUser,
} from "../services/userApi";

interface CurrentUserContextValue {
    currentUser: BackendUser | null;
    loading: boolean;
    error: string | null;

    initializeCurrentUser: () => Promise<void>;

    updateCurrentUserCache: (
        updates: Partial<BackendUser>,
    ) => void;
}

const CurrentUserContext =
    createContext<CurrentUserContextValue | null>(
        null,
    );

interface CurrentUserProviderProps {
    children: ReactNode;
}

export function CurrentUserProvider({
    children,
}: CurrentUserProviderProps) {
    const {
        getToken,
        isLoaded: authLoaded,
        isSignedIn,
    } = useAuth();

    const {
        user: clerkUser,
        isLoaded: clerkUserLoaded,
    } = useUser();

    const [currentUser, setCurrentUser] =
        useState<BackendUser | null>(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState<string | null>(null);

    /*
     * Prevent another initialization request when
     * Clerk updates the same user's first or last name.
     */
    const initializedUserIdRef =
        useRef<string | null>(null);

    const initializeCurrentUser =
        useCallback(async () => {
            if (
                !authLoaded ||
                !clerkUserLoaded ||
                !isSignedIn ||
                !clerkUser
            ) {
                return;
            }

            const email =
                clerkUser.primaryEmailAddress
                    ?.emailAddress;

            const firstName =
                clerkUser.firstName?.trim();

            const lastName =
                clerkUser.lastName?.trim();

            const phoneNumber =
                clerkUser.primaryPhoneNumber
                    ?.phoneNumber ?? null;

            if (!email) {
                setCurrentUser(null);
                setLoading(false);

                setError(
                    "Your authentication account does not have a primary email address.",
                );

                return;
            }

            if (!firstName || !lastName) {
                setCurrentUser(null);
                setLoading(false);

                setError(
                    "Your authentication account is missing a first name or last name.",
                );

                return;
            }

            setLoading(true);
            setError(null);

            try {
                /*
                 * One request only:
                 *
                 * Existing user -> backend returns it.
                 * Missing user  -> backend creates and returns it.
                 */
                const backendUser =
                    await ensureCurrentUser(
                        getToken,
                        {
                            email,
                            firstName,
                            lastName,
                            phoneNumber,
                        },
                    );

                setCurrentUser(backendUser);
            } catch (exception) {
                setCurrentUser(null);

                setError(
                    exception instanceof Error
                        ? exception.message
                        : "Could not initialize your profile.",
                );

                throw exception;
            } finally {
                setLoading(false);
            }
        }, [
            authLoaded,
            clerkUserLoaded,
            isSignedIn,
            clerkUser,
            getToken,
        ]);

    useEffect(() => {
        if (
            !authLoaded ||
            !clerkUserLoaded ||
            !isSignedIn ||
            !clerkUser
        ) {
            return;
        }

        if (
            initializedUserIdRef.current ===
            clerkUser.id
        ) {
            return;
        }

        initializedUserIdRef.current =
            clerkUser.id;

        void initializeCurrentUser().catch(
            () => {
                /*
                 * Allow the user to retry after a
                 * failed initialization request.
                 */
                initializedUserIdRef.current =
                    null;
            },
        );
    }, [
        authLoaded,
        clerkUserLoaded,
        isSignedIn,
        clerkUser?.id,
        initializeCurrentUser,
    ]);

    const updateCurrentUserCache =
        useCallback(
            (
                updates: Partial<BackendUser>,
            ) => {
                setCurrentUser(
                    (previousUser) => {
                        if (!previousUser) {
                            return previousUser;
                        }

                        return {
                            ...previousUser,
                            ...updates,
                        };
                    },
                );
            },
            [],
        );

    const contextValue = useMemo(
        () => ({
            currentUser,
            loading,
            error,
            initializeCurrentUser,
            updateCurrentUserCache,
        }),
        [
            currentUser,
            loading,
            error,
            initializeCurrentUser,
            updateCurrentUserCache,
        ],
    );

    if (
        !authLoaded ||
        !clerkUserLoaded ||
        (loading && !currentUser)
    ) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#070a13]">
                <p className="text-sm text-slate-400">
                    Loading your profile...
                </p>
            </div>
        );
    }

    if (error && !currentUser) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#070a13] px-6">
                <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-slate-900 p-6 text-center">
                    <h1 className="font-semibold text-white">
                        Profile unavailable
                    </h1>

                    <p className="mt-2 text-sm text-rose-300">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={() => {
                            initializedUserIdRef.current =
                                null;

                            void initializeCurrentUser().catch(
                                () => undefined,
                            );
                        }}
                        className="mt-5 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <CurrentUserContext.Provider
            value={contextValue}
        >
            {children}
        </CurrentUserContext.Provider>
    );
}

export function useCurrentUser() {
    const context = useContext(
        CurrentUserContext,
    );

    if (!context) {
        throw new Error(
            "useCurrentUser must be used inside CurrentUserProvider",
        );
    }

    return context;
}
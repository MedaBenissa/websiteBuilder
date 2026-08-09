import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    useRef,
    type ReactNode,
} from "react";

import {
    useAuth,
    useUser,
} from "@clerk/react";

import {
    getCurrentUserMerchants,
    type Merchant,
} from "../services/merchantApi";

interface MerchantContextValue {
    merchants: Merchant[];
    activeMerchant: Merchant | null;
    loading: boolean;
    error: string | null;

    addMerchant: (
        merchant: Merchant,
    ) => void;

    replaceMerchant: (
        merchant: Merchant,
    ) => void;

    refreshMerchants: () => Promise<void>;
}

const MerchantContext =
    createContext<MerchantContextValue | null>(
        null,
    );

interface MerchantProviderProps {
    children: ReactNode;
}

export function MerchantProvider({
    children,
}: MerchantProviderProps) {
    const {
        getToken,
        isLoaded: authLoaded,
        isSignedIn,
    } = useAuth();

    const {
        user,
        isLoaded: userLoaded,
    } = useUser();

    const initializedUserIdRef = useRef<string | null>(null);

    const clerkUserId = user?.id;

    const [merchants, setMerchants] =
        useState<Merchant[]>([]);

    const [activeMerchant, setActiveMerchant] =
        useState<Merchant | null>(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState<string | null>(null);

    const replaceMerchant =  useCallback(
        (
            updatedMerchant: Merchant,
        ) => {
            setMerchants((current) =>
                current.map((merchant) =>
                    merchant.id ===
                    updatedMerchant.id
                        ? updatedMerchant
                        : merchant,
                ),
            );

            setActiveMerchant(
                (currentMerchant) => {
                    if (
                        !currentMerchant ||
                        currentMerchant.id !==
                            updatedMerchant.id
                    ) {
                        return currentMerchant;
                    }

                    return updatedMerchant;
                },
            );
        },
        [],
    );

    const loadMerchants = useCallback(async () => {
        if (
            !authLoaded ||
            !userLoaded ||
            !isSignedIn ||
            !clerkUserId
        ) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const result =
                await getCurrentUserMerchants(
                    getToken,
                );

            setMerchants(result);
            setActiveMerchant(
                result[0] ?? null,
            );
        } catch (exception) {
            setMerchants([]);
            setActiveMerchant(null);

            setError(
                exception instanceof Error
                    ? exception.message
                    : "Could not load your stores.",
            );

            /*
            * Permit a retry when the request failed.
            */
            initializedUserIdRef.current =
                null;

            throw exception;
        } finally {
            setLoading(false);
        }
    }, [
        authLoaded,
        userLoaded,
        isSignedIn,
        clerkUserId,
        getToken,
    ]);

    useEffect(() => {
        if (
            !authLoaded ||
            !userLoaded ||
            !isSignedIn ||
            !clerkUserId
        ) {
            initializedUserIdRef.current =
                null;

            return;
        }

        if (
            initializedUserIdRef.current ===
            clerkUserId
        ) {
            return;
        }

        initializedUserIdRef.current =
            clerkUserId;

        void loadMerchants().catch(() => {
        });
    }, [
        authLoaded,
        userLoaded,
        isSignedIn,
        clerkUserId,
        loadMerchants,
    ]);

    const addMerchant =
        useCallback((merchant: Merchant) => {
            setMerchants((current) => {
                const alreadyExists =
                    current.some(
                        (item) =>
                            item.id === merchant.id,
                    );

                return alreadyExists
                    ? current
                    : [...current, merchant];
            });

            setActiveMerchant(merchant);
        }, []);

    const value = useMemo(
        () => ({
            merchants,
            activeMerchant,
            loading,
            error,
            addMerchant,
            replaceMerchant,
            refreshMerchants:
                loadMerchants,
        }),
        [
            merchants,
            activeMerchant,
            loading,
            error,
            addMerchant,
            replaceMerchant,
            loadMerchants,
        ],
    );

    return (
        <MerchantContext.Provider
            value={value}
        >
            {children}
        </MerchantContext.Provider>
    );
}

export function useMerchant() {
    const context = useContext(
        MerchantContext,
    );

    if (!context) {
        throw new Error(
            "useMerchant must be used inside MerchantProvider",
        );
    }

    return context;
}
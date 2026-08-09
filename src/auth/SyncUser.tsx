import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/react";

export default function BackendUserSync() {
    const {
        isLoaded: isAuthLoaded,
        isSignedIn,
        getToken,
    } = useAuth();

    const {
        isLoaded: isUserLoaded,
        user,
    } = useUser();

    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (
            !isAuthLoaded ||
            !isUserLoaded ||
            !isSignedIn ||
            !user
        ) {
            return;
        }

        const controller = new AbortController();

        const synchronizeUser = async () => {
            try {
                setError(null);

                const token = await getToken();

                if (!token) {
                    throw new Error(
                        "Clerk did not return a session token"
                    );
                }

                const response = await fetch(
                    `${import.meta.env.VITE_API_BASE_URL}/api/v1/users/me`,
                    {
                        method: "PUT",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            email:
                                user.primaryEmailAddress
                                    ?.emailAddress ?? null,

                            firstName:
                                user.firstName ?? null,

                            lastName:
                                user.lastName ?? null,

                            phoneNumber:
                                user.primaryPhoneNumber
                                    ?.phoneNumber ?? null,
                        }),
                        signal: controller.signal,
                    }
                );

                await response.text();

                if (!response.ok) {
                    throw new Error(
                        "User synchronization could not be completed"
                    );
                }
            } catch (exception) {
                if (
                    exception instanceof DOMException &&
                    exception.name === "AbortError"
                ) {
                    return;
                }

                setError(
                    "Could not synchronize the user. Please refresh and try again."
                );
            }
        };

        void synchronizeUser();

        return () => {
            controller.abort();
        };
    }, [
        isAuthLoaded,
        isUserLoaded,
        isSignedIn,
        user?.id,
        user?.firstName,
        user?.lastName,
        user?.primaryEmailAddress?.emailAddress,
        user?.primaryPhoneNumber?.phoneNumber,
        getToken,
    ]);

    if (!error) {
        return null;
    }

    return (
        <div className="fixed bottom-4 right-4 z-50 max-w-md rounded-lg border border-red-500/30 bg-red-950 p-4 text-sm text-red-200">
            {error}
        </div>
    );
}

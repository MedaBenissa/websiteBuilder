import {
    authenticatedRequest,
    requestWithToken,
    type GetTokenFunction,
} from "./apiClient";

export interface BackendUser {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string | null;
    status: string;
    role: string;
}

export interface EnsureCurrentUserPayload {
    email: string;
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
}

export interface UpdateUserPayload {
    firstName?: string;
    lastName?: string;

    /*
     * Send an empty string to remove the phone number.
     * A missing value means do not update it.
     */
    phoneNumber?: string;
}

/**
 * Finds the current backend user or creates
 * the user when no matching record exists.
 *
 * PUT /api/v1/users/me now returns the
 * complete backend user.
 */
export function ensureCurrentUser(
    getToken: GetTokenFunction,
    payload: EnsureCurrentUserPayload,
): Promise<BackendUser> {
    return authenticatedRequest<BackendUser>(
        getToken,
        "/api/v1/users/me",
        {
            method: "PUT",
            body: JSON.stringify(payload),
        },
    );
}

/**
 * Keep this method for explicit refreshes.
 * Do not call it during initial sign-in.
 */
export function getCurrentUser(
    getToken: GetTokenFunction,
): Promise<BackendUser> {
    return authenticatedRequest<BackendUser>(
        getToken,
        "/api/v1/users/me",
    );
}

export function updateCurrentUser(
    getToken: GetTokenFunction,
    payload: UpdateUserPayload,
): Promise<void> {
    return authenticatedRequest<void>(
        getToken,
        "/api/v1/users/me",
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        },
    );
}

export function deleteCurrentUser(
    getToken: GetTokenFunction,
): Promise<void> {
    return authenticatedRequest<void>(
        getToken,
        "/api/v1/users/me",
        {
            method: "DELETE",
        },
    );
}

/**
 * Used during account deletion after the token
 * has already been captured.
 */
export async function deleteCurrentUserWithToken(
    token: string,
): Promise<void> {
    try {
        await requestWithToken<void>(
            token,
            "/api/v1/users/me",
            {
                method: "DELETE",
            },
        );
    } catch (exception) {
        /*
         * Account deletion is idempotent.
         * A missing database user counts as deleted.
         */
        if (
            exception instanceof Error &&
            "status" in exception &&
            exception.status === 404
        ) {
            return;
        }

        throw exception;
    }
}
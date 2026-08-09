import {
    authenticatedRequest,
    publicRequest,
    type GetTokenFunction,
} from "./apiClient";

export type EzonePayConnectionStatus =
    | "Connected"
    | "WebhookConfigurationRequired"
    | "InvalidCredentials"
    | "Unavailable"
    | "Disabled";

export interface EzonePayPaymentMethod {
    id: number;
    name: string;
    logoUrl: string | null;
    online: boolean;
    method: string | null;
}

export interface EzonePayConnection {
    connected: boolean;
    checkoutReady: boolean;
    status: EzonePayConnectionStatus;
    apiKeyPrefix: string | null;
    webhookActive: boolean;
    webhookCallbackUrl: string | null;
    paymentMethods: EzonePayPaymentMethod[];
    excludedPaymentMethodIds: number[];
    lastVerifiedAt: string | null;
    lastReconciledAt: string | null;
    lastErrorCode: string | null;
    lastErrorMessage: string | null;
}

export interface EzonePayReconciliationResult {
    inspected: number;
    paid: number;
    expired: number;
    failed: number;
}

export type EzonePayProviderPaymentStatus =
    | "Creating"
    | "AwaitingPayment"
    | "Paid"
    | "Failed"
    | "Expired"
    | "Cancelled"
    | "VerificationRequired";

export interface EzonePayPublicPaymentStatus {
    orderId: number;
    providerStatus: EzonePayProviderPaymentStatus;
    paymentStatus: string;
    orderStatus: string;
    amountPaidOnline: number;
    cashDueOnDelivery: number;
    currency: string;
    paidAt: string | null;
    message: string;
}

function basePath(merchantId: number): string {
    return `/api/v1/merchants/${merchantId}/integrations/ezone-pay`;
}

type ConnectionRequestEntry = {
    promise: Promise<EzonePayConnection>;
    expiresAt: number;
};

const connectionRequests =
    new Map<number, ConnectionRequestEntry>();

const mutationRequests =
    new Map<string, Promise<unknown>>();

/*
 * React StrictMode intentionally mounts effects twice in development. Share
 * one short-lived GET promise so the integrations page does not contact the
 * backend twice during the same render cycle.
 */
const CONNECTION_REQUEST_DEDUPE_MS = 1_000;

function invalidateConnectionRequest(
    merchantId: number,
): void {
    connectionRequests.delete(merchantId);
}

function singleFlight<T>(
    key: string,
    operation: () => Promise<T>,
): Promise<T> {
    const existing = mutationRequests.get(key);

    if (existing) {
        return existing as Promise<T>;
    }

    const promise = operation().finally(() => {
        if (mutationRequests.get(key) === promise) {
            mutationRequests.delete(key);
        }
    });

    mutationRequests.set(
        key,
        promise as Promise<unknown>,
    );

    return promise;
}

export function getEzonePayConnection(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<EzonePayConnection> {
    const now = Date.now();
    const existing = connectionRequests.get(merchantId);

    if (
        existing &&
        existing.expiresAt > now
    ) {
        return existing.promise;
    }

    const promise =
        authenticatedRequest<EzonePayConnection>(
            getToken,
            basePath(merchantId),
        );

    connectionRequests.set(merchantId, {
        promise,
        expiresAt:
            now + CONNECTION_REQUEST_DEDUPE_MS,
    });

    void promise.catch(() => {
        const current =
            connectionRequests.get(merchantId);

        if (current?.promise === promise) {
            connectionRequests.delete(merchantId);
        }
    });

    return promise;
}

export function connectEzonePay(
    getToken: GetTokenFunction,
    merchantId: number,
    apiKey: string,
): Promise<EzonePayConnection> {
    invalidateConnectionRequest(merchantId);

    return singleFlight(
        `connect:${merchantId}`,
        () => authenticatedRequest<EzonePayConnection>(
            getToken,
            `${basePath(merchantId)}/connect`,
            {
                method: "POST",
                body: JSON.stringify({ apiKey }),
            },
        ),
    );
}

export function verifyEzonePayConnection(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<EzonePayConnection> {
    invalidateConnectionRequest(merchantId);

    return singleFlight(
        `verify:${merchantId}`,
        () => authenticatedRequest<EzonePayConnection>(
            getToken,
            `${basePath(merchantId)}/verify`,
            { method: "POST" },
        ),
    );
}

export function updateEzonePaySettings(
    getToken: GetTokenFunction,
    merchantId: number,
    excludedPaymentMethodIds: number[],
): Promise<EzonePayConnection> {
    invalidateConnectionRequest(merchantId);

    return singleFlight(
        `settings:${merchantId}`,
        () => authenticatedRequest<EzonePayConnection>(
            getToken,
            `${basePath(merchantId)}/settings`,
            {
                method: "PUT",
                body: JSON.stringify({ excludedPaymentMethodIds }),
            },
        ),
    );
}

export function testEzonePayWebhook(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<EzonePayConnection> {
    invalidateConnectionRequest(merchantId);

    return singleFlight(
        `webhook-test:${merchantId}`,
        () => authenticatedRequest<EzonePayConnection>(
            getToken,
            `${basePath(merchantId)}/webhook/test`,
            { method: "POST" },
        ),
    );
}

export function reconcileEzonePay(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<EzonePayReconciliationResult> {
    return singleFlight(
        `reconcile:${merchantId}`,
        () => authenticatedRequest<EzonePayReconciliationResult>(
            getToken,
            `${basePath(merchantId)}/reconcile`,
            { method: "POST" },
        ),
    );
}

export function disconnectEzonePay(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<void> {
    invalidateConnectionRequest(merchantId);

    return singleFlight(
        `disconnect:${merchantId}`,
        () => authenticatedRequest<void>(
            getToken,
            basePath(merchantId),
            { method: "DELETE" },
        ),
    );
}

const publicStatusRequests = new Map<
    string,
    Promise<EzonePayPublicPaymentStatus>
>();

export function getPublicEzonePayStatus(
    merchantSlug: string,
    orderId: number,
    token: string,
): Promise<EzonePayPublicPaymentStatus> {
    const key = `${merchantSlug}:${orderId}:${token}`;
    const existing = publicStatusRequests.get(key);
    if (existing) return existing;

    const request = publicRequest<EzonePayPublicPaymentStatus>(
        `/api/public/storefronts/${encodeURIComponent(merchantSlug)}/orders/${orderId}/payment-status`,
        {
            headers: {
                "X-Payment-Status-Token": token,
            },
        },
    ).finally(() => {
        if (publicStatusRequests.get(key) === request) {
            publicStatusRequests.delete(key);
        }
    });

    publicStatusRequests.set(key, request);
    return request;
}

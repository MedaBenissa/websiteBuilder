import {
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export type ErpNextConnectionStatus =
    | "Connected"
    | "ReauthenticationRequired"
    | "Error";

export interface StartErpNextOAuthResponse {
    authorizationUrl: string;
    expiresAt: string;
}

export interface ErpNextConnection {
    id: number;
    merchantId: number;
    baseUrl: string;
    status: ErpNextConnectionStatus;
    connectedUserEmail: string | null;
    connectedUserName: string | null;
    selectedCompany: string | null;
    selectedWarehouse: string | null;
    selectedPaymentMode: string | null;
    selectedReceivingAccount: string | null;
    accessTokenExpiresAt: string | null;
    lastVerifiedAt: string;
    lastSyncAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface ErpNextProductPreviewItem {
    itemCode: string;
    itemName: string;
    description: string | null;
    itemGroup: string | null;
    stockUom: string | null;
    imageUrl: string | null;
    standardRate: number | null;
    unitCost: number | null;
    availableQuantity: number;
    modifiedAt: string | null;
}

export interface ImportErpNextProductsResponse {
    syncJobId: number;
    processedCount: number;
    createdCount: number;
    updatedCount: number;
    conflictCount: number;
    completedAt: string;
}

export interface ErpNextWarehouseOption {
    name: string;
    company: string;
}

export interface ErpNextReceivingAccountOption {
    name: string;
    company: string;
    accountCurrency: string;
    accountType: "Bank" | "Cash";
}

export interface ErpNextConfigurationOptions {
    companies: string[];
    warehouses: ErpNextWarehouseOption[];
    modesOfPayment: string[];
    receivingAccounts: ErpNextReceivingAccountOption[];
}

export interface ErpNextProductPreviewResponse {
    syncJobId: number;
    offset: number;
    limit: number;
    nextOffset: number | null;
    hasMore: boolean;
    fetchedAt: string;
    products: ErpNextProductPreviewItem[];
}

const oauthMerchantStorageKey =
    "erpnext-oauth-merchant-id";

function integrationPath(
    merchantId: number,
    suffix: string,
): string {
    return `/api/v1/merchants/${merchantId}/integrations/erpnext${suffix}`;
}

export function rememberOAuthMerchant(
    merchantId: number,
): void {
    window.sessionStorage.setItem(
        oauthMerchantStorageKey,
        merchantId.toString(),
    );
}

export function readRememberedOAuthMerchant():
    | number
    | null {
    const raw = window.sessionStorage.getItem(
        oauthMerchantStorageKey,
    );
    if (!raw) {
        return null;
    }

    const value = Number(raw);
    return Number.isSafeInteger(value) && value > 0
        ? value
        : null;
}

export function clearRememberedOAuthMerchant(): void {
    window.sessionStorage.removeItem(
        oauthMerchantStorageKey,
    );
}

export function startErpNextOAuth(
    getToken: GetTokenFunction,
    merchantId: number,
    baseUrl: string,
): Promise<StartErpNextOAuthResponse> {
    return authenticatedRequest<StartErpNextOAuthResponse>(
        getToken,
        integrationPath(
            merchantId,
            "/oauth/start",
        ),
        {
            method: "POST",
            body: JSON.stringify({ baseUrl }),
        },
    );
}

export function completeErpNextOAuth(
    getToken: GetTokenFunction,
    merchantId: number,
    state: string,
    code: string,
): Promise<ErpNextConnection> {
    invalidateErpConnectionRequest(merchantId);
    return authenticatedRequest<ErpNextConnection>(
        getToken,
        integrationPath(
            merchantId,
            "/oauth/complete",
        ),
        {
            method: "POST",
            body: JSON.stringify({ state, code }),
        },
    );
}

type ErpConnectionRequestEntry = {
    promise: Promise<ErpNextConnection>;
    expiresAt: number;
};

const erpConnectionRequests =
    new Map<number, ErpConnectionRequestEntry>();
const ERP_CONNECTION_DEDUPE_MS = 1_500;

type ErpOrderSyncRequestEntry = {
    promise: Promise<ErpNextOrderSync>;
    expiresAt: number;
};

const erpOrderSyncRequests =
    new Map<string, ErpOrderSyncRequestEntry>();
const ERP_ORDER_SYNC_DEDUPE_MS = 1_500;

function invalidateErpConnectionRequest(merchantId: number): void {
    erpConnectionRequests.delete(merchantId);
}

export function getErpNextConnection(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<ErpNextConnection> {
    const now = Date.now();
    const existing = erpConnectionRequests.get(merchantId);

    if (existing && existing.expiresAt > now) {
        return existing.promise;
    }

    const promise = authenticatedRequest<ErpNextConnection>(
        getToken,
        integrationPath(
            merchantId,
            "/connection",
        ),
    );

    erpConnectionRequests.set(merchantId, {
        promise,
        expiresAt: now + ERP_CONNECTION_DEDUPE_MS,
    });

    void promise.catch(() => {
        const current = erpConnectionRequests.get(merchantId);
        if (current?.promise === promise) {
            erpConnectionRequests.delete(merchantId);
        }
    });

    return promise;
}

export function disconnectErpNext(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<void> {
    invalidateErpConnectionRequest(merchantId);
    return authenticatedRequest<void>(
        getToken,
        integrationPath(
            merchantId,
            "/connection",
        ),
        {
            method: "DELETE",
        },
    );
}

export function getErpNextConfigurationOptions(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<ErpNextConfigurationOptions> {
    return authenticatedRequest<ErpNextConfigurationOptions>(
        getToken,
        integrationPath(merchantId, "/configuration/options"),
    );
}

export function updateErpNextConfiguration(
    getToken: GetTokenFunction,
    merchantId: number,
    company: string,
    warehouse: string,
    modeOfPayment: string,
    receivingAccount: string,
): Promise<ErpNextConnection> {
    invalidateErpConnectionRequest(merchantId);
    return authenticatedRequest<ErpNextConnection>(
        getToken,
        integrationPath(merchantId, "/configuration"),
        {
            method: "PUT",
            body: JSON.stringify({ company, warehouse, modeOfPayment, receivingAccount }),
        },
    );
}

export type ErpNextOrderSyncAction = "Create" | "Fulfill" | "Invoice" | "FulfillAndInvoice" | "Cancel";
export type ErpNextOrderSyncStatus = "Pending" | "Processing" | "RetryScheduled" | "Synced" | "Failed";

export interface ErpNextOrderSync {
    orderId: number;
    remoteSalesOrderName: string | null;
    remoteDeliveryNoteName: string | null;
    remoteSalesInvoiceName: string | null;
    remotePaymentEntryName: string | null;
    desiredAction: ErpNextOrderSyncAction;
    status: ErpNextOrderSyncStatus;
    attemptCount: number;
    lastAttemptAt: string | null;
    lastSyncedAt: string | null;
    errorCode: string | null;
    errorMessage: string | null;
}

export function getErpNextOrderSync(getToken: GetTokenFunction, merchantId: number, orderId: number): Promise<ErpNextOrderSync> {
    const key = `${merchantId}:${orderId}`;
    const now = Date.now();
    const existing = erpOrderSyncRequests.get(key);

    if (existing && existing.expiresAt > now) {
        return existing.promise;
    }

    const promise = authenticatedRequest<ErpNextOrderSync>(
        getToken,
        integrationPath(merchantId, `/orders/${orderId}/sync`),
    );

    erpOrderSyncRequests.set(key, {
        promise,
        expiresAt: now + ERP_ORDER_SYNC_DEDUPE_MS,
    });

    void promise.catch(() => {
        const current = erpOrderSyncRequests.get(key);
        if (current?.promise === promise) {
            erpOrderSyncRequests.delete(key);
        }
    });

    return promise;
}

export function retryErpNextOrderSync(getToken: GetTokenFunction, merchantId: number, orderId: number): Promise<ErpNextOrderSync> {
    erpOrderSyncRequests.delete(`${merchantId}:${orderId}`);
    return authenticatedRequest<ErpNextOrderSync>(
        getToken,
        integrationPath(merchantId, `/orders/${orderId}/sync/retry`),
        { method: "POST" },
    );
}

export function previewErpNextProducts(
    getToken: GetTokenFunction,
    merchantId: number,
    offset = 0,
    limit = 50,
): Promise<ErpNextProductPreviewResponse> {
    const query = new URLSearchParams({
        offset: offset.toString(),
        limit: limit.toString(),
    });

    return authenticatedRequest<ErpNextProductPreviewResponse>(
        getToken,
        `${integrationPath(
            merchantId,
            "/products/preview",
        )}?${query.toString()}`,
        {
            method: "POST",
        },
    );
}

export function importErpNextProducts(
    getToken: GetTokenFunction,
    merchantId: number,
    itemCodes: string[],
): Promise<ImportErpNextProductsResponse> {
    return authenticatedRequest<ImportErpNextProductsResponse>(
        getToken,
        integrationPath(merchantId, "/products/import"),
        {
            method: "POST",
            body: JSON.stringify({ itemCodes }),
        },
    );
}

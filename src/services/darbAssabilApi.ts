import {
    ApiError,
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export type DarbAssabilConnectionStatus =
    | "Connected"
    | "InvalidCredentials"
    | "Unavailable";

export type DarbAssabilPaymentBy =
    | "Sender"
    | "Receiver"
    | "Sales";

export interface DarbAssabilConnection {
    id: number;
    merchantId: number;
    baseUrl: string;
    accountId: string;
    apiVersion: string;
    status: DarbAssabilConnectionStatus;
    lastVerifiedAt: string | null;
    lastErrorCode: string | null;
    lastErrorMessage: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface ConnectDarbAssabilPayload {
    apiKey: string;
    accountId: string;
}

export interface DarbAssabilSettings {
    id: number;
    merchantId: number;
    originCountryCode: string | null;
    originCity: string | null;
    originArea: string | null;
    originAddress: string | null;
    originLatitude: number | null;
    originLongitude: number | null;
    defaultServiceId: string | null;
    defaultPaymentBy: DarbAssabilPaymentBy;
    originConfigured: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface UpdateDarbAssabilSettingsPayload {
    originCountryCode: string;
    originCity: string;
    originArea: string;
    originAddress: string | null;
    originLatitude: number | null;
    originLongitude: number | null;
    defaultServiceId: string;
    defaultPaymentBy: DarbAssabilPaymentBy;
}


export interface DarbAssabilAreaOption {
    area: string;
    deliveryRate: number | null;
    pickupRate: number | null;
    latitude: number | null;
    longitude: number | null;
}

export interface DarbAssabilBranchOption {
    id: string | null;
    branchGroup: string | null;
    branchCode: string | null;
    countryCode: string | null;
    city: string | null;
    area: string | null;
    currency: string | null;
    areas: DarbAssabilAreaOption[];
}

export interface DarbAssabilServiceRateOption {
    id: string | null;
    title: string | null;
    priority: number | null;
    attributes: string[];
    currency: string | null;
    amount: number | null;
    primary: boolean;
}


export type DarbAssabilServiceRatesStatus =
    | "AVAILABLE"
    | "PICKUP_DETAILS_REQUIRED"
    | "UNAVAILABLE";

export interface DarbAssabilReferenceData {
    branches: DarbAssabilBranchOption[];
    serviceRates: DarbAssabilServiceRateOption[];
    serviceRatesStatus: DarbAssabilServiceRatesStatus;
    fetchedAt: string | null;
    expiresAt: string | null;
}

export interface DarbAssabilApiResponse<T = unknown> {
    status: boolean;
    data: T;
    messages: unknown;
    metadata: unknown;
}

export interface DarbAssabilListData<T = Record<string, unknown>> {
    totalCount?: number;
    results?: T[];
}


function asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === "object"
        ? value as Record<string, unknown>
        : {};
}

function nullableText(value: unknown): string | null {
    if (typeof value !== "string") {
        return null;
    }

    const normalized = value.trim();
    return normalized || null;
}

function nullableNumber(value: unknown): number | null {
    if (value == null || value === "") {
        return null;
    }

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

function normalizeSettings(
    value: DarbAssabilSettings,
): DarbAssabilSettings {
    return {
        ...value,
        originCountryCode: nullableText(value.originCountryCode),
        originCity: nullableText(value.originCity),
        originArea: nullableText(value.originArea),
        originAddress: nullableText(value.originAddress),
        originLatitude: nullableNumber(value.originLatitude),
        originLongitude: nullableNumber(value.originLongitude),
        defaultServiceId: nullableText(value.defaultServiceId),
        defaultPaymentBy: value.defaultPaymentBy ?? "Sender",
        originConfigured: Boolean(value.originConfigured),
    };
}

function normalizeReferenceData(
    value: DarbAssabilReferenceData,
): DarbAssabilReferenceData {
    const source = asRecord(value);
    const rawBranches = Array.isArray(source.branches)
        ? source.branches
        : [];
    const rawServiceRates = Array.isArray(source.serviceRates)
        ? source.serviceRates
        : [];

    const branches: DarbAssabilBranchOption[] = rawBranches.map((entry) => {
        const branch = asRecord(entry);
        const rawAreas = Array.isArray(branch.areas)
            ? branch.areas
            : [];

        return {
            id: nullableText(branch.id),
            branchGroup: nullableText(branch.branchGroup),
            branchCode: nullableText(branch.branchCode),
            countryCode: nullableText(branch.countryCode),
            city: nullableText(branch.city),
            area: nullableText(branch.area),
            currency: nullableText(branch.currency),
            areas: rawAreas.map((areaEntry) => {
                const area = asRecord(areaEntry);
                return {
                    area: nullableText(area.area) ?? "",
                    deliveryRate: nullableNumber(area.deliveryRate),
                    pickupRate: nullableNumber(area.pickupRate),
                    latitude: nullableNumber(area.latitude),
                    longitude: nullableNumber(area.longitude),
                };
            }).filter((area) => Boolean(area.area)),
        };
    });

    const serviceRates: DarbAssabilServiceRateOption[] = rawServiceRates.map((entry) => {
        const service = asRecord(entry);
        return {
            id: nullableText(service.id),
            title: nullableText(service.title),
            priority: nullableNumber(service.priority),
            attributes: Array.isArray(service.attributes)
                ? service.attributes
                    .map(nullableText)
                    .filter((item): item is string => Boolean(item))
                : [],
            currency: nullableText(service.currency),
            amount: nullableNumber(service.amount),
            primary: Boolean(service.primary),
        };
    });

    const rawStatus = nullableText(source.serviceRatesStatus);
    const serviceRatesStatus: DarbAssabilServiceRatesStatus =
        rawStatus === "AVAILABLE" ||
        rawStatus === "PICKUP_DETAILS_REQUIRED" ||
        rawStatus === "UNAVAILABLE"
            ? rawStatus
            : "UNAVAILABLE";

    return {
        branches,
        serviceRates,
        serviceRatesStatus,
        fetchedAt: nullableText(source.fetchedAt),
        expiresAt: nullableText(source.expiresAt),
    };
}

interface ReadCacheEntry<T> {
    promise: Promise<T>;
    settledAt: number | null;
}

const READ_DEDUPE_WINDOW_MS = 1500;
const readCache = new Map<string, ReadCacheEntry<unknown>>();

function deduplicatedRead<T>(
    key: string,
    loader: () => Promise<T>,
    ttlMs = READ_DEDUPE_WINDOW_MS,
): Promise<T> {
    const existing = readCache.get(key) as ReadCacheEntry<T> | undefined;

    if (
        existing &&
        (existing.settledAt == null ||
            Date.now() - existing.settledAt < ttlMs)
    ) {
        return existing.promise;
    }

    const promise = loader();
    const entry: ReadCacheEntry<T> = {
        promise,
        settledAt: null,
    };
    readCache.set(key, entry as ReadCacheEntry<unknown>);

    void promise.then(
        () => {
            entry.settledAt = Date.now();
        },
        () => {
            if (readCache.get(key) === entry) {
                readCache.delete(key);
            }
        },
    );

    return promise;
}

function invalidateMerchantReads(merchantId: number): void {
    const marker = `:${merchantId}:`;
    for (const key of readCache.keys()) {
        if (key.includes(marker)) {
            readCache.delete(key);
        }
    }
}

function integrationPath(
    merchantId: number,
    suffix: string,
): string {
    return `/api/v1/merchants/${merchantId}/integrations/darb-assabil${suffix}`;
}

export async function connectDarbAssabil(
    getToken: GetTokenFunction,
    merchantId: number,
    payload: ConnectDarbAssabilPayload,
): Promise<DarbAssabilConnection> {
    const result = await authenticatedRequest<DarbAssabilConnection>(
        getToken,
        integrationPath(merchantId, "/connection"),
        {
            method: "POST",
            body: JSON.stringify(payload),
        },
    );
    invalidateMerchantReads(merchantId);
    return result;
}

export function getDarbAssabilConnection(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<DarbAssabilConnection> {
    return deduplicatedRead(
        `connection:${merchantId}:current`,
        () => authenticatedRequest<DarbAssabilConnection>(
            getToken,
            integrationPath(merchantId, "/connection"),
        ),
    );
}

export async function verifyDarbAssabilConnection(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<DarbAssabilConnection> {
    const result = await authenticatedRequest<DarbAssabilConnection>(
        getToken,
        integrationPath(merchantId, "/connection/verify"),
        {
            method: "POST",
        },
    );
    invalidateMerchantReads(merchantId);
    return result;
}

export async function disconnectDarbAssabil(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<void> {
    await authenticatedRequest<void>(
        getToken,
        integrationPath(merchantId, "/connection"),
        {
            method: "DELETE",
        },
    );
    invalidateMerchantReads(merchantId);
}

export function getDarbAssabilSettings(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<DarbAssabilSettings | null> {
    return deduplicatedRead(
        `settings:${merchantId}:current`,
        async () => {
            try {
                const result = await authenticatedRequest<
                    DarbAssabilSettings | undefined
                >(
                    getToken,
                    integrationPath(merchantId, "/settings"),
                );

                return result ? normalizeSettings(result) : null;
            } catch (exception) {
                if (
                    exception instanceof ApiError &&
                    exception.status === 404
                ) {
                    return null;
                }
                throw exception;
            }
        },
    );
}

export async function updateDarbAssabilSettings(
    getToken: GetTokenFunction,
    merchantId: number,
    payload: UpdateDarbAssabilSettingsPayload,
): Promise<DarbAssabilSettings> {
    const result = await authenticatedRequest<DarbAssabilSettings>(
        getToken,
        integrationPath(merchantId, "/settings"),
        {
            method: "PUT",
            body: JSON.stringify(payload),
        },
    );
    invalidateMerchantReads(merchantId);
    return normalizeSettings(result);
}

export function getDarbAssabilBranches(
    getToken: GetTokenFunction,
    merchantId: number,
    search = "",
    limit = 100,
): Promise<DarbAssabilApiResponse<DarbAssabilListData>> {
    const params = new URLSearchParams({
        search,
        offset: "0",
        limit: String(limit),
    });

    return authenticatedRequest<
        DarbAssabilApiResponse<DarbAssabilListData>
    >(
        getToken,
        `${integrationPath(merchantId, "/catalog/branches")}?${params.toString()}`,
    );
}

export function getDarbAssabilServiceRates(
    getToken: GetTokenFunction,
    merchantId: number,
    search = "",
    limit = 100,
): Promise<DarbAssabilApiResponse<DarbAssabilListData>> {
    const params = new URLSearchParams({
        search,
        offset: "0",
        limit: String(limit),
    });

    return authenticatedRequest<
        DarbAssabilApiResponse<DarbAssabilListData>
    >(
        getToken,
        `${integrationPath(merchantId, "/catalog/service-rates")}?${params.toString()}`,
    );
}


export function getDarbAssabilReferenceData(
    getToken: GetTokenFunction,
    merchantId: number,
    refresh = false,
): Promise<DarbAssabilReferenceData> {
    const params = new URLSearchParams({
        refresh: String(refresh),
    });
    const loader = async () => normalizeReferenceData(
        await authenticatedRequest<DarbAssabilReferenceData>(
            getToken,
            `${integrationPath(merchantId, "/catalog/reference-data")}?${params.toString()}`,
        ),
    );

    if (refresh) {
        invalidateMerchantReads(merchantId);
        return loader();
    }

    return deduplicatedRead(
        `reference:${merchantId}:current`,
        loader,
    );
}
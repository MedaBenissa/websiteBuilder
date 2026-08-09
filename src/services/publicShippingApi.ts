import { publicRequest } from "./apiClient";

export interface PublicShippingAreaOption {
    branchId: string;
    area: string;
    latitude: number | null;
    longitude: number | null;
}

export interface PublicShippingCityOption {
    city: string;
    areas: PublicShippingAreaOption[];
}

export interface PublicShippingOptions {
    enabled: boolean;
    countryCode: string | null;
    cities: PublicShippingCityOption[];
}

export interface PublicShippingQuoteItemRequest {
    productId: number;
    quantity: number;
}

export interface PublicShippingQuoteRequest {
    destinationBranchId: string;
    destinationCity: string;
    destinationArea: string;
    destinationAddress?: string | null;
    items: PublicShippingQuoteItemRequest[];
}

export interface PublicShippingQuote {
    shippingAmount: number;
    customerShippingAmount: number;
    currency: string;
    paymentBy: "Sender" | "Receiver" | "Sales";
    quotedAt: string;
}

interface CacheEntry<T> {
    promise: Promise<T>;
    settledAt: number | null;
}

const OPTIONS_DEDUPE_WINDOW_MS = 1500;
const QUOTE_DEDUPE_WINDOW_MS = 3000;
const optionsCache = new Map<
    string,
    CacheEntry<PublicShippingOptions>
>();
const quoteCache = new Map<
    string,
    CacheEntry<PublicShippingQuote>
>();

function assertRecord(
    value: unknown,
    name: string,
): asserts value is Record<string, unknown> {
    if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value)
    ) {
        throw new Error(`${name} is not a valid object.`);
    }
}

function requiredString(
    value: unknown,
    name: string,
): string {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${name} is not valid.`);
    }

    return value.trim();
}

function requiredNumber(
    value: unknown,
    name: string,
): number {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0
    ) {
        throw new Error(`${name} is not valid.`);
    }

    return value;
}

function nullableString(value: unknown): string | null {
    return typeof value === "string" && value.trim()
        ? value.trim()
        : null;
}

function nullableNumber(value: unknown): number | null {
    return typeof value === "number" && Number.isFinite(value)
        ? value
        : null;
}

function validateArea(value: unknown): PublicShippingAreaOption {
    assertRecord(value, "Delivery area");

    return {
        branchId: requiredString(
            value.branchId,
            "Delivery branch ID",
        ),
        area: requiredString(value.area, "Delivery area"),
        latitude: nullableNumber(value.latitude),
        longitude: nullableNumber(value.longitude),
    };
}

function validateCity(value: unknown): PublicShippingCityOption {
    assertRecord(value, "Delivery city");

    if (!Array.isArray(value.areas)) {
        throw new Error("Delivery city areas are not valid.");
    }

    return {
        city: requiredString(value.city, "Delivery city"),
        areas: value.areas.map(validateArea),
    };
}

function validateOptions(value: unknown): PublicShippingOptions {
    assertRecord(value, "Shipping options");

    if (typeof value.enabled !== "boolean") {
        throw new Error("Shipping availability is not valid.");
    }

    if (!Array.isArray(value.cities)) {
        throw new Error("Shipping cities are not valid.");
    }

    return {
        enabled: value.enabled,
        countryCode: nullableString(value.countryCode),
        cities: value.cities.map(validateCity),
    };
}

function validatePaymentBy(
    value: unknown,
): PublicShippingQuote["paymentBy"] {
    if (
        value === "Sender" ||
        value === "Receiver" ||
        value === "Sales"
    ) {
        return value;
    }

    throw new Error("Shipping payer is not valid.");
}

function validateQuote(value: unknown): PublicShippingQuote {
    assertRecord(value, "Shipping quote");

    return {
        shippingAmount: requiredNumber(
            value.shippingAmount,
            "Shipping amount",
        ),
        customerShippingAmount: requiredNumber(
            value.customerShippingAmount,
            "Customer shipping amount",
        ),
        currency: requiredString(
            value.currency,
            "Shipping currency",
        ),
        paymentBy: validatePaymentBy(value.paymentBy),
        quotedAt: requiredString(
            value.quotedAt,
            "Shipping quote time",
        ),
    };
}

function normalizeSlug(merchantSlug: string): string {
    return merchantSlug.trim().toLowerCase();
}

function cachePromise<T>(
    cache: Map<string, CacheEntry<T>>,
    key: string,
    dedupeWindowMs: number,
    factory: () => Promise<T>,
): Promise<T> {
    const existing = cache.get(key);

    if (
        existing &&
        (
            existing.settledAt === null ||
            Date.now() - existing.settledAt < dedupeWindowMs
        )
    ) {
        return existing.promise;
    }

    const promise = factory();
    const entry: CacheEntry<T> = {
        promise,
        settledAt: null,
    };

    cache.set(key, entry);

    void promise.then(
        () => {
            entry.settledAt = Date.now();
        },
        () => {
            if (cache.get(key) === entry) {
                cache.delete(key);
            }
        },
    );

    return promise;
}

export function shippingAreaValue(
    area: PublicShippingAreaOption,
): string {
    return `${area.branchId}\u001f${area.area}`;
}

export function getPublicShippingOptions(
    merchantSlug: string,
): Promise<PublicShippingOptions> {
    const normalizedSlug = normalizeSlug(merchantSlug);

    return cachePromise(
        optionsCache,
        normalizedSlug,
        OPTIONS_DEDUPE_WINDOW_MS,
        () =>
            publicRequest<unknown>(
                `/api/public/storefronts/${encodeURIComponent(
                    normalizedSlug,
                )}/shipping/destinations`,
                {
                    // Availability changes as soon as the merchant saves integration settings.
                    // Do not reuse a browser-cached disabled response.
                    cache: "no-store",
                },
            ).then(validateOptions),
    );
}

export function getPublicShippingQuote(
    merchantSlug: string,
    request: PublicShippingQuoteRequest,
): Promise<PublicShippingQuote> {
    const normalizedSlug = normalizeSlug(merchantSlug);
    const normalizedRequest: PublicShippingQuoteRequest = {
        destinationBranchId:
            request.destinationBranchId.trim(),
        destinationCity: request.destinationCity.trim(),
        destinationArea: request.destinationArea.trim(),
        destinationAddress:
            request.destinationAddress?.trim() || null,
        items: request.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
        })),
    };

    const cacheKey = `${normalizedSlug}:${JSON.stringify(
        normalizedRequest,
    )}`;

    return cachePromise(
        quoteCache,
        cacheKey,
        QUOTE_DEDUPE_WINDOW_MS,
        () =>
            publicRequest<unknown>(
                `/api/public/storefronts/${encodeURIComponent(
                    normalizedSlug,
                )}/shipping/quote`,
                {
                    method: "POST",
                    body: JSON.stringify(normalizedRequest),
                },
            ).then(validateQuote),
    );
}
import {
    authenticatedRequest,
    publicRequest,
    type GetTokenFunction,
} from "./apiClient";

export type StorefrontStatus =
    | "Draft"
    | "Published"
    | "Unpublished";

export type StorefrontSetupStatus =
    | "InProgress"
    | "Ready"
    | "Failed";

export type StorefrontLayoutPreset =
    | "ProductFocused"
    | "BrandFocused"
    | "Minimal";

export type StorefrontThemePreset =
    | "ModernLight"
    | "ModernDark"
    | "MinimalLight"
    | "MinimalDark"
    | "LuxuryLight"
    | "LuxuryDark"
    | "BoldLight"
    | "BoldDark"
    | "FriendlyLight"
    | "FriendlyDark";

export type StorefrontPageType =
    | "Home"
    | "About"
    | "Contact"
    | "Custom";

export type StorefrontProductStatus =
    | "Draft"
    | "Active"
    | "Archived"
    | string;

export interface Storefront {
    id: number;
    merchantId: number;
    status: StorefrontStatus;
    setupStatus: StorefrontSetupStatus;
    layoutPreset: StorefrontLayoutPreset | null;
    themePreset: StorefrontThemePreset | null;
    draftThemeSettings: Record<string, unknown>;
    publishedThemeSettings:
        | Record<string, unknown>
        | null;
    schemaVersion: number;
    setupCompletedAt: string | null;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface StorefrontPage {
    id: number;
    storefrontId: number;
    pageType: StorefrontPageType;
    slug: string;
    title: string;
    draftContent: Record<string, unknown>;
    publishedContent:
        | Record<string, unknown>
        | null;
    schemaVersion: number;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export type StorefrontProductType = "Physical" | "Digital";
export interface StorefrontProductColor {
    name: string;
    hex: string;
    sku: string | null;
    imageUrls: string[];
    price: number;
    unitCost: number | null;
    stockQuantity: number;
}

export interface StorefrontProduct {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    price: number;
    currency: string;
    images: string[];
    /** Only Active products should reach storefront views. */
    status: StorefrontProductStatus;
    stockQuantity: number;
    inStock: boolean;
    productType: StorefrontProductType;
    categoryName?: string | null;
    colors: StorefrontProductColor[];
    featured: boolean;
}

export interface StorefrontPreviewResponse {
    storefront: Storefront;
    homePage: StorefrontPage;
    products: StorefrontProduct[];
}

export interface StorefrontEditorResponse {
    storefront: Storefront;
    pages: StorefrontPage[];
    products: StorefrontProduct[];
}

export type StorefrontCustomDomainStatus =
    | "PendingConfiguration"
    | "PendingVerification"
    | "Active"
    | "Failed";

export interface StorefrontCustomDomain {
    id: number;
    hostname: string;
    status: StorefrontCustomDomainStatus;
    verificationTarget: string | null;
    verifiedAt: string | null;
    createdAt: string;
}

export interface StorefrontCustomDomainOverview {
    defaultStorefrontUrl: string;
    providerConfigured: boolean;
    domains: StorefrontCustomDomain[];
}

export interface SaveStorefrontDraftPage {
    pageType: Exclude<StorefrontPageType, "Custom">;
    slug: string;
    title: string;
    draftContent: Record<string, unknown>;
}

export interface SaveStorefrontDraftRequest {
    draftThemeSettings: Record<string, unknown>;
    pages: SaveStorefrontDraftPage[];
}

export interface UploadStorefrontImageResponse {
    url: string;
    width?: number;
    height?: number;
}

export interface PublicStorefrontResponse {
    merchant: {
        id: number;
        name: string;
        slug: string;
        phoneNumber?: string | null;
        phone?: string | null;
        contactPhone?: string | null;
        businessPhone?: string | null;
        whatsappNumber?: string | null;
        whatsAppNumber?: string | null;
    };
    storefront: Storefront;
    pages: StorefrontPage[];
    products: StorefrontProduct[];
}

export interface UpdateStorefrontSetupRequest {
    layoutPreset?: StorefrontLayoutPreset;
    themePreset?: StorefrontThemePreset;
}

function storefrontPath(
    merchantId: number,
    suffix = "",
): string {
    return `/api/v1/merchants/${merchantId}/storefront${suffix}`;
}

function assertRecord(
    value: unknown,
    name: string,
): asserts value is Record<string, unknown> {
    if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value)
    ) {
        throw new Error(
            `${name} is not a valid object.`,
        );
    }
}

function asRecord(
    value: unknown,
): Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    )
        ? value as Record<string, unknown>
        : {};
}

function asNullableRecord(
    value: unknown,
): Record<string, unknown> | null {
    if (value === null || value === undefined) {
        return null;
    }

    return (
        typeof value === "object" &&
        !Array.isArray(value)
    )
        ? value as Record<string, unknown>
        : null;
}

function asNullableString(
    value: unknown,
): string | null {
    return typeof value === "string"
        ? value
        : null;
}

function asString(
    value: unknown,
    fallback = "",
): string {
    return typeof value === "string"
        ? value
        : fallback;
}

function asNumber(
    value: unknown,
    fallback = 0,
): number {
    return typeof value === "number" &&
        Number.isFinite(value)
        ? value
        : fallback;
}

function asStringArray(
    value: unknown,
    maximumItems = 10,
): string[] {
    if (!Array.isArray(value)) {
        return [];
    }

    const result: string[] = [];
    const seen = new Set<string>();

    for (const item of value) {
        if (typeof item !== "string") {
            continue;
        }

        const normalized = item.trim();

        if (!normalized || seen.has(normalized)) {
            continue;
        }

        seen.add(normalized);
        result.push(normalized);

        if (result.length >= maximumItems) {
            break;
        }
    }

    return result;
}

function isStorefrontStatus(
    value: unknown,
): value is StorefrontStatus {
    return (
        value === "Draft" ||
        value === "Published" ||
        value === "Unpublished"
    );
}

function isSetupStatus(
    value: unknown,
): value is StorefrontSetupStatus {
    return (
        value === "InProgress" ||
        value === "Ready" ||
        value === "Failed"
    );
}

function isLayoutPreset(
    value: unknown,
): value is StorefrontLayoutPreset {
    return (
        value === "ProductFocused" ||
        value === "BrandFocused" ||
        value === "Minimal"
    );
}

function isThemePreset(
    value: unknown,
): value is StorefrontThemePreset {
    return (
        value === "ModernLight" ||
        value === "ModernDark" ||
        value === "MinimalLight" ||
        value === "MinimalDark" ||
        value === "LuxuryLight" ||
        value === "LuxuryDark" ||
        value === "BoldLight" ||
        value === "BoldDark" ||
        value === "FriendlyLight" ||
        value === "FriendlyDark"
    );
}

function isPageType(
    value: unknown,
): value is StorefrontPageType {
    return (
        value === "Home" ||
        value === "About" ||
        value === "Contact" ||
        value === "Custom"
    );
}

export function validateStorefront(
    value: unknown,
): Storefront {
    assertRecord(value, "Storefront response");

    if (
        typeof value.id !== "number" ||
        typeof value.merchantId !== "number"
    ) {
        throw new Error(
            "The backend storefront response is missing its identifiers.",
        );
    }

    if (!isStorefrontStatus(value.status)) {
        throw new Error(
            "The backend storefront response contains an invalid status.",
        );
    }

    if (!isSetupStatus(value.setupStatus)) {
        throw new Error(
            "The backend storefront response contains an invalid setup status.",
        );
    }

    if (
        value.layoutPreset !== null &&
        value.layoutPreset !== undefined &&
        !isLayoutPreset(value.layoutPreset)
    ) {
        throw new Error(
            "The backend storefront response contains an invalid layout preset.",
        );
    }

    if (
        value.themePreset !== null &&
        value.themePreset !== undefined &&
        !isThemePreset(value.themePreset)
    ) {
        throw new Error(
            "The backend storefront response contains an invalid theme preset.",
        );
    }

    return {
        id: value.id,
        merchantId: value.merchantId,
        status: value.status,
        setupStatus: value.setupStatus,
        layoutPreset:
            value.layoutPreset === undefined
                ? null
                : value.layoutPreset as
                    | StorefrontLayoutPreset
                    | null,
        themePreset:
            value.themePreset === undefined
                ? null
                : value.themePreset as
                    | StorefrontThemePreset
                    | null,
        draftThemeSettings:
            asRecord(value.draftThemeSettings),
        publishedThemeSettings:
            asNullableRecord(
                value.publishedThemeSettings,
            ),
        schemaVersion:
            asNumber(value.schemaVersion, 1),
        setupCompletedAt:
            asNullableString(value.setupCompletedAt),
        publishedAt:
            asNullableString(value.publishedAt),
        createdAt: asString(value.createdAt),
        updatedAt: asString(value.updatedAt),
    };
}

export function validateStorefrontPage(
    value: unknown,
): StorefrontPage {
    assertRecord(
        value,
        "Storefront page response",
    );

    if (
        typeof value.id !== "number" ||
        typeof value.storefrontId !== "number"
    ) {
        throw new Error(
            "The backend storefront page response is missing its identifiers.",
        );
    }

    if (!isPageType(value.pageType)) {
        throw new Error(
            "The backend storefront page response contains an invalid page type.",
        );
    }

    return {
        id: value.id,
        storefrontId: value.storefrontId,
        pageType: value.pageType,
        slug: asString(value.slug),
        title: asString(value.title, "Untitled page"),
        draftContent: asRecord(value.draftContent),
        publishedContent:
            asNullableRecord(value.publishedContent),
        schemaVersion:
            asNumber(value.schemaVersion, 1),
        publishedAt:
            asNullableString(value.publishedAt),
        createdAt: asString(value.createdAt),
        updatedAt: asString(value.updatedAt),
    };
}

function validateProduct(
    value: unknown,
): StorefrontProduct | null {
    if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value)
    ) {
        return null;
    }

    const record =
        value as Record<string, unknown>;

    if (
        typeof record.id !== "number" ||
        typeof record.name !== "string"
    ) {
        return null;
    }

    const stockQuantity =
        typeof record.stockQuantity === "number" &&
        Number.isFinite(record.stockQuantity)
            ? Math.max(
                  0,
                  Math.floor(record.stockQuantity),
              )
            : 0;

    const currentImages =
        asStringArray(record.images);
    const colors = Array.isArray(record.colors)
        ? record.colors.flatMap((candidate) => {
            if (typeof candidate !== "object" || candidate === null || Array.isArray(candidate)) return [];
            const color = candidate as Record<string, unknown>;
            const name = asNullableString(color.name);
            const hex = asNullableString(color.hex)?.toUpperCase();
            const sku = asNullableString(color.sku);
            const imageUrls = asStringArray(color.imageUrls);
            const price = Math.max(0, asNumber(color.price, 0));
            const unitCost = color.unitCost === null || color.unitCost === undefined
                ? null
                : Math.max(0, asNumber(color.unitCost, 0));
            const stockQuantity = Math.max(0, Math.floor(asNumber(color.stockQuantity, 0)));
            return name && hex && /^#[0-9A-F]{6}$/.test(hex)
                ? [{ name, hex, sku, imageUrls, price, unitCost, stockQuantity }]
                : [];
        }).slice(0, 20)
        : [];

    /*
     * Temporary compatibility for responses created before
     * the backend switched to images: string[]. Remove once
     * every environment uses the new response contract.
     */
    const legacyImages = [
        asNullableString(record.imageUrl),
        asNullableString(record.secondaryImageUrl),
    ].filter(
        (image): image is string =>
            image !== null && image.trim() !== "",
    );

    const status =
        asString(
            record.status,
            typeof record.active === "boolean" &&
            !record.active
                ? "Archived"
                : "Active",
        ) as StorefrontProductStatus;

    return {
        id: record.id,
        slug: asString(
            record.slug,
            `product-${record.id}`,
        ),
        name: record.name,
        description:
            asNullableString(record.description),
        price: asNumber(record.price),
        currency:
            asString(record.currency, "EUR"),
        images:
            currentImages.length > 0
                ? currentImages
                : legacyImages.slice(0, 10),
        status,
        stockQuantity,
        inStock:
            typeof record.inStock === "boolean"
                ? record.inStock
                : stockQuantity > 0,
        productType: record.productType === "Digital" ? "Digital" : "Physical",
        categoryName: asNullableString(record.categoryName),
        colors,
        featured:
            typeof record.featured === "boolean"
                ? record.featured
                : typeof record.isFeatured === "boolean"
                  ? record.isFeatured
                  : false,
    };
}

function isActiveProduct(
    product: StorefrontProduct,
): boolean {
    return (
        product.status
            .trim()
            .toLowerCase() === "active"
    );
}

function normalizeActiveProducts(
    value: unknown,
): StorefrontProduct[] {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .map(validateProduct)
        .filter(
            (
                product,
            ): product is StorefrontProduct =>
                product !== null,
        )
        .filter(isActiveProduct);
}

function validatePreview(
    value: unknown,
): StorefrontPreviewResponse {
    assertRecord(
        value,
        "Storefront preview response",
    );

    const products = normalizeActiveProducts(
        value.products,
    );

    return {
        storefront:
            validateStorefront(value.storefront),
        homePage:
            validateStorefrontPage(value.homePage),
        products,
    };
}

type StorefrontCacheEntry = {
    value?: Storefront;
    expiresAt: number;
    promise?: Promise<Storefront>;
};

const storefrontCache =
    new Map<number, StorefrontCacheEntry>();

const STOREFRONT_CACHE_TTL_MS = 1_500;

function rememberStorefront(
    storefront: Storefront,
): Storefront {
    storefrontCache.set(
        storefront.merchantId,
        {
            value: storefront,
            expiresAt:
                Date.now() +
                STOREFRONT_CACHE_TTL_MS,
        },
    );

    return storefront;
}

export function invalidateStorefrontCache(
    merchantId: number,
): void {
    storefrontCache.delete(merchantId);
}

export async function startStorefrontSetup(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<Storefront> {
    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/setup/start",
            ),
            {
                method: "POST",
            },
        );

    return rememberStorefront(
        validateStorefront(response),
    );
}

export async function getStorefront(
    getToken: GetTokenFunction,
    merchantId: number,
    options: {
        force?: boolean;
    } = {},
): Promise<Storefront> {
    const cached =
        storefrontCache.get(merchantId);

    if (!options.force && cached) {
        if (cached.promise) {
            return cached.promise;
        }

        if (
            cached.value &&
            cached.expiresAt > Date.now()
        ) {
            return cached.value;
        }
    }

    const request =
        authenticatedRequest<unknown>(
            getToken,
            storefrontPath(merchantId),
        )
            .then(validateStorefront)
            .then(rememberStorefront)
            .catch((error) => {
                storefrontCache.delete(merchantId);
                throw error;
            });

    storefrontCache.set(merchantId, {
        promise: request,
        expiresAt:
            Date.now() +
            STOREFRONT_CACHE_TTL_MS,
    });

    return request;
}

export async function updateStorefrontSetup(
    getToken: GetTokenFunction,
    merchantId: number,
    request: UpdateStorefrontSetupRequest,
): Promise<Storefront> {
    invalidateStorefrontEditorCache(merchantId);

    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/setup",
            ),
            {
                method: "PATCH",
                body: JSON.stringify(request),
            },
        );

    return rememberStorefront(
        validateStorefront(response),
    );
}

export async function completeStorefrontSetup(
    getToken: GetTokenFunction,
    merchantId: number,
    request?: SaveStorefrontDraftRequest,
): Promise<Storefront> {
    invalidateStorefrontEditorCache(merchantId);

    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/setup/complete",
            ),
            {
                method: "POST",
                body: request
                    ? JSON.stringify(request)
                    : undefined,
            },
        );

    return rememberStorefront(
        validateStorefront(response),
    );
}

export async function restartStorefrontSetup(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<Storefront> {
    invalidateStorefrontCache(merchantId);
    invalidateStorefrontEditorCache(merchantId);

    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/setup/restart",
            ),
            {
                method: "POST",
            },
        );

    return rememberStorefront(
        validateStorefront(response),
    );
}

export async function getStorefrontPreview(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<StorefrontPreviewResponse> {
    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/preview",
            ),
        );

    const preview = validatePreview(response);
    rememberStorefront(preview.storefront);
    return preview;
}

type StorefrontEditorCacheEntry = {
    value?: StorefrontEditorResponse;
    expiresAt: number;
    promise?: Promise<StorefrontEditorResponse>;
};

const storefrontEditorCache =
    new Map<number, StorefrontEditorCacheEntry>();

const STOREFRONT_EDITOR_CACHE_TTL_MS = 2_000;

function validateEditorResponse(
    response: unknown,
    responseName = "Storefront editor response",
): StorefrontEditorResponse {
    assertRecord(response, responseName);

    const pages = Array.isArray(response.pages)
        ? response.pages.map(
            validateStorefrontPage,
        )
        : [];

    return {
        storefront: rememberStorefront(
            validateStorefront(
                response.storefront,
            ),
        ),
        pages,
        products: normalizeActiveProducts(
            response.products,
        ),
    };
}

function rememberEditorResponse(
    response: StorefrontEditorResponse,
): StorefrontEditorResponse {
    storefrontEditorCache.set(
        response.storefront.merchantId,
        {
            value: response,
            expiresAt:
                Date.now() +
                STOREFRONT_EDITOR_CACHE_TTL_MS,
        },
    );

    return response;
}

export function invalidateStorefrontEditorCache(
    merchantId: number,
): void {
    storefrontEditorCache.delete(merchantId);
}

export async function getStorefrontEditor(
    getToken: GetTokenFunction,
    merchantId: number,
    options: {
        force?: boolean;
    } = {},
): Promise<StorefrontEditorResponse> {
    const cached =
        storefrontEditorCache.get(merchantId);

    if (!options.force && cached) {
        if (cached.promise) {
            return cached.promise;
        }

        if (
            cached.value &&
            cached.expiresAt > Date.now()
        ) {
            return cached.value;
        }
    }

    const request =
        authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/editor",
            ),
        )
            .then((response) =>
                validateEditorResponse(response),
            )
            .then(rememberEditorResponse)
            .catch((error) => {
                storefrontEditorCache.delete(merchantId);
                throw error;
            });

    storefrontEditorCache.set(merchantId, {
        promise: request,
        expiresAt:
            Date.now() +
            STOREFRONT_EDITOR_CACHE_TTL_MS,
    });

    return request;
}

export async function saveStorefrontDraft(
    getToken: GetTokenFunction,
    merchantId: number,
    request: SaveStorefrontDraftRequest,
): Promise<StorefrontEditorResponse> {
    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/draft",
            ),
            {
                method: "PUT",
                body: JSON.stringify(request),
            },
        );

    return rememberEditorResponse(
        validateEditorResponse(
            response,
            "Storefront draft response",
        ),
    );
}

export async function uploadStorefrontImage(
    getToken: GetTokenFunction,
    merchantId: number,
    file: File,
): Promise<UploadStorefrontImageResponse> {
    const formData = new FormData();
    formData.append("file", file);

    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/assets/images",
            ),
            {
                method: "POST",
                body: formData,
            },
        );

    assertRecord(
        response,
        "Storefront image response",
    );

    if (typeof response.url !== "string") {
        throw new Error(
            "The image upload response is missing its URL.",
        );
    }

    return {
        url: response.url,
        width:
            typeof response.width === "number"
                ? response.width
                : undefined,
        height:
            typeof response.height === "number"
                ? response.height
                : undefined,
    };
}

export async function publishStorefront(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<Storefront> {
    invalidateStorefrontEditorCache(merchantId);

    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/publish",
            ),
            {
                method: "POST",
            },
        );

    return rememberStorefront(
        validateStorefront(response),
    );
}

export async function unpublishStorefront(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<Storefront> {
    invalidateStorefrontEditorCache(merchantId);

    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/unpublish",
            ),
            {
                method: "POST",
            },
        );

    return rememberStorefront(
        validateStorefront(response),
    );
}

function validateCustomDomainOverview(
    response: unknown,
): StorefrontCustomDomainOverview {
    assertRecord(response, "Storefront domain response");
    const domains = Array.isArray(response.domains)
        ? response.domains.flatMap((candidate) => {
            if (!candidate || typeof candidate !== "object" || typeof (candidate as Record<string, unknown>).id !== "number" || typeof (candidate as Record<string, unknown>).hostname !== "string" || typeof (candidate as Record<string, unknown>).status !== "string" || typeof (candidate as Record<string, unknown>).createdAt !== "string") {
                return [];
            }
            const domain = candidate as Record<string, unknown>;
            if (!(["PendingConfiguration", "PendingVerification", "Active", "Failed"] as string[]).includes(domain.status as string)) return [];
            return [{
                id: domain.id as number,
                hostname: domain.hostname as string,
                status: domain.status as StorefrontCustomDomainStatus,
                verificationTarget: typeof domain.verificationTarget === "string" ? domain.verificationTarget : null,
                verifiedAt: typeof domain.verifiedAt === "string" ? domain.verifiedAt : null,
                createdAt: domain.createdAt as string,
            }];
        })
        : [];
    return {
        defaultStorefrontUrl: typeof response.defaultStorefrontUrl === "string" ? response.defaultStorefrontUrl : "",
        providerConfigured: response.providerConfigured === true,
        domains,
    };
}

export async function getStorefrontCustomDomains(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<StorefrontCustomDomainOverview> {
    const cached = storefrontDomainCache.get(merchantId);
    if (cached && cached.expiresAt > Date.now()) return cached.promise;
    const promise = authenticatedRequest<unknown>(getToken, storefrontPath(merchantId, "/domains"))
        .then(validateCustomDomainOverview)
        .catch((error) => {
            storefrontDomainCache.delete(merchantId);
            throw error;
        });
    storefrontDomainCache.set(merchantId, { promise, expiresAt: Date.now() + 2_000 });
    return promise;
}

export async function requestStorefrontCustomDomain(
    getToken: GetTokenFunction,
    merchantId: number,
    hostname: string,
): Promise<StorefrontCustomDomain> {
    const response = await authenticatedRequest<unknown>(getToken, storefrontPath(merchantId, "/domains"), {
        method: "POST",
        body: JSON.stringify({ hostname }),
    });
    const overview = validateCustomDomainOverview({
        defaultStorefrontUrl: "",
        providerConfigured: false,
        domains: [response],
    });
    storefrontDomainCache.delete(merchantId);
    if (!overview.domains[0]) throw new Error("The custom domain response is invalid.");
    return overview.domains[0];
}

export async function removeStorefrontCustomDomain(
    getToken: GetTokenFunction,
    merchantId: number,
    domainId: number,
): Promise<void> {
    await authenticatedRequest<unknown>(getToken, storefrontPath(merchantId, `/domains/${domainId}`), { method: "DELETE" });
    storefrontDomainCache.delete(merchantId);
}

/** Rechecks the domain with Cloudflare; this never trusts browser DNS alone. */
export async function refreshStorefrontCustomDomain(
    getToken: GetTokenFunction,
    merchantId: number,
    domainId: number,
): Promise<StorefrontCustomDomain> {
    const response = await authenticatedRequest<unknown>(
        getToken,
        storefrontPath(merchantId, `/domains/${domainId}/refresh`),
        { method: "POST" },
    );
    const overview = validateCustomDomainOverview({
        defaultStorefrontUrl: "",
        providerConfigured: false,
        domains: [response],
    });
    storefrontDomainCache.delete(merchantId);
    if (!overview.domains[0]) {
        throw new Error("The custom domain response is invalid.");
    }
    return overview.domains[0];
}

const storefrontDomainCache = new Map<number, { promise: Promise<StorefrontCustomDomainOverview>; expiresAt: number }>();


type PublicStorefrontRequestEntry = {
    promise: Promise<PublicStorefrontResponse>;
    expiresAt: number;
};

const publicStorefrontRequests =
    new Map<string, PublicStorefrontRequestEntry>();

/*
 * React StrictMode can mount a page twice in development. Keep one
 * request promise for a very short period so both mounts share it,
 * while normal later visits always receive fresh inventory.
 */
const PUBLIC_STOREFRONT_DEDUPE_MS = 500;

async function loadPublicStorefront(
    path: string,
): Promise<PublicStorefrontResponse> {
    const response =
        await publicRequest<unknown>(
            path,
            {
                method: "GET",
                cache: "no-store",
            },
        );

    assertRecord(
        response,
        "Public storefront response",
    );

    assertRecord(
        response.merchant,
        "Public storefront merchant",
    );

    if (
        typeof response.merchant.id !== "number" ||
        typeof response.merchant.name !== "string" ||
        typeof response.merchant.slug !== "string"
    ) {
        throw new Error(
            "The public storefront response contains invalid merchant information.",
        );
    }

    const pages = Array.isArray(response.pages)
        ? response.pages.map(
              validateStorefrontPage,
          )
        : [];

    const products = normalizeActiveProducts(
        response.products,
    );

    return {
        merchant: {
            id: response.merchant.id,
            name: response.merchant.name,
            slug: response.merchant.slug,
        },
        storefront:
            validateStorefront(response.storefront),
        pages,
        products,
    };
}

export function getPublicStorefront(
    merchantSlug: string,
): Promise<PublicStorefrontResponse> {
    const normalizedSlug =
        merchantSlug.trim().toLowerCase();

    const existing =
        publicStorefrontRequests.get(
            normalizedSlug,
        );

    if (
        existing &&
        existing.expiresAt > Date.now()
    ) {
        return existing.promise;
    }

    const request = loadPublicStorefront(
        `/api/public/storefronts/${encodeURIComponent(normalizedSlug)}`,
    );

    const entry: PublicStorefrontRequestEntry = {
        promise: request,
        expiresAt:
            Date.now() +
            PUBLIC_STOREFRONT_DEDUPE_MS,
    };

    publicStorefrontRequests.set(
        normalizedSlug,
        entry,
    );

    window.setTimeout(() => {
        if (
            publicStorefrontRequests.get(
                normalizedSlug,
            ) === entry
        ) {
            publicStorefrontRequests.delete(
                normalizedSlug,
            );
        }
    }, PUBLIC_STOREFRONT_DEDUPE_MS);

    return request;
}

/**
 * A custom hostname is resolved by the backend only after its certificate and
 * ownership verification have made it Active. The browser hostname is merely
 * an identifier here; it never grants access to an unpublished storefront.
 */
export function getPublicStorefrontByDomain(
    hostname: string,
): Promise<PublicStorefrontResponse> {
    const normalizedHostname = hostname.trim().toLowerCase();
    const cacheKey = `domain:${normalizedHostname}`;
    const existing = publicStorefrontRequests.get(cacheKey);

    if (existing && existing.expiresAt > Date.now()) {
        return existing.promise;
    }

    const request = loadPublicStorefront(
        `/api/public/storefronts/by-domain?hostname=${encodeURIComponent(normalizedHostname)}`,
    );

    const entry: PublicStorefrontRequestEntry = {
        promise: request,
        expiresAt: Date.now() + PUBLIC_STOREFRONT_DEDUPE_MS,
    };

    publicStorefrontRequests.set(cacheKey, entry);
    window.setTimeout(() => {
        if (publicStorefrontRequests.get(cacheKey) === entry) {
            publicStorefrontRequests.delete(cacheKey);
        }
    }, PUBLIC_STOREFRONT_DEDUPE_MS);

    return request;
}

export async function getStorefrontProducts(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<StorefrontProduct[]> {
    const response =
        await authenticatedRequest<unknown>(
            getToken,
            storefrontPath(
                merchantId,
                "/products",
            ),
            {
                method: "GET",
            },
        );

    return normalizeActiveProducts(response);
}

import {
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export type MerchantCategory =
    | "ELECTRONICS"
    | "FASHION"
    | "BEAUTY"
    | "HEALTH_AND_WELLNESS"
    | "HOME_AND_GARDEN"
    | "FOOD_AND_BEVERAGE"
    | "SPORTS_AND_FITNESS"
    | "BOOKS_AND_MEDIA"
    | "DIGITAL_PRODUCTS"
    | "SOFTWARE"
    | "SERVICES"
    | "AUTOMOTIVE"
    | "JEWELRY_AND_ACCESSORIES"
    | "TOYS_AND_GAMES"
    | "PET_SUPPLIES"
    | "ARTS_AND_CRAFTS"
    | "OTHER";

export interface Merchant {
    id: number;
    name: string;
    slug: string;
    description: string;
    category: MerchantCategory;
    country: string;
    currencyCode: string;
    contactEmail: string;
    contactPhone: string | null;
    status: string;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface CreateMerchantPayload {
    name: string;
    description: string;
    category: MerchantCategory;
    country: string;
    currencyCode: string;
    contactEmail: string;
    contactPhone: string;
}

export interface UpdateMerchantPayload {
    description?: string;
    contactEmail?: string;
    contactPhone?: string;
}

export function getCurrentUserMerchants(
    getToken: GetTokenFunction,
): Promise<Merchant[]> {
    return authenticatedRequest<Merchant[]>(
        getToken,
        "/api/v1/merchants",
    );
}

export function createMerchant(
    getToken: GetTokenFunction,
    payload: CreateMerchantPayload,
): Promise<Merchant> {
    return authenticatedRequest<Merchant>(
        getToken,
        "/api/v1/merchants",
        {
            method: "POST",
            body: JSON.stringify(payload),
        },
    );
}

export function getMerchant(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<Merchant> {
    return authenticatedRequest<Merchant>(
        getToken,
        `/api/v1/merchants/${merchantId}`,
    );
}

export function updateMerchant(
    getToken: GetTokenFunction,
    merchantId: number,
    payload: UpdateMerchantPayload,
): Promise<Merchant> {
    return authenticatedRequest<Merchant>(
        getToken,
        `/api/v1/merchants/${merchantId}`,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        },
    );
}
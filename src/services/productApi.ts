import {
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export type ProductStatus =
    | "Draft"
    | "Active"
    | "Archived";

export type ProductType = "Physical" | "Digital";
export type DigitalDeliveryType = "Code";
export type DigitalCodeStatus = "Available" | "Reserved" | "Delivered" | "Revoked";
export interface ProductColor {
    name: string;
    hex: string;
    sku: string | null;
    imageUrls: string[];
    price: number;
    unitCost: number | null;
    stockQuantity: number;
}

export interface ProductCategory {
    id: number;
    name: string;
}

export interface Product {
    id: number;
    merchantId: number;
    category?: ProductCategory | null;
    name: string;
    description: string;
    price: number;
    unitCost: number | null;
    stockQuantity: number;
    productType: ProductType;
    digitalDeliveryType: DigitalDeliveryType | null;
    digitalInstructions: string | null;
    digitalAvailableCodeCount: number;
    digitalReservedCodeCount: number;
    digitalDeliveredCodeCount: number;
    digitalRevokedCodeCount: number;
    widthCM: number;
    heightCM: number;
    lengthCM: number;
    fragile: boolean;
    allowInspection: boolean;
    allowTesting: boolean;
    featured?: boolean;
    productStatus: ProductStatus;
    images: string[];
    colors: ProductColor[];
    createdAt: string;
    updatedAt: string;
}

export interface PaginationResponse<T> {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    first: boolean;
    last: boolean;
    hasNext: boolean;
    hasPrevious: boolean;
}

export interface CreateProductPayload {
    name: string;
    categoryName?: string | null;
    description: string;
    price: number;
    unitCost: number | null;
    productType: ProductType;
    digitalDeliveryType?: DigitalDeliveryType | null;
    digitalInstructions?: string | null;
    digitalCodes?: string[];
    stockQuantity: number;
    widthCM: number;
    heightCM: number;
    lengthCM: number;
    fragile: boolean;
    allowInspection: boolean;
    allowTesting: boolean;
    featured?: boolean;
    colors?: ProductColor[];
}

export interface UpdateProductPayload {
    name?: string;
    categoryName?: string | null;
    description?: string;
    price?: number;
    unitCost?: number | null;
    productType?: ProductType;
    digitalDeliveryType?: DigitalDeliveryType | null;
    digitalInstructions?: string | null;
    digitalCodes?: string[];
    replaceAvailableDigitalCodes?: boolean;
    stockQuantity?: number;
    widthCM?: number;
    heightCM?: number;
    lengthCM?: number;
    fragile?: boolean;
    allowInspection?: boolean;
    allowTesting?: boolean;
    productStatus?: ProductStatus;
    featured?: boolean;
    colors?: ProductColor[];
}

export interface DigitalCodeSummary {
    id: number;
    hint: string;
    status: DigitalCodeStatus;
    reservedOrderId: number | null;
    deliveredOrderId: number | null;
    createdAt: string;
    deliveredAt: string | null;
}

export interface DigitalCodeInventorySummary {
    available: number;
    reserved: number;
    delivered: number;
    revoked: number;
    total?: number;
}

export interface DigitalCodeInventoryResponse {
    inventory: DigitalCodeInventorySummary;
    codes: DigitalCodeSummary[];
}

export interface ProductCountResponse {
    count: number;
}

export function getProducts(
    getToken: GetTokenFunction,
    merchantId: number,
    page = 0,
    size = 10,
): Promise<PaginationResponse<Product>> {
    const query = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
    });

    return authenticatedRequest<PaginationResponse<Product>>(
        getToken,
        `/api/v1/merchants/${merchantId}/products?${query.toString()}`,
    );
}

export function getProductCategories(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<ProductCategory[]> {
    return authenticatedRequest<ProductCategory[]>(
        getToken,
        `/api/v1/merchants/${merchantId}/products/categories`,
    );
}

export function getProduct(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
): Promise<Product> {
    return authenticatedRequest<Product>(
        getToken,
        `/api/v1/merchants/${merchantId}/products/${productId}`,
    );
}

export function createProduct(
    getToken: GetTokenFunction,
    merchantId: number,
    payload: CreateProductPayload,
): Promise<Product> {
    return authenticatedRequest<Product>(
        getToken,
        `/api/v1/merchants/${merchantId}/products`,
        {
            method: "POST",
            body: JSON.stringify(payload),
        },
    );
}

export function updateProduct(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
    payload: UpdateProductPayload,
): Promise<Product> {
    return authenticatedRequest<Product>(
        getToken,
        `/api/v1/merchants/${merchantId}/products/${productId}`,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        },
    );
}

export function getDigitalProductCodes(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
): Promise<DigitalCodeInventoryResponse> {
    return authenticatedRequest<DigitalCodeInventoryResponse>(
        getToken,
        `/api/v1/merchants/${merchantId}/products/${productId}/digital-codes`,
    );
}

export function addDigitalProductCodes(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
    codes: string[],
): Promise<DigitalCodeInventoryResponse> {
    return authenticatedRequest<DigitalCodeInventoryResponse>(
        getToken,
        `/api/v1/merchants/${merchantId}/products/${productId}/digital-codes`,
        {
            method: "POST",
            body: JSON.stringify({ codes }),
        },
    );
}

export function revokeDigitalProductCode(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
    codeId: number,
): Promise<void> {
    return authenticatedRequest<void>(
        getToken,
        `/api/v1/merchants/${merchantId}/products/${productId}/digital-codes/${codeId}`,
        { method: "DELETE" },
    );
}

export function deleteProduct(
    getToken: GetTokenFunction,
    merchantId: number,
    productId: number,
): Promise<void> {
    return authenticatedRequest<void>(
        getToken,
        `/api/v1/merchants/${merchantId}/products/${productId}`,
        {
            method: "DELETE",
        },
    );
}

export function getProductCount(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<ProductCountResponse> {
    return authenticatedRequest<ProductCountResponse>(
        getToken,
        `/api/v1/merchants/${merchantId}/products/count`,
    );
}

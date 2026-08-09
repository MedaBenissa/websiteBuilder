import {
    publicRequest,
} from "./apiClient";

export type PublicPaymentMethod = "Cash" | "BankTransfer" | "EzonePay";
export type PublicProductType = "Physical" | "Digital";

export interface PublicCreateOrderItemRequest {
    productId: number;
    quantity: number;
    colorHex?: string | null;
}

export interface PublicCreateOrderRequest {
    customerName: string;
    customerEmail: string;
    customerPhone?: string | null;
    destinationBranchId?: string | null;
    destinationCity?: string | null;
    destinationArea?: string | null;
    destinationAddress?: string | null;
    destinationGoogleMapsUrl?: string | null;
    notes?: string | null;
    paymentMethod: PublicPaymentMethod;
    items: PublicCreateOrderItemRequest[];
}

export interface PublicOrderItem {
    productId: number;
    productName: string;
    colorName: string | null;
    colorHex: string | null;
    colorSku: string | null;
    colorImageUrl: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    productType: PublicProductType;
    digitalInstructions: string | null;
}

export interface PublicOrder {
    id: number;
    customerId: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string | null;
    shippingProvider: string | null;
    destinationBranchId: string | null;
    destinationCountryCode: string | null;
    destinationCity: string | null;
    destinationArea: string | null;
    destinationAddress: string | null;
    destinationGoogleMapsUrl: string | null;
    destinationLatitude: number | null;
    destinationLongitude: number | null;
    notes: string | null;
    orderStatus: string;
    paymentMethod: PublicPaymentMethod;
    paymentStatus: string;
    paymentProofSubmitted: boolean;
    subtotal: number;
    shippingAmount: number;
    totalAmount: number;
    amountDueNow: number;
    cashDueOnDelivery: number;
    currency: string;
    items: PublicOrderItem[];
    createdAt: string;
    paymentRedirectUrl: string | null;
    paymentStatusToken: string | null;
    orderAccessToken: string | null;
    receiptUrl: string | null;
}

export interface PublicDigitalDelivery {
    productId: number;
    productName: string;
    instructions: string | null;
    codes: string[];
}

export interface PublicOrderAccess {
    orderId: number;
    orderStatus: string;
    paymentStatus: string;
    digitalDeliveryReady: boolean;
    digitalDeliveries: PublicDigitalDelivery[];
    order: PublicOrder;
}

export interface PublicDigitalDeliveryOtpResponse {
    expiresAt: string;
}

export interface PublicDigitalDeliveryOtpVerificationResponse {
    revealToken: string;
    expiresAt: string;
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
        throw new Error(`${name} is not a valid object.`);
    }
}

function requiredNumber(
    value: unknown,
    name: string,
): number {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value)
    ) {
        throw new Error(`${name} is not a valid number.`);
    }
    return value;
}

function requiredString(
    value: unknown,
    name: string,
): string {
    if (typeof value !== "string") {
        throw new Error(`${name} is not a valid string.`);
    }
    return value;
}

function nullableString(value: unknown): string | null {
    return typeof value === "string" ? value : null;
}

function nullableNumber(value: unknown): number | null {
    return typeof value === "number" && Number.isFinite(value)
        ? value
        : null;
}

function productType(value: unknown): PublicProductType {
    return value === "Digital" ? "Digital" : "Physical";
}

function validateOrderItem(value: unknown): PublicOrderItem {
    assertRecord(value, "Public order item");
    return {
        productId: requiredNumber(value.productId, "Public order item product ID"),
        colorName: nullableString(value.colorName),
        colorHex: nullableString(value.colorHex),
        colorSku: nullableString(value.colorSku),
        colorImageUrl: nullableString(value.colorImageUrl),
        productName: requiredString(value.productName, "Public order item product name"),
        quantity: requiredNumber(value.quantity, "Public order item quantity"),
        unitPrice: requiredNumber(value.unitPrice, "Public order item unit price"),
        lineTotal: requiredNumber(value.lineTotal, "Public order item line total"),
        productType: productType(value.productType),
        digitalInstructions: nullableString(value.digitalInstructions),
    };
}

function validatePublicOrder(value: unknown): PublicOrder {
    assertRecord(value, "Public order response");
    const items = Array.isArray(value.items)
        ? value.items.map(validateOrderItem)
        : [];

    return {
        id: requiredNumber(value.id, "Public order ID"),
        customerId: requiredNumber(value.customerId, "Public order customer ID"),
        customerName: requiredString(value.customerName, "Public order customer name"),
        customerEmail: requiredString(value.customerEmail, "Public order customer email"),
        customerPhone: nullableString(value.customerPhone),
        shippingProvider: nullableString(value.shippingProvider),
        destinationBranchId: nullableString(value.destinationBranchId),
        destinationCountryCode: nullableString(value.destinationCountryCode),
        destinationCity: nullableString(value.destinationCity),
        destinationArea: nullableString(value.destinationArea),
        destinationAddress: nullableString(value.destinationAddress),
        destinationGoogleMapsUrl: nullableString(value.destinationGoogleMapsUrl),
        destinationLatitude: nullableNumber(value.destinationLatitude),
        destinationLongitude: nullableNumber(value.destinationLongitude),
        notes: nullableString(value.notes),
        orderStatus: requiredString(value.orderStatus, "Public order status"),
        paymentMethod: requiredString(value.paymentMethod, "Public payment method") as PublicPaymentMethod,
        paymentStatus: requiredString(value.paymentStatus, "Public payment status"),
        paymentProofSubmitted: value.paymentProofSubmitted === true,
        subtotal: requiredNumber(value.subtotal, "Public order subtotal"),
        shippingAmount: requiredNumber(value.shippingAmount, "Public order shipping amount"),
        totalAmount: requiredNumber(value.totalAmount, "Public order total"),
        amountDueNow: requiredNumber(value.amountDueNow, "Public order amount due now"),
        cashDueOnDelivery: requiredNumber(value.cashDueOnDelivery, "Public order cash due on delivery"),
        currency: requiredString(value.currency, "Public order currency"),
        items,
        createdAt: requiredString(value.createdAt, "Public order creation time"),
        paymentRedirectUrl: nullableString(value.paymentRedirectUrl),
        paymentStatusToken: nullableString(value.paymentStatusToken),
        orderAccessToken: nullableString(value.orderAccessToken),
        receiptUrl: nullableString(value.receiptUrl),
    };
}

function validateDigitalDelivery(value: unknown): PublicDigitalDelivery {
    assertRecord(value, "Digital delivery");
    return {
        productId: requiredNumber(value.productId, "Digital delivery product ID"),
        productName: requiredString(value.productName, "Digital delivery product name"),
        instructions: nullableString(value.instructions),
        codes: Array.isArray(value.codes)
            ? value.codes.filter((item): item is string => typeof item === "string")
            : [],
    };
}

function validatePublicOrderAccess(value: unknown): PublicOrderAccess {
    assertRecord(value, "Public order access response");
    return {
        orderId: requiredNumber(value.orderId, "Public order access order ID"),
        orderStatus: requiredString(value.orderStatus, "Public order access order status"),
        paymentStatus: requiredString(value.paymentStatus, "Public order access payment status"),
        digitalDeliveryReady: value.digitalDeliveryReady === true,
        digitalDeliveries: Array.isArray(value.digitalDeliveries)
            ? value.digitalDeliveries.map(validateDigitalDelivery)
            : [],
        order: validatePublicOrder(value.order),
    };
}

export async function createPublicStorefrontOrder(
    merchantSlug: string,
    request: PublicCreateOrderRequest,
    idempotencyKey: string,
): Promise<PublicOrder> {
    const path = `/api/public/storefronts/${encodeURIComponent(merchantSlug)}/orders`;
    const response = await publicRequest<unknown>(path, {
        method: "POST",
        body: JSON.stringify(request),
        headers: { "Idempotency-Key": idempotencyKey },
    });

    return validatePublicOrder(response);
}

export async function submitPublicOrderPaymentProof(
    merchantSlug: string,
    orderId: number,
    token: string,
    paymentProof: File,
): Promise<PublicOrderAccess> {
    const form = new FormData();
    form.append("paymentProof", paymentProof);
    const response = await publicRequest<unknown>(
        `/api/public/storefronts/${encodeURIComponent(merchantSlug)}/orders/${orderId}/payment-proof`,
        {
            method: "POST",
            body: form,
            headers: { "X-Order-Access-Token": token },
        },
    );
    return validatePublicOrderAccess(response);
}

export async function getPublicOrderAccess(
    merchantSlug: string,
    orderId: number,
    token: string,
    revealToken?: string | null,
): Promise<PublicOrderAccess> {
    const response = await publicRequest<unknown>(
        `/api/public/storefronts/${encodeURIComponent(merchantSlug)}/orders/${orderId}/access`,
        {
            headers: {
                "X-Order-Access-Token": token,
                ...(revealToken ? { "X-Digital-Delivery-Token": revealToken } : {}),
            },
        },
    );
    return validatePublicOrderAccess(response);
}

export async function requestPublicDigitalDeliveryOtp(
    merchantSlug: string,
    orderId: number,
    token: string,
): Promise<PublicDigitalDeliveryOtpResponse> {
    const response = await publicRequest<unknown>(
        `/api/public/storefronts/${encodeURIComponent(merchantSlug)}/orders/${orderId}/digital-delivery/verification`,
        { method: "POST", headers: { "X-Order-Access-Token": token } },
    );
    assertRecord(response, "Digital delivery verification response");
    return { expiresAt: requiredString(response.expiresAt, "Digital delivery verification expiry") };
}

export async function verifyPublicDigitalDeliveryOtp(
    merchantSlug: string,
    orderId: number,
    token: string,
    code: string,
): Promise<PublicDigitalDeliveryOtpVerificationResponse> {
    const response = await publicRequest<unknown>(
        `/api/public/storefronts/${encodeURIComponent(merchantSlug)}/orders/${orderId}/digital-delivery/verification/confirm`,
        {
            method: "POST",
            headers: { "X-Order-Access-Token": token },
            body: JSON.stringify({ code }),
        },
    );
    assertRecord(response, "Digital delivery verification result");
    return {
        revealToken: requiredString(response.revealToken, "Digital delivery reveal token"),
        expiresAt: requiredString(response.expiresAt, "Digital delivery reveal expiry"),
    };
}

function lastOrderStorageKey(merchantSlug: string): string {
    return `storefront:${merchantSlug}:last-order`;
}

export function storeLastPublicOrder(
    merchantSlug: string,
    order: PublicOrder,
): void {
    try {
        window.sessionStorage.setItem(
            lastOrderStorageKey(merchantSlug),
            JSON.stringify(order),
        );
    } catch {
        // Storage is only used for the immediate success screen.
    }
}

export function getLastPublicOrder(merchantSlug: string): PublicOrder | null {
    try {
        const raw = window.sessionStorage.getItem(lastOrderStorageKey(merchantSlug));
        if (!raw) return null;
        return validatePublicOrder(JSON.parse(raw) as unknown);
    } catch {
        return null;
    }
}

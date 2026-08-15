import {
    authenticatedBlobRequest,
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export type OrderStatus = "Pending" | "Confirmed" | "Completed" | "Cancelled";
export type PaymentMethod = "Cash" | "BankTransfer" | "EzonePay";
export type PaymentStatus = "Pending" | "AwaitingReview" | "Paid" | "Failed" | "Refunded" | "Cancelled";
export type DarbAssabilShipmentCreationStatus = "Creating" | "Created" | "Failed";

export interface OrderShipment {
    provider: "DARB_ASSABIL";
    status: DarbAssabilShipmentCreationStatus;
    remoteShipmentId: string | null;
    remoteReference: string | null;
    remoteStatus: string | null;
    attemptCount: number;
    lastErrorCode: string | null;
    lastErrorMessage: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface OrderItem {
    id: number;
    productId: number;
    productName: string;
    colorName: string | null;
    colorHex: string | null;
    colorSku: string | null;
    colorImageUrl: string | null;
    quantity: number;
    unitPrice: number;
    unitCost: number | null;
    lineTotal: number;
    productType: "Physical" | "Digital";
    digitalInstructions?: string | null;
    widthCM: number;
    heightCM: number;
    lengthCM: number;
    fragile: boolean;
    allowInspection: boolean;
    allowTesting: boolean;
}

export interface Order {
    id: number;
    merchantId: number;
    customerId?: number | null;
    customerName: string;
    customerEmail: string;
    customerPhone: string | null;
    shippingProvider?: string | null;
    shippingServiceId?: string | null;
    shippingPaymentBy?: string | null;
    shippingCurrency?: string | null;
    shippingQuotedAt?: string | null;
    destinationBranchId?: string | null;
    destinationCountryCode?: string | null;
    destinationCity?: string | null;
    destinationArea?: string | null;
    destinationAddress?: string | null;
    destinationLatitude?: number | null;
    destinationLongitude?: number | null;
    notes?: string | null;
    orderStatus: OrderStatus;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    paymentProofAvailable: boolean;
    paymentProofFileName?: string | null;
    paymentProofContentType?: string | null;
    paymentProofFileSize?: number | null;
    paymentProofUploadedAt?: string | null;
    paymentProofReviewedAt?: string | null;
    subtotal: number;
    providerShippingAmount: number;
    shippingAmount: number;
    totalAmount: number;
    amountDueNow: number;
    cashDueOnDelivery: number;
    items: OrderItem[];
    darbAssabilShipment: OrderShipment | null;
    createdAt: string;
    updatedAt: string;
    paidAt?: string | null;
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

export interface CreateOrderItemPayload { productId: number; quantity: number; }
export interface CreateOrderPayload {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    items: CreateOrderItemPayload[];
}

export async function getOrders(getToken: GetTokenFunction, merchantId: number, page = 0, size = 10): Promise<PaginationResponse<Order>> {
    return authenticatedRequest<PaginationResponse<Order>>(getToken, `/api/v1/merchants/${merchantId}/orders?page=${page}&size=${size}`);
}

export async function getAllOrders(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<Order[]> {
    const pageSize = 100;
    const firstPage = await getOrders(
        getToken,
        merchantId,
        0,
        pageSize,
    );
    const orders = [...firstPage.content];

    for (let page = 1; page < firstPage.totalPages; page += 1) {
        const response = await getOrders(
            getToken,
            merchantId,
            page,
            pageSize,
        );
        orders.push(...response.content);
    }

    return orders;
}

export async function getOrder(getToken: GetTokenFunction, merchantId: number, orderId: number): Promise<Order> {
    return authenticatedRequest<Order>(getToken, `/api/v1/merchants/${merchantId}/orders/${orderId}`);
}

export async function createOrder(getToken: GetTokenFunction, merchantId: number, payload: CreateOrderPayload): Promise<Order> {
    return authenticatedRequest<Order>(getToken, `/api/v1/merchants/${merchantId}/orders`, { method: "POST", body: JSON.stringify(payload) });
}

export async function updateOrderStatus(getToken: GetTokenFunction, merchantId: number, orderId: number, orderStatus: OrderStatus): Promise<Order> {
    return authenticatedRequest<Order>(getToken, `/api/v1/merchants/${merchantId}/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ orderStatus }) });
}

export async function updatePaymentStatus(getToken: GetTokenFunction, merchantId: number, orderId: number, paymentStatus: PaymentStatus): Promise<Order> {
    return authenticatedRequest<Order>(getToken, `/api/v1/merchants/${merchantId}/orders/${orderId}/payment-status`, { method: "PATCH", body: JSON.stringify({ paymentStatus }) });
}

export async function cancelOrder(getToken: GetTokenFunction, merchantId: number, orderId: number): Promise<Order> {
    return authenticatedRequest<Order>(getToken, `/api/v1/merchants/${merchantId}/orders/${orderId}/cancel`, { method: "POST" });
}

export async function createDarbAssabilShipment(getToken: GetTokenFunction, merchantId: number, orderId: number): Promise<Order> {
    return authenticatedRequest<Order>(
        getToken,
        `/api/v1/merchants/${merchantId}/integrations/darb-assabil/orders/${orderId}/shipment`,
        { method: "POST" },
    );
}

export async function syncDarbAssabilShipment(
    getToken: GetTokenFunction,
    merchantId: number,
    orderId: number,
): Promise<Order> {
    return authenticatedRequest<Order>(
        getToken,
        `/api/v1/merchants/${merchantId}/integrations/darb-assabil/orders/${orderId}/shipment/sync`,
        { method: "POST" },
    );
}

export async function cancelDarbAssabilShipment(
    getToken: GetTokenFunction,
    merchantId: number,
    orderId: number,
): Promise<Order> {
    return authenticatedRequest<Order>(
        getToken,
        `/api/v1/merchants/${merchantId}/integrations/darb-assabil/orders/${orderId}/shipment`,
        { method: "DELETE" },
    );
}


export async function getOrderPaymentProof(
    getToken: GetTokenFunction,
    merchantId: number,
    orderId: number,
): Promise<Blob> {
    return authenticatedBlobRequest(
        getToken,
        `/api/v1/merchants/${merchantId}/orders/${orderId}/payment-proof`,
    );
}

export async function approveBankTransferPayment(
    getToken: GetTokenFunction,
    merchantId: number,
    orderId: number,
): Promise<Order> {
    return authenticatedRequest<Order>(
        getToken,
        `/api/v1/merchants/${merchantId}/orders/${orderId}/payment/approve`,
        { method: "POST" },
    );
}

export async function rejectBankTransferPayment(
    getToken: GetTokenFunction,
    merchantId: number,
    orderId: number,
): Promise<Order> {
    return authenticatedRequest<Order>(
        getToken,
        `/api/v1/merchants/${merchantId}/orders/${orderId}/payment/reject`,
        { method: "POST" },
    );
}

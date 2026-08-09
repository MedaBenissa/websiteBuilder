import {
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export type MerchantNotificationType =
    | "ORDER_RECEIVED"
    | "ORDER_CONFIRMED"
    | "ORDER_COMPLETED"
    | "ORDER_CANCELLED"
    | "PAYMENT_PROOF_SUBMITTED"
    | "PAYMENT_PAID"
    | "PAYMENT_FAILED"
    | "PAYMENT_REFUNDED"
    | "DARB_SHIPMENT_CREATED"
    | "DARB_SHIPMENT_FAILED"
    | "DARB_SHIPMENT_CANCELLED"
    | "DARB_SHIPMENT_STATUS_UPDATED";

export interface MerchantNotification {
    id: number;
    type: MerchantNotificationType;
    orderId: number | null;
    customerName: string | null;
    amount: number | null;
    orderStatus: string | null;
    paymentStatus: string | null;
    remoteStatus: string | null;
    createdAt: string;
    read: boolean;
}

export interface MerchantNotificationList {
    notifications: MerchantNotification[];
    unreadCount: number;
}

type NotificationRequestEntry = {
    promise: Promise<MerchantNotificationList>;
    expiresAt: number;
};

const notificationRequests =
    new Map<string, NotificationRequestEntry>();

/*
 * React StrictMode mounts effects twice in development. Focus and polling can
 * also happen at almost the same moment. Share one GET request for a very short
 * window so those callers receive the same promise rather than contacting the
 * backend twice.
 */
const NOTIFICATION_REQUEST_DEDUPE_MS = 1_000;

export function getMerchantNotifications(
    getToken: GetTokenFunction,
    merchantId: number,
    limit = 20,
): Promise<MerchantNotificationList> {
    const key = `${merchantId}:${limit}`;
    const now = Date.now();
    const existing = notificationRequests.get(key);

    if (
        existing &&
        existing.expiresAt > now
    ) {
        return existing.promise;
    }

    const promise =
        authenticatedRequest<MerchantNotificationList>(
            getToken,
            `/api/v1/merchants/${merchantId}/notifications?limit=${limit}`,
        );

    notificationRequests.set(key, {
        promise,
        expiresAt:
            now +
            NOTIFICATION_REQUEST_DEDUPE_MS,
    });

    void promise.catch(() => {
        const current =
            notificationRequests.get(key);

        if (current?.promise === promise) {
            notificationRequests.delete(key);
        }
    });

    return promise;
}

export function markMerchantNotificationRead(
    getToken: GetTokenFunction,
    merchantId: number,
    notificationId: number,
): Promise<void> {
    return authenticatedRequest<void>(
        getToken,
        `/api/v1/merchants/${merchantId}/notifications/${notificationId}/read`,
        { method: "POST" },
    );
}

export function markAllMerchantNotificationsRead(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<void> {
    return authenticatedRequest<void>(
        getToken,
        `/api/v1/merchants/${merchantId}/notifications/read-all`,
        { method: "POST" },
    );
}

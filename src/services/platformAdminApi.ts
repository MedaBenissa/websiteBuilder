import {
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export interface PlatformRevenueByCurrency {
    currencyCode: string;
    revenue: number;
}

export interface PlatformOverviewSummary {
    merchantCount: number;
    publishedStorefrontCount: number;
    trialingSubscriptionCount: number;
    activeSubscriptionCount: number;
    expiredSubscriptionCount: number;
    ordersLast30Days: number;
    awaitingPaymentReviewCount: number;
    openOrderCount: number;
    paidRevenueLast30Days: PlatformRevenueByCurrency[];
}

/** Contains merchant-level aggregates only — never customer or payment-proof data. */
export interface PlatformMerchantOverview {
    merchantId: number;
    merchantName: string;
    slug: string;
    currencyCode: string;
    merchantStatus: string;
    storefrontStatus: string;
    subscriptionStatus: string;
    trialEndsAt: string | null;
    currentPeriodEndsAt: string | null;
    ordersLast30Days: number;
    paidOrdersLast30Days: number;
    paidRevenueLast30Days: number;
    awaitingPaymentReviewCount: number;
    openOrderCount: number;
    lastOrderAt: string | null;
}

export interface PlatformMerchantOverviewPage {
    items: PlatformMerchantOverview[];
    page: number;
    size: number;
    totalItems: number;
    totalPages: number;
}

export interface PlatformAdminOverview {
    generatedAt: string;
    summary: PlatformOverviewSummary;
    merchants: PlatformMerchantOverviewPage;
}

export function getPlatformAdminOverview(
    getToken: GetTokenFunction,
    page = 0,
    size = 20,
) {
    return authenticatedRequest<PlatformAdminOverview>(
        getToken,
        `/api/v1/platform-admin/overview?page=${Math.max(0, page)}&size=${Math.min(Math.max(1, size), 50)}`,
    );
}

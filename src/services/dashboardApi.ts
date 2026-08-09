import {
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export interface DashboardMetric {
    current: number;
    previous: number;
    percentageChange: number;
}

export interface DailyPerformancePoint {
    date: string;
    revenue: number;
    grossProfit: number;
    orderCount: number;
}

export interface DashboardStatusCount {
    status: string;
    count: number;
}

export interface DashboardRecentOrder {
    id: number;
    customerName: string;
    totalAmount: number;
    orderStatus: string;
    paymentStatus: string;
    darbStatus: string;
    createdAt: string;
}

export interface DashboardInventoryItem {
    id: number;
    name: string;
    stockQuantity: number;
    status: "LOW_STOCK" | "OUT_OF_STOCK";
}

export interface DashboardInventoryHealth {
    totalProducts: number;
    activeProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    alerts: DashboardInventoryItem[];
}

export interface DashboardTopProduct {
    productId: number;
    productName: string;
    unitsSold: number;
    revenue: number;
    stockQuantity: number | null;
}

export interface DashboardStorefrontHealth {
    status: string;
    setupStatus: string;
    themePreset: string | null;
    publishedAt: string | null;
    hasUnpublishedChanges: boolean;
}

export interface DashboardDarbHealth {
    connectionStatus: string;
    lastVerifiedAt: string | null;
    createdShipments: number;
    failedShipments: number;
    activeShipments: number;
}

export interface DashboardSummary {
    days: number;
    revenue: DashboardMetric;
    grossProfit: DashboardMetric;
    orders: DashboardMetric;
    averageOrderValue: DashboardMetric;
    grossProfitComplete: boolean;
    inventory: DashboardInventoryHealth;
    performance: DailyPerformancePoint[];
    orderStatuses: DashboardStatusCount[];
    paymentStatuses: DashboardStatusCount[];
    darbStatuses: DashboardStatusCount[];
    recentOrders: DashboardRecentOrder[];
    topProducts: DashboardTopProduct[];
    storefront: DashboardStorefrontHealth;
    darb: DashboardDarbHealth;
}

function finiteNumber(
    value: unknown,
): number {
    const parsed =
        typeof value === "number"
            ? value
            : Number(value);

    return Number.isFinite(parsed)
        ? parsed
        : 0;
}

function normalizeMetric(
    value: DashboardMetric,
): DashboardMetric {
    return {
        current: finiteNumber(value?.current),
        previous: finiteNumber(value?.previous),
        percentageChange: finiteNumber(
            value?.percentageChange,
        ),
    };
}

function normalizeDashboardSummary(
    value: DashboardSummary,
): DashboardSummary {
    return {
        ...value,
        days: finiteNumber(value.days),
        revenue: normalizeMetric(value.revenue),
        grossProfit: normalizeMetric(
            value.grossProfit,
        ),
        orders: normalizeMetric(value.orders),
        averageOrderValue: normalizeMetric(
            value.averageOrderValue,
        ),
        inventory: {
            ...value.inventory,
            totalProducts: finiteNumber(
                value.inventory?.totalProducts,
            ),
            activeProducts: finiteNumber(
                value.inventory?.activeProducts,
            ),
            lowStockProducts: finiteNumber(
                value.inventory?.lowStockProducts,
            ),
            outOfStockProducts: finiteNumber(
                value.inventory?.outOfStockProducts,
            ),
            alerts: (
                value.inventory?.alerts ?? []
            ).map((item) => ({
                ...item,
                id: finiteNumber(item.id),
                stockQuantity: finiteNumber(
                    item.stockQuantity,
                ),
            })),
        },
        performance: (
            value.performance ?? []
        ).map((point) => ({
            ...point,
            revenue: finiteNumber(point.revenue),
            grossProfit: finiteNumber(
                point.grossProfit,
            ),
            orderCount: finiteNumber(
                point.orderCount,
            ),
        })),
        orderStatuses: (
            value.orderStatuses ?? []
        ).map((item) => ({
            ...item,
            count: finiteNumber(item.count),
        })),
        paymentStatuses: (
            value.paymentStatuses ?? []
        ).map((item) => ({
            ...item,
            count: finiteNumber(item.count),
        })),
        darbStatuses: (
            value.darbStatuses ?? []
        ).map((item) => ({
            ...item,
            count: finiteNumber(item.count),
        })),
        recentOrders: (
            value.recentOrders ?? []
        ).map((order) => ({
            ...order,
            id: finiteNumber(order.id),
            totalAmount: finiteNumber(
                order.totalAmount,
            ),
        })),
        topProducts: (
            value.topProducts ?? []
        ).map((product) => ({
            ...product,
            productId: finiteNumber(
                product.productId,
            ),
            unitsSold: finiteNumber(
                product.unitsSold,
            ),
            revenue: finiteNumber(
                product.revenue,
            ),
            stockQuantity:
                product.stockQuantity === null
                    ? null
                    : finiteNumber(
                          product.stockQuantity,
                      ),
        })),
        darb: {
            ...value.darb,
            createdShipments: finiteNumber(
                value.darb?.createdShipments,
            ),
            failedShipments: finiteNumber(
                value.darb?.failedShipments,
            ),
            activeShipments: finiteNumber(
                value.darb?.activeShipments,
            ),
        },
    };
}

export async function getDashboardSummary(
    getToken: GetTokenFunction,
    merchantId: number,
    days = 30,
): Promise<DashboardSummary> {
    const response =
        await authenticatedRequest<DashboardSummary>(
            getToken,
            `/api/v1/merchants/${merchantId}/dashboard/summary?days=${days}`,
        );

    return normalizeDashboardSummary(response);
}

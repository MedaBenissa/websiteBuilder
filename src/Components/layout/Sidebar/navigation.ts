import {
    LayoutDashboard,
    Package,
    PlugZap,
    CreditCard,
    LifeBuoy,
    Settings,
    ShieldCheck,
    ShoppingCart,
    Users,
    Store,
    type LucideIcon,
} from "lucide-react";

export interface NavigationItem {
    label: string;
    path: string;
    icon: LucideIcon;
}

export const navigationItems: NavigationItem[] =
    [
        {
            label: "Dashboard",
            path: "/dashboard",
            icon: LayoutDashboard,
        },
        {
            label: "Orders",
            path: "/orders",
            icon: ShoppingCart,
        },
        {
            label: "Products",
            path: "/products",
            icon: Package,
        },
        {
            label: "Customers",
            path: "/customers",
            icon: Users,
        },
        {
            label: "Online store",
            path: "/store",
            icon: Store,
        },
    ];

export const managementItems: NavigationItem[] =
    [
        {
            label: "Store settings",
            path: "/merchant/settings",
            icon: Settings,
        },
        {
            label: "Integrations",
            path: "/merchant/integrations",
            icon: PlugZap,
        },
        {
            label: "Subscription & billing",
            path: "/merchant/billing",
            icon: CreditCard,
        },
        {
            label: "Support",
            path: "/support",
            icon: LifeBuoy,
        },
    ];

/**
 * This list is rendered only after the client has identified a platform
 * administrator. Server-side authorization remains the security boundary.
 */
export const platformAdminItems: NavigationItem[] =
    [
        {
            label: "Platform overview",
            path: "/platform-admin/overview",
            icon: ShieldCheck,
        },
        {
            label: "Platform subscriptions",
            path: "/platform-admin/subscriptions",
            icon: CreditCard,
        },
    ];

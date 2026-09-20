import {
    SignOutButton,
    useAuth,
} from "@clerk/react";

import {
    useEffect,
    useState,
} from "react";

import {
    LogOut,
    PanelLeftClose,
    PanelLeftOpen,
    X,
} from "lucide-react";

import {
    NavLink,
} from "react-router";

import {
    useCurrentUser,
} from "../../../Context/CurrentUserContext";

import {
    useMerchant,
} from "../../../Context/MerchantContext";

import {
    useI18n,
} from "../../../i18n/I18nProvider";

import {
    getStorefrontEditor,
} from "../../../services/storefrontApi";

import {
    merchantStorefrontContactFrom,
} from "../../../storefront/storefrontData";

import {
    hydrateStorefrontSite,
} from "../../../storefront/storefrontPersistence";

import {
    managementItems,
    navigationItems,
    platformAdminItems,
    type NavigationItem,
} from "./navigation";

interface SidebarProps {
    /*
     * Mobile drawer state.
     */
    isOpen: boolean;
    onClose: () => void;

    /*
     * Desktop compact state.
     */
    isCollapsed: boolean;
    onToggleCollapsed: () => void;
}

function SidebarLink({
    item,
    onClick,
    isCollapsed,
}: {
    item: NavigationItem;
    onClick: () => void;
    isCollapsed: boolean;
}) {
    const Icon = item.icon;
    const {
        t,
    } = useI18n();
    const label = t(item.label);

    return (
        <NavLink
            to={item.path}
            onClick={onClick}
            end={
                item.path === "/dashboard"
            }
            title={
                isCollapsed
                    ? label
                    : undefined
            }
            className={({ isActive }) =>
                [
                    "group relative flex rounded-xl py-3",
                    "text-sm font-medium transition",
                    isCollapsed
                        ? "lg:justify-center lg:px-0"
                        : "gap-3 px-3",
                    isActive
                        ? "bg-[#D98A16] text-[#0B1F33] shadow-lg shadow-black/10"
                        : "text-slate-300 hover:bg-white/10 hover:text-white",
                ].join(" ")
            }
        >
            <Icon
                size={19}
                className="shrink-0"
            />

            <span
                className={
                    isCollapsed
                        ? "lg:hidden"
                        : ""
                }
            >
                {label}
            </span>

            {isCollapsed && (
                <span
                    className={[
                        "pointer-events-none absolute start-full top-1/2 z-[70]",
                        "ms-3 hidden -translate-y-1/2 whitespace-nowrap",
                        "rounded-lg border border-white/15 bg-[#0B1F33]",
                        "px-3 py-2 text-xs font-medium text-white shadow-xl",
                        "group-hover:lg:block",
                    ].join(" ")}
                >
                    {label}
                </span>
            )}
        </NavLink>
    );
}

export default function Sidebar({
    isOpen,
    onClose,
    isCollapsed,
    onToggleCollapsed,
}: SidebarProps) {
    const {
        t,
    } = useI18n();
    const {
        currentUser,
        loading,
    } = useCurrentUser();

    const {
        activeMerchant,
    } = useMerchant();

    const {
        getToken,
        isLoaded: authLoaded,
        isSignedIn,
    } = useAuth();

    const [merchantLogoUrl, setMerchantLogoUrl] =
        useState<string | null>(null);

    const displayName =
        currentUser
            ? `${currentUser.firstName} ${currentUser.lastName}`.trim()
            : "User";

    const email =
        currentUser?.email ?? "";

    const merchantName =
        activeMerchant?.name ?? "Platform";

    const merchantInitial =
        merchantName
            .trim()
            .charAt(0)
            .toUpperCase() || "P";

    useEffect(() => {
        const merchant = activeMerchant;

        if (!merchant || !authLoaded || !isSignedIn) {
            setMerchantLogoUrl(null);
            return;
        }

        const cachedLogo =
            merchantLogoCache.get(merchant.id);

        if (cachedLogo !== undefined) {
            setMerchantLogoUrl(cachedLogo);
            return;
        }

        let cancelled = false;

        void getStorefrontEditor(
            getToken,
            merchant.id,
        )
            .then((response) => {
                const site = hydrateStorefrontSite(
                    response.storefront,
                    response.pages,
                    merchant.name,
                    merchantStorefrontContactFrom(
                        merchant,
                    ),
                );

                const logoUrl =
                    site.branding.logoUrl ||
                    site.header.logoUrl ||
                    null;

                merchantLogoCache.set(
                    merchant.id,
                    logoUrl,
                );

                if (!cancelled) {
                    setMerchantLogoUrl(logoUrl);
                }
            })
            .catch(() => {
                merchantLogoCache.set(
                    merchant.id,
                    null,
                );

                if (!cancelled) {
                    setMerchantLogoUrl(null);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [
        activeMerchant,
        authLoaded,
        getToken,
        isSignedIn,
    ]);

    return (
        <aside
            data-open={isOpen ? "true" : "false"}
            className={[
                "app-sidebar fixed inset-y-0 left-0 z-50 w-[min(20rem,calc(100vw-3rem))]",
                "flex flex-col overflow-visible",
                "border-r border-[#163651] bg-[#0B1F33]",
                "transition-[width,transform] duration-300 ease-in-out",
                "lg:translate-x-0",
                isCollapsed
                    ? "lg:w-20"
                    : "lg:w-72",
                isOpen
                    ? "pointer-events-auto translate-x-0"
                    : "pointer-events-none invisible -translate-x-full lg:pointer-events-auto lg:visible",
            ].join(" ")}
        >
            <div
                className={[
                    "flex h-20 shrink-0 items-center border-b border-white/10",
                    isCollapsed
                        ? "justify-between px-4 lg:justify-center"
                        : "justify-between px-6",
                ].join(" ")}
            >
                <div
                    className={[
                        "flex min-w-0 items-center",
                        isCollapsed
                            ? "gap-0 lg:justify-center"
                            : "gap-3",
                    ].join(" ")}
                >
                    <div
                        className={[
                            "flex h-10 w-10 shrink-0 items-center justify-center",
                            "overflow-hidden rounded-xl bg-[#D98A16] font-bold text-[#0B1F33]",
                            "shadow-lg shadow-black/20",
                        ].join(" ")}
                    >
                        {merchantLogoUrl ? (
                            <img
                                src={merchantLogoUrl}
                                alt=""
                                className="h-full w-full bg-white object-contain p-1"
                                onError={() => {
                                    if (activeMerchant) {
                                        merchantLogoCache.set(
                                            activeMerchant.id,
                                            null,
                                        );
                                    }
                                    setMerchantLogoUrl(null);
                                }}
                            />
                        ) : (
                            merchantInitial
                        )}
                    </div>

                    <div
                        className={
                            isCollapsed
                                ? "ms-3 min-w-0 lg:hidden"
                                : "min-w-0"
                        }
                    >
                        <p className="max-w-44 truncate font-bold text-white">
                            {merchantName}
                        </p>

                        <p className="max-w-44 truncate text-xs text-slate-500">
                            {activeMerchant
                                ? `/${activeMerchant.slug}`
                                : "Commerce workspace"}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    aria-label={t("Close navigation")}
                    onPointerDown={(event) => {
                        event.preventDefault();
                        onClose();
                    }}
                    className={[
                        "relative z-[60] touch-manipulation rounded-lg p-2 text-slate-400 cursor-pointer",
                        "hover:bg-white/10 hover:text-white",
                        "lg:hidden",
                    ].join(" ")}
                >
                    <X size={20} />
                </button>
            </div>

            <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-visible px-4 py-6">
                <p
                    className={[
                        "mb-3 text-xs font-semibold uppercase",
                        "tracking-[0.16em] text-slate-400",
                        isCollapsed
                            ? "px-0 text-center lg:hidden"
                            : "px-3",
                    ].join(" ")}
                >
                    {t("Workspace")}
                </p>

                {navigationItems.map(
                    (item) => (
                        <SidebarLink
                            key={item.path}
                            item={item}
                            onClick={onClose}
                            isCollapsed={
                                isCollapsed
                            }
                        />
                    ),
                )}

                <p
                    className={[
                        "mb-3 mt-8 text-xs font-semibold uppercase",
                        "tracking-[0.16em] text-slate-400",
                        isCollapsed
                            ? "px-0 text-center lg:hidden"
                            : "px-3",
                    ].join(" ")}
                >
                    {t("Management")}
                </p>

                {managementItems.map(
                    (item) => (
                        <SidebarLink
                            key={item.path}
                            item={item}
                            onClick={onClose}
                            isCollapsed={
                                isCollapsed
                            }
                        />
                    ),
                )}

                {currentUser?.role === "PlatformAdmin" && (
                    <>
                        <p
                            className={[
                                "mb-3 mt-8 text-xs font-semibold uppercase",
                                "tracking-[0.16em] text-violet-300",
                                isCollapsed
                                    ? "px-0 text-center lg:hidden"
                                    : "px-3",
                            ].join(" ")}
                        >
                            {t("Platform")}
                        </p>

                        {platformAdminItems.map(
                            (item) => (
                                <SidebarLink
                                    key={item.path}
                                    item={item}
                                    onClick={onClose}
                                    isCollapsed={isCollapsed}
                                />
                            ),
                        )}
                    </>
                )}
            </nav>

            <div className="shrink-0 border-t border-white/10 p-4">
                <div
                    className={
                        isCollapsed
                            ? "lg:hidden"
                            : ""
                    }
                >
                    <div className="mb-3 min-w-0 rounded-xl bg-white/5 px-3 py-3">
                        <p className="truncate text-sm font-medium text-white">
                            {loading
                                ? t("Loading...")
                                : displayName}
                        </p>

                        <p className="mt-0.5 truncate text-xs text-slate-500">
                            {email}
                        </p>
                    </div>
                </div>

                <SignOutButton redirectUrl="/sign-in">
                    <button
                        type="button"
                        title={
                            isCollapsed
                                ? t("Log out")
                                : undefined
                        }
                        className={[
                            "flex w-full items-center rounded-xl py-3",
                            "text-sm font-medium text-slate-400 transition",
                            "hover:bg-rose-500/10 hover:text-rose-300",
                            isCollapsed
                                ? "lg:justify-center lg:px-0"
                                : "gap-3 px-3",
                        ].join(" ")}
                    >
                        <LogOut
                            size={19}
                            className="shrink-0"
                        />

                        <span
                            className={
                                isCollapsed
                                    ? "lg:hidden"
                                    : ""
                            }
                        >
                            {t("Log out")}
                        </span>
                    </button>
                </SignOutButton>

                <button
                    type="button"
                    onClick={
                        onToggleCollapsed
                    }
                    aria-label={
                        isCollapsed
                            ? t("Expand sidebar")
                            : t("Collapse sidebar")
                    }
                    title={
                        isCollapsed
                            ? t("Expand sidebar")
                            : t("Collapse sidebar")
                    }
                    className={[
                        "mt-2 hidden w-full items-center rounded-xl py-3",
                        "text-sm font-medium text-slate-400 transition",
                        "hover:bg-white/10 hover:text-white lg:flex cursor-pointer",
                        isCollapsed
                            ? "justify-center px-0"
                            : "gap-3 px-3",
                    ].join(" ")}
                >
                    {isCollapsed ? (
                        <PanelLeftOpen
                            size={19}
                        />
                    ) : (
                        <PanelLeftClose
                            size={19}
                        />
                    )}

                    {!isCollapsed && (
                        <span>
                            {t("Collapse sidebar")}
                        </span>
                    )}
                </button>
            </div>
        </aside>
    );
}

const merchantLogoCache =
    new Map<number, string | null>();

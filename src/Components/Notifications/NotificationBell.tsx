import {
    Bell,
    CheckCheck,
    CircleAlert,
    Clock3,
    PackageCheck,
    RefreshCw,
    ShoppingBag,
    Truck,
    WalletCards,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    useAuth,
} from "@clerk/react";

import {
    useNavigate,
} from "react-router";

import {
    useMerchant,
} from "../../Context/MerchantContext";

import {
    useI18n,
} from "../../i18n/I18nProvider";

import {
    getMerchantNotifications,
    markAllMerchantNotificationsRead,
    markMerchantNotificationRead,
    type MerchantNotification,
} from "../../services/notificationApi";

const POLL_INTERVAL_MS = 20_000;

/*
 * Component instances are intentionally recreated by React StrictMode during
 * development. Keep browser-notification IDs at module scope so the same
 * notification cannot be displayed twice across that remount.
 */
const shownBrowserNotificationIds =
    new Set<number>();

const MAX_SHOWN_BROWSER_NOTIFICATION_IDS = 200;

function notificationIcon(
    type: MerchantNotification["type"],
) {
    if (type.startsWith("PAYMENT_")) {
        return WalletCards;
    }

    if (type.startsWith("DARB_")) {
        return type === "DARB_SHIPMENT_FAILED"
            ? CircleAlert
            : Truck;
    }

    if (
        type === "ORDER_CONFIRMED" ||
        type === "ORDER_COMPLETED"
    ) {
        return PackageCheck;
    }

    return ShoppingBag;
}

function relativeTime(
    value: string,
    locale: "ar" | "en",
): string {
    const timestamp = new Date(value).getTime();
    const differenceSeconds = Math.round(
        (timestamp - Date.now()) / 1000,
    );
    const formatter = new Intl.RelativeTimeFormat(
        locale === "ar" ? "ar" : "en",
        { numeric: "auto" },
    );

    if (Math.abs(differenceSeconds) < 60) {
        return formatter.format(
            differenceSeconds,
            "second",
        );
    }

    const minutes = Math.round(
        differenceSeconds / 60,
    );

    if (Math.abs(minutes) < 60) {
        return formatter.format(minutes, "minute");
    }

    const hours = Math.round(minutes / 60);

    if (Math.abs(hours) < 24) {
        return formatter.format(hours, "hour");
    }

    const days = Math.round(hours / 24);
    return formatter.format(days, "day");
}

export default function NotificationBell() {
    const {
        activeMerchant,
    } = useMerchant();
    const {
        getToken,
    } = useAuth();
    const {
        locale,
        t,
    } = useI18n();
    const navigate = useNavigate();

    const merchantId = activeMerchant?.id ?? null;

    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notifications, setNotifications] =
        useState<MerchantNotification[]>([]);
    const [unreadCount, setUnreadCount] =
        useState(0);
    const [browserPermission, setBrowserPermission] =
        useState<NotificationPermission | "unsupported">(
            () =>
                "Notification" in window
                    ? window.Notification.permission
                    : "unsupported",
        );

    const rootRef = useRef<HTMLDivElement | null>(null);
    const initialLoadRef = useRef(false);
    const newestNotificationIdRef = useRef<number | null>(
        null,
    );
    const loadInFlightRef =
        useRef<Promise<void> | null>(null);

    const notificationCopy = useCallback(
        (notification: MerchantNotification) => {
            const orderNumber = notification.orderId
                ? `#${String(notification.orderId).padStart(6, "0")}`
                : "";

            const titleByType: Record<
                MerchantNotification["type"],
                string
            > = {
                ORDER_RECEIVED: t("New order received"),
                ORDER_CONFIRMED: t("Order confirmed"),
                ORDER_COMPLETED: t("Order completed"),
                ORDER_CANCELLED: t("Order cancelled"),
                PAYMENT_PROOF_SUBMITTED: t("Bank transfer proof submitted"),
                PAYMENT_PAID: t("Payment received"),
                PAYMENT_FAILED: t("Payment failed"),
                PAYMENT_REFUNDED: t("Payment refunded"),
                DARB_SHIPMENT_CREATED: t("Darb shipment created"),
                DARB_SHIPMENT_FAILED: t("Darb shipment failed"),
                DARB_SHIPMENT_CANCELLED: t("Darb shipment cancelled"),
                DARB_SHIPMENT_STATUS_UPDATED: t("Darb shipment updated"),
            };

            const details = [
                orderNumber,
                notification.customerName,
                notification.remoteStatus
                    ? t(
                          notification.remoteStatus
                              .split("-")
                              .map(
                                  (part) =>
                                      part.charAt(0).toUpperCase() +
                                      part.slice(1),
                              )
                              .join(" "),
                      )
                    : null,
            ].filter(Boolean);

            return {
                title: titleByType[notification.type],
                message: details.join(" · "),
            };
        },
        [t],
    );

    const showBrowserNotification = useCallback(
        (notification: MerchantNotification) => {
            if (
                !("Notification" in window) ||
                window.Notification.permission !== "granted"
            ) {
                return;
            }

            if (
                shownBrowserNotificationIds.has(
                    notification.id,
                )
            ) {
                return;
            }

            shownBrowserNotificationIds.add(
                notification.id,
            );

            if (
                shownBrowserNotificationIds.size >
                MAX_SHOWN_BROWSER_NOTIFICATION_IDS
            ) {
                const oldestId =
                    shownBrowserNotificationIds
                        .values()
                        .next()
                        .value;

                if (oldestId !== undefined) {
                    shownBrowserNotificationIds.delete(
                        oldestId,
                    );
                }
            }

            const copy = notificationCopy(notification);
            const browserNotification = new window.Notification(
                copy.title,
                {
                    body: copy.message,
                    tag: `merchant-notification-${notification.id}`,
                },
            );

            browserNotification.onclick = () => {
                window.focus();
                navigate("/orders");
                browserNotification.close();
            };
        },
        [navigate, notificationCopy],
    );

    const loadNotifications = useCallback(
        (silent = false): Promise<void> => {
            if (merchantId === null) {
                setNotifications([]);
                setUnreadCount(0);
                return Promise.resolve();
            }

            if (loadInFlightRef.current) {
                return loadInFlightRef.current;
            }

            if (!silent) {
                setLoading(true);
            }

            const request = (async () => {
                try {
                    const response =
                        await getMerchantNotifications(
                            getToken,
                            merchantId,
                        );

                const newest = response.notifications[0] ?? null;

                if (
                    initialLoadRef.current &&
                    newest &&
                    newest.id !== newestNotificationIdRef.current &&
                    !newest.read
                ) {
                    showBrowserNotification(newest);
                }

                newestNotificationIdRef.current =
                    newest?.id ?? null;
                initialLoadRef.current = true;
                    setNotifications(
                        response.notifications,
                    );
                    setUnreadCount(
                        response.unreadCount,
                    );
                    setError(null);
                } catch (exception) {
                    if (!silent) {
                        setError(
                            exception instanceof Error
                                ? exception.message
                                : t("Could not load notifications."),
                        );
                    }
                } finally {
                    if (!silent) {
                        setLoading(false);
                    }
                }
            })();

            loadInFlightRef.current = request;

            void request.finally(() => {
                if (
                    loadInFlightRef.current === request
                ) {
                    loadInFlightRef.current = null;
                }
            });

            return request;
        },
        [
            getToken,
            merchantId,
            showBrowserNotification,
            t,
        ],
    );

    useEffect(() => {
        initialLoadRef.current = false;
        newestNotificationIdRef.current = null;
        void loadNotifications();

        const interval = window.setInterval(() => {
            if (document.visibilityState === "visible") {
                void loadNotifications(true);
            }
        }, POLL_INTERVAL_MS);

        function refreshOnFocus() {
            void loadNotifications(true);
        }

        window.addEventListener("focus", refreshOnFocus);

        return () => {
            window.clearInterval(interval);
            window.removeEventListener(
                "focus",
                refreshOnFocus,
            );
        };
    }, [loadNotifications]);

    useEffect(() => {
        function handlePointerDown(event: MouseEvent) {
            if (
                rootRef.current &&
                !rootRef.current.contains(
                    event.target as Node,
                )
            ) {
                setOpen(false);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setOpen(false);
            }
        }

        document.addEventListener(
            "mousedown",
            handlePointerDown,
        );
        document.addEventListener(
            "keydown",
            handleKeyDown,
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handlePointerDown,
            );
            document.removeEventListener(
                "keydown",
                handleKeyDown,
            );
        };
    }, []);

    const visibleUnreadCount = Math.min(
        unreadCount,
        99,
    );

    const hasUnread = unreadCount > 0;

    const unreadLabel = useMemo(
        () =>
            unreadCount === 1
                ? t("1 unread notification")
                : `${unreadCount} ${t("unread notifications")}`,
        [t, unreadCount],
    );

    async function markRead(
        notification: MerchantNotification,
    ) {
        if (merchantId === null || notification.read) {
            return;
        }

        setNotifications((current) =>
            current.map((item) =>
                item.id === notification.id
                    ? { ...item, read: true }
                    : item,
            ),
        );
        setUnreadCount((current) =>
            Math.max(0, current - 1),
        );

        try {
            await markMerchantNotificationRead(
                getToken,
                merchantId,
                notification.id,
            );
        } catch {
            void loadNotifications(true);
        }
    }

    async function markAllRead() {
        if (merchantId === null || unreadCount === 0) {
            return;
        }

        setNotifications((current) =>
            current.map((item) => ({
                ...item,
                read: true,
            })),
        );
        setUnreadCount(0);

        try {
            await markAllMerchantNotificationsRead(
                getToken,
                merchantId,
            );
        } catch {
            void loadNotifications(true);
        }
    }

    async function requestBrowserPermission() {
        if (!("Notification" in window)) {
            return;
        }

        const permission =
            await window.Notification.requestPermission();
        setBrowserPermission(permission);
    }

    return (
        <div
            ref={rootRef}
            className="relative"
        >
            <button
                type="button"
                aria-label={t("Notifications")}
                aria-expanded={open}
                onClick={() => {
                    setOpen((current) => !current);
                    if (!open) {
                        void loadNotifications();
                    }
                }}
                className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-800 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
                <Bell size={19} />

                {hasUnread && (
                    <span className="absolute -end-1.5 -top-1.5 grid min-w-5 h-5 place-items-center rounded-full border-2 border-[#070a13] bg-violet-500 px-1 text-[9px] font-bold leading-none text-white">
                        {unreadCount > 99
                            ? "99+"
                            : visibleUnreadCount}
                    </span>
                )}
            </button>

            {open && (
                <section className="absolute end-0 top-[calc(100%+0.75rem)] z-50 w-[min(92vw,420px)] overflow-hidden rounded-2xl border border-slate-700/90 bg-[#0b0f1a] shadow-2xl shadow-black/50">
                    <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-4 py-4">
                        <div>
                            <h2 className="font-semibold text-white">
                                {t("Notifications")}
                            </h2>
                            <p className="mt-1 text-xs text-slate-500">
                                {hasUnread
                                    ? unreadLabel
                                    : t("You are all caught up.")}
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                title={t("Refresh notifications")}
                                onClick={() =>
                                    void loadNotifications()
                                }
                                className="grid h-9 w-9 place-items-center rounded-xl border border-slate-800 text-slate-500 transition hover:bg-slate-800 hover:text-white"
                            >
                                <RefreshCw
                                    size={15}
                                    className={
                                        loading
                                            ? "animate-spin"
                                            : ""
                                    }
                                />
                            </button>

                            {hasUnread && (
                                <button
                                    type="button"
                                    title={t("Mark all as read")}
                                    onClick={() =>
                                        void markAllRead()
                                    }
                                    className="grid h-9 w-9 place-items-center rounded-xl border border-slate-800 text-slate-500 transition hover:bg-emerald-500/10 hover:text-emerald-300"
                                >
                                    <CheckCheck size={16} />
                                </button>
                            )}
                        </div>
                    </header>

                    {browserPermission === "default" && (
                        <button
                            type="button"
                            onClick={() =>
                                void requestBrowserPermission()
                            }
                            className="flex w-full items-center justify-between gap-3 border-b border-slate-800 bg-violet-500/[0.06] px-4 py-3 text-start text-xs text-violet-200 transition hover:bg-violet-500/10"
                        >
                            <span>
                                {t("Enable browser alerts while the dashboard is open")}
                            </span>
                            <Bell size={15} />
                        </button>
                    )}

                    <div className="max-h-[430px] overflow-y-auto">
                        {error && (
                            <div className="m-4 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-3 text-xs leading-5 text-rose-200">
                                {error}
                            </div>
                        )}

                        {!error &&
                            !loading &&
                            notifications.length === 0 && (
                                <div className="grid min-h-56 place-items-center px-6 text-center">
                                    <div>
                                        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-800 text-slate-500">
                                            <Bell size={20} />
                                        </div>
                                        <p className="mt-4 text-sm font-medium text-slate-300">
                                            {t("No notifications yet")}
                                        </p>
                                        <p className="mt-1 text-xs leading-5 text-slate-600">
                                            {t("Order and delivery updates will appear here.")}
                                        </p>
                                    </div>
                                </div>
                            )}

                        {notifications.map((notification) => {
                            const Icon = notificationIcon(
                                notification.type,
                            );
                            const copy = notificationCopy(
                                notification,
                            );

                            return (
                                <button
                                    key={notification.id}
                                    type="button"
                                    onClick={() => {
                                        void markRead(notification);
                                        setOpen(false);
                                        navigate("/orders");
                                    }}
                                    className={[
                                        "flex w-full items-start gap-3 border-b border-slate-800/75 px-4 py-4 text-start transition last:border-b-0",
                                        notification.read
                                            ? "bg-transparent hover:bg-slate-800/35"
                                            : "bg-violet-500/[0.055] hover:bg-violet-500/[0.09]",
                                    ].join(" ")}
                                >
                                    <div
                                        className={[
                                            "mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border",
                                            notification.type.includes("FAILED")
                                                ? "border-rose-500/20 bg-rose-500/10 text-rose-300"
                                                : notification.type.includes("CANCELLED")
                                                  ? "border-amber-500/20 bg-amber-500/10 text-amber-300"
                                                  : "border-violet-500/20 bg-violet-500/10 text-violet-300",
                                        ].join(" ")}
                                    >
                                        <Icon size={18} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-3">
                                            <p className="text-sm font-semibold text-slate-200">
                                                {copy.title}
                                            </p>
                                            {!notification.read && (
                                                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-violet-400" />
                                            )}
                                        </div>

                                        {copy.message && (
                                            <p className="mt-1 truncate text-xs text-slate-500">
                                                {copy.message}
                                            </p>
                                        )}

                                        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-600">
                                            <Clock3 size={12} />
                                            {relativeTime(
                                                notification.createdAt,
                                                locale,
                                            )}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}
        </div>
    );
}

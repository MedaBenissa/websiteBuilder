import {
    useEffect,
    useState,
    type ReactNode,
} from "react";

import {
    useLocation,
} from "react-router";

import DashboardHeader from "../Dashboard/DashboardHeader";
import Sidebar from "../Sidebar/Sidebar";

interface AppLayoutProps {
    title: string;
    subtitle?: string;
    children: ReactNode;
    contentMode?: "contained" | "workspace";
}

const SIDEBAR_STORAGE_KEY =
    "platform-sidebar-collapsed";

export default function AppLayout({
    title,
    subtitle,
    children,
    contentMode = "contained",
}: AppLayoutProps) {
    const location = useLocation();

    const [
        sidebarOpen,
        setSidebarOpen,
    ] = useState(false);

    const [
        sidebarCollapsed,
        setSidebarCollapsed,
    ] = useState<boolean>(() => {
        return (
            window.localStorage.getItem(
                SIDEBAR_STORAGE_KEY,
            ) === "true"
        );
    });

    function toggleSidebarCollapsed() {
        setSidebarCollapsed(
            (current) => {
                const next = !current;

                window.localStorage.setItem(
                    SIDEBAR_STORAGE_KEY,
                    String(next),
                );

                return next;
            },
        );
    }

    useEffect(() => {
        if (!sidebarOpen) {
            return;
        }

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow =
            "hidden";

        return () => {
            document.body.style.overflow =
                previousOverflow;
        };
    }, [sidebarOpen]);

    useEffect(() => {
        // A drawer belongs to the page that opened it. Closing it after a route
        // change avoids a hidden overlay trapping the next page on phones.
        setSidebarOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        function closeOnEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setSidebarOpen(false);
            }
        }

        const breakpoint = window.matchMedia("(max-width: 1023px)");
        const closeWhenViewportChanges = () => setSidebarOpen(false);

        document.addEventListener("keydown", closeOnEscape);
        breakpoint.addEventListener("change", closeWhenViewportChanges);

        return () => {
            document.removeEventListener("keydown", closeOnEscape);
            breakpoint.removeEventListener("change", closeWhenViewportChanges);
        };
    }, []);

    return (
        <div className="app-layout min-h-screen bg-[#07131F] text-slate-100">
            {sidebarOpen && (
                <button
                    type="button"
                    aria-label="Close sidebar"
                    onPointerDown={(event) => {
                        event.preventDefault();
                        setSidebarOpen(false);
                    }}
                    className="fixed inset-0 z-40 touch-manipulation bg-black/60 backdrop-blur-sm lg:hidden"
                />
            )}

            <Sidebar
                isOpen={sidebarOpen}
                onClose={() =>
                    setSidebarOpen(false)
                }
                isCollapsed={
                    sidebarCollapsed
                }
                onToggleCollapsed={
                    toggleSidebarCollapsed
                }
            />

            <div
                data-sidebar-collapsed={sidebarCollapsed ? "true" : "false"}
                className={[
                    "app-layout-shell min-h-screen min-w-0",
                    "transition-[padding-left] duration-300 ease-in-out",
                    sidebarCollapsed
                        ? "lg:pl-20"
                        : "lg:pl-72",
                ].join(" ")}
            >
                <DashboardHeader
                    title={title}
                    subtitle={subtitle}
                    onOpenSidebar={() =>
                        setSidebarOpen(true)
                    }
                />

                <main className="w-full min-w-0">
                    <div
                        className={
                            contentMode === "workspace"
                                ? [
                                    "w-full min-w-0 max-w-none",
                                    "overflow-visible",
                                ].join(" ")
                                : [
                                    "mx-auto w-full",
                                    "px-4 py-6 sm:px-6 lg:px-8",
                                    sidebarCollapsed
                                        ? "max-w-[1600px]"
                                        : "max-w-[1440px]",
                                ].join(" ")
                        }
                    >
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}

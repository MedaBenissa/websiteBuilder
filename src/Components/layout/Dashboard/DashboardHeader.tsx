import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    SignOutButton,
    useUser,
} from "@clerk/react";

import {
    ChevronDown,
    Languages,
    LogOut,
    Menu,
    Search,
    UserRound,
} from "lucide-react";

import {
    Link,
} from "react-router";

import NotificationBell from "../../Notifications/NotificationBell";

import {
    useCurrentUser,
} from "../../../Context/CurrentUserContext";

import {
    useI18n,
} from "../../../i18n/I18nProvider";

interface DashboardHeaderProps {
    title: string;
    subtitle?: string;
    onOpenSidebar: () => void;
}

export default function DashboardHeader({
    title,
    subtitle,
    onOpenSidebar,
}: DashboardHeaderProps) {
    const {
        locale,
        toggleLocale,
    } = useI18n();

    const {
        user: clerkUser,
    } = useUser();

    const {
        currentUser,
    } = useCurrentUser();

    const [profileMenuOpen, setProfileMenuOpen] =
        useState(false);

    const profileMenuRef =
        useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        function handleOutsideClick(
            event: MouseEvent,
        ) {
            const target =
                event.target as Node;

            if (
                profileMenuRef.current &&
                !profileMenuRef.current.contains(
                    target,
                )
            ) {
                setProfileMenuOpen(false);
            }
        }

        function handleEscape(
            event: KeyboardEvent,
        ) {
            if (event.key === "Escape") {
                setProfileMenuOpen(false);
            }
        }

        document.addEventListener(
            "mousedown",
            handleOutsideClick,
        );

        document.addEventListener(
            "keydown",
            handleEscape,
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleOutsideClick,
            );

            document.removeEventListener(
                "keydown",
                handleEscape,
            );
        };
    }, []);

    const displayName = currentUser
        ? `${currentUser.firstName} ${currentUser.lastName}`.trim()
        : clerkUser?.fullName ?? "User";

    const email =
        currentUser?.email ??
        clerkUser?.primaryEmailAddress
            ?.emailAddress ??
        "";

    const initials = currentUser
        ? `${currentUser.firstName.charAt(
              0,
          )}${currentUser.lastName.charAt(
              0,
          )}`.toUpperCase()
        : "U";

    return (
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#163651] bg-[#0B1F33] px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    aria-label="Open navigation"
                    onClick={onOpenSidebar}
                    className="rounded-xl border border-white/15 p-2.5 text-slate-200 transition hover:border-[#D98A16] hover:bg-white/[0.06] lg:hidden"
                >
                    <Menu size={20} />
                </button>

                <div>
                    <h1 className="text-lg font-semibold text-white">
                        {title}
                    </h1>

                    {subtitle && (
                        <p className="text-xs text-slate-500">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
                <div className="relative hidden md:block">
                    <Search
                        size={17}
                        className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                        type="search"
                        placeholder="Search..."
                        className="h-10 w-64 rounded-xl border border-white/15 bg-[#07131F] ps-10 pe-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#D98A16]"
                    />
                </div>

                <NotificationBell />

                <button
                    type="button"
                    onClick={toggleLocale}
                    aria-label={
                        locale === "ar"
                            ? "التبديل إلى الإنجليزية"
                            : "Switch to Arabic"
                    }
                    title={
                        locale === "ar"
                            ? "التبديل إلى الإنجليزية"
                            : "Switch to Arabic"
                    }
                    data-no-translate
                    className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#07131F] px-3 text-xs font-semibold text-slate-200 transition hover:border-[#D98A16] hover:bg-white/[0.06]"
                >
                    <Languages size={17} />
                    <span className="hidden sm:inline">
                        {locale === "ar"
                            ? "EN"
                            : "العربية"}
                    </span>
                </button>

                <div
                    ref={profileMenuRef}
                    className="relative ms-1 border-s border-white/10 ps-3"
                >
                    <button
                        type="button"
                        aria-label="Open profile menu"
                        aria-expanded={
                            profileMenuOpen
                        }
                        onClick={() =>
                            setProfileMenuOpen(
                                (current) =>
                                    !current,
                            )
                        }
                        className="flex items-center gap-3 rounded-xl px-1.5 py-1 transition hover:bg-white/[0.06]"
                    >
                        <div className="hidden min-w-0 text-right sm:block">
                            <p className="max-w-40 truncate text-sm font-medium text-white">
                                {displayName}
                            </p>

                            <p className="max-w-40 truncate text-xs text-slate-500">
                                {email}
                            </p>
                        </div>

                        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#0B1F33]/15 bg-[#0B1F33] text-sm font-semibold text-white">
                            {clerkUser?.imageUrl ? (
                                <img
                                    src={
                                        clerkUser.imageUrl
                                    }
                                    alt=""
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                initials
                            )}
                        </div>

                        <ChevronDown
                            size={16}
                            className={[
                                "hidden text-slate-500 transition-transform sm:block",
                                profileMenuOpen
                                    ? "rotate-180"
                                    : "",
                            ].join(" ")}
                        />
                    </button>

                    {profileMenuOpen && (
                        <div className="absolute end-0 top-[calc(100%+0.75rem)] w-72 overflow-hidden rounded-2xl border border-[#163651] bg-[#0B1F33] shadow-2xl shadow-black/40">
                            <div className="border-b border-white/10 px-4 py-4">
                                <p className="truncate text-sm font-semibold text-white">
                                    {displayName}
                                </p>

                                <p className="mt-1 truncate text-xs text-slate-500">
                                    {email}
                                </p>
                            </div>

                            <div className="p-2">
                                <Link
                                    to="/profile"
                                    onClick={() =>
                                        setProfileMenuOpen(
                                            false,
                                        )
                                    }
                                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/[0.06] hover:text-white"
                                >
                                    <UserRound
                                        size={18}
                                    />

                                    <div>
                                        <p>
                                            Profile settings
                                        </p>

                                        <p className="mt-0.5 text-xs font-normal text-slate-500">
                                            Personal details
                                            and security
                                        </p>
                                    </div>
                                </Link>

                                <SignOutButton redirectUrl="/sign-in">
                                    <button
                                        type="button"
                                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
                                    >
                                        <LogOut
                                            size={18}
                                        />

                                        Log out
                                    </button>
                                </SignOutButton>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

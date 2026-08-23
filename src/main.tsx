import {
    lazy,
    Suspense,
    StrictMode,
    type ReactNode,
} from "react";

import "./storefront/storefront.css";
import "./storefront/storefrontStudio.css";
import "./storefront/storefrontEditor.css";
import "./storefront/storefrontResponsive.css";
import "./storefront/storefrontExperience.css";
import "./storefront/storefrontMobilePolish.css";

import {
    createRoot,
} from "react-dom/client";

import {
    BrowserRouter,
    Navigate,
    Outlet,
    Route,
    Routes,
    useNavigate,
} from "react-router";

import {
    ClerkProvider,
    useAuth,
} from "@clerk/react";

import {
    arSA,
} from "@clerk/localizations";

const arabicClerkLocalization = {
    ...arSA,
    formFieldInputPlaceholder__emailAddress:
        "أدخل عنوان بريدك الإلكتروني",
    formFieldInputPlaceholder__emailAddress_username:
        "أدخل عنوان بريدك الإلكتروني",
    formFieldInputPlaceholder__password:
        "أدخل كلمة المرور",
    formFieldInputPlaceholder__signUpPassword:
        "أنشئ كلمة مرور",
};

import {
    I18nProvider,
    useI18n,
} from "./i18n/I18nProvider";

import {
    CurrentUserProvider,
    useCurrentUser,
} from "./Context/CurrentUserContext";

import {
    MerchantProvider,
    useMerchant,
} from "./Context/MerchantContext";

import "./index.css";
import "./platformMobilePolish.css";
import AppErrorBoundary from "./Components/feedback/AppErrorBoundary";
import GlobalFeedback from "./Components/feedback/GlobalFeedback";

// Route-level splitting keeps the signed-in mobile shell fast. The large editor,
// integrations, and storefront bundles now download only when opened.
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const MerchantOnboardingPage = lazy(() => import("./pages/MerchantOnboardingPage"));
const ProfileSettingsPage = lazy(() => import("./pages/ProfileSettingsPage"));
const MerchantSettingsPage = lazy(() => import("./pages/MerchantSettingsPage"));
const MerchantBillingPage = lazy(() => import("./pages/MerchantBillingPage"));
const PlatformAdminOverviewPage = lazy(() => import("./pages/PlatformAdminOverviewPage"));
const PlatformAdminSubscriptionsPage = lazy(() => import("./pages/PlatformAdminSubscriptionsPage"));
const ErpNextIntegrationPage = lazy(() => import("./pages/ErpNextIntegrationPage"));
const IntegrationsOverviewPage = lazy(() => import("./pages/IntegrationsOverviewPage"));
const EzonePayIntegrationPage = lazy(() => import("./pages/EzonePayIntegrationPage"));
const DarbAssabilIntegrationPage = lazy(() => import("./pages/DarbAssabilIntegrationPage"));
const IntegrationsWorkspaceLayout = lazy(() => import("./Components/integrations/IntegrationsWorkspaceLayout"));
const ErpNextOAuthCallbackPage = lazy(() => import("./pages/ErpNextOAuthCallbackPage"));
const SignInPage = lazy(() => import("./pages/SignInPage"));
const SignUpPage = lazy(() => import("./pages/SignUpPage"));
const ProductsPage = lazy(() => import("./pages/ProductsPage"));
const OrdersPage = lazy(() => import("./pages/OrdersPage"));
const StorefrontPage = lazy(() => import("./pages/StorefrontPage"));
const StorefrontSetupPage = lazy(() => import("./pages/StorefrontSetupPage"));
const StorefrontPreviewPage = lazy(() => import("./pages/StorefrontPreviewPage"));
const StorefrontCustomizePage = lazy(() => import("./pages/StorefrontCustomizePage"));
const PublicStorefrontPage = lazy(() => import("./pages/PublicStorefrontPage"));
const CustomersPage = lazy(() => import("./pages/CustomersPage"));
const LandingPage = lazy(() => import("./pages/LandingPage"));
const SupportPage = lazy(() => import("./pages/SupportPage"));

const publishableKey =
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!publishableKey) {
    throw new Error(
        "Missing VITE_CLERK_PUBLISHABLE_KEY",
    );
}

/*
 * Shared full-screen loading state.
 */
function LoadingPage({
    message = "Loading...",
}: {
    message?: string;
}) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
            <p className="text-sm text-slate-400">
                {message}
            </p>
        </div>
    );
}

/*
 * Shared merchant loading/error handling.
 */
function MerchantLoadingOrError({
    loading,
    error,
}: {
    loading: boolean;
    error: string | null;
}) {
    if (loading) {
        return (
            <LoadingPage message="Loading your store..." />
        );
    }

    if (error) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
                <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
                    <h1 className="font-semibold text-white">
                        Store unavailable
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-rose-300">
                        {error}
                    </p>
                </div>
            </div>
        );
    }

    return null;
}

/*
 * Public-only routes such as sign-in and sign-up.
 *
 * An already authenticated user goes to /start.
 * /start then decides between onboarding and dashboard.
 */
function SignedOutRoute({
    children,
}: {
    children: ReactNode;
}) {
    const {
        isLoaded,
        isSignedIn,
    } = useAuth();

    if (!isLoaded) {
        return <LoadingPage />;
    }

    if (isSignedIn) {
        return (
            <Navigate
                to="/start"
                replace
            />
        );
    }

    return children;
}

/*
 * Parent route for the authenticated application.
 *
 * CurrentUserProvider:
 * - PUT /api/v1/users/me
 * - finds or creates the backend user
 *
 * MerchantProvider:
 * - GET /api/v1/merchants
 * - determines whether onboarding is required
 */
function AuthenticatedApp() {
    const {
        isLoaded,
        isSignedIn,
    } = useAuth();

    if (!isLoaded) {
        return <LoadingPage />;
    }

    if (!isSignedIn) {
        return (
            <Navigate
                to="/sign-in"
                replace
            />
        );
    }

    return (
        <CurrentUserProvider>
            <MerchantProvider>
                <Outlet />
            </MerchantProvider>
        </CurrentUserProvider>
    );
}

function MerchantEntryRedirect() {
    const {
        activeMerchant,
        loading,
        error,
    } = useMerchant();

    const statusPage =
        MerchantLoadingOrError({
            loading,
            error,
        });

    if (statusPage) {
        return statusPage;
    }

    return (
        <Navigate
            to={
                activeMerchant
                    ? "/dashboard"
                    : "/onboarding/store"
            }
            replace
        />
    );
}

function MerchantRequiredRoute() {
    const {
        activeMerchant,
        loading,
        error,
    } = useMerchant();

    const statusPage =
        MerchantLoadingOrError({
            loading,
            error,
        });

    if (statusPage) {
        return statusPage;
    }

    if (!activeMerchant) {
        return (
            <Navigate
                to="/onboarding/store"
                replace
            />
        );
    }

    return <Outlet />;
}

function OnboardingOnlyRoute() {
    const {
        activeMerchant,
        loading,
        error,
    } = useMerchant();

    const statusPage =
        MerchantLoadingOrError({
            loading,
            error,
        });

    if (statusPage) {
        return statusPage;
    }

    if (activeMerchant) {
        return (
            <Navigate
                to="/dashboard"
                replace
            />
        );
    }

    return <Outlet />;
}

/*
 * Platform administration is not a merchant capability. Keep the route out
 * of the client render tree for every non-admin user; API authorization still
 * independently enforces this on the server.
 */
function PlatformAdminRequiredRoute() {
    const {
        currentUser,
        loading,
    } = useCurrentUser();

    if (loading) {
        return <LoadingPage message="Checking access..." />;
    }

    if (currentUser?.role !== "PlatformAdmin") {
        return <Navigate to="/start" replace />;
    }

    return <Outlet />;
}

/*
 * Root route and wildcard redirect.
 */
function HomeRedirect() {
    const {
        isLoaded,
        isSignedIn,
    } = useAuth();

    if (!isLoaded) {
        return <LoadingPage />;
    }

    return (
        <Navigate
            to={
                isSignedIn
                    ? "/start"
                    : "/sign-in"
            }
            replace
        />
    );
}

const PLATFORM_HOSTNAMES = new Set([
    "smartmasar.net",
    "www.smartmasar.net",
    "app.smartmasar.net",
    "localhost",
    "127.0.0.1",
    "::1",
]);

function isCustomStorefrontHostname(hostname: string): boolean {
    return !PLATFORM_HOSTNAMES.has(hostname)
        && !hostname.endsWith(".pages.dev");
}

/*
 * Keep the marketing site and authenticated platform on distinct hostnames.
 * A customer-owned hostname is deliberately isolated from Clerk and platform
 * routes: it can only render the public storefront resolved by the backend.
 */
function RootRoute() {
    const hostname = window.location.hostname.toLowerCase();

    if (isCustomStorefrontHostname(hostname)) {
        return <PublicStorefrontPage customHostname={hostname} />;
    }

    if (hostname === "app.smartmasar.net") {
        return <HomeRedirect />;
    }

    return <LandingPage />;
}

function RootLayout() {
    const navigate = useNavigate();
    const { locale } = useI18n();
    const hostname = window.location.hostname.toLowerCase();

    if (isCustomStorefrontHostname(hostname)) {
        return (
            <Routes>
                <Route
                    path="*"
                    element={<PublicStorefrontPage customHostname={hostname} />}
                />
            </Routes>
        );
    }

    return (
        <ClerkProvider
            publishableKey={publishableKey}
            localization={
                locale === "ar"
                    ? arabicClerkLocalization
                    : undefined
            }
            routerPush={(path) =>
                navigate(path)
            }
            routerReplace={(path) =>
                navigate(path, {
                    replace: true,
                })
            }
            signInUrl="/sign-in"
            signUpUrl="/sign-up"
            signInForceRedirectUrl="/start"
            signUpForceRedirectUrl="/start"
            signInFallbackRedirectUrl="/start"
            signUpFallbackRedirectUrl="/start"

            afterSignOutUrl="/sign-in"
        >
            <Routes>
                <Route
                    path="/"
                    element={<RootRoute />}
                />

                {/* Public authentication routes */}
                <Route
                    path="/sign-in/*"
                    element={
                        <SignedOutRoute>
                            <SignInPage />
                        </SignedOutRoute>
                    }
                />

                <Route
                    path="/sign-up/*"
                    element={
                        <SignedOutRoute>
                            <SignUpPage />
                        </SignedOutRoute>
                    }
                />

                {/* All routes below require authentication */}
                <Route
                    element={<AuthenticatedApp />}
                >
                    <Route
                        path="/start"
                        element={
                            <MerchantEntryRedirect />
                        }
                    />

                    <Route
                        path="/profile"
                        element={<ProfileSettingsPage />}
                    />

                    <Route element={<PlatformAdminRequiredRoute />}>
                        <Route
                            path="/platform-admin/overview"
                            element={<PlatformAdminOverviewPage />}
                        />
                        <Route
                            path="/platform-admin/subscriptions"
                            element={<PlatformAdminSubscriptionsPage />}
                        />
                    </Route>

                    {/* Only users without a merchant */}
                    <Route
                        element={
                            <OnboardingOnlyRoute />
                        }
                    >
                        <Route
                            path="/onboarding/store"
                            element={
                                <MerchantOnboardingPage />
                            }
                        />
                    </Route>

                    {/* Only users with a merchant */}
                    <Route
                        element={
                            <MerchantRequiredRoute />
                        }
                    >
                        <Route
                            path="/dashboard"
                            element={
                                <DashboardPage />
                            }
                        />

                        <Route
                            path="/merchant/settings"
                            element={<MerchantSettingsPage />}
                        />

                        <Route
                            path="/merchant/billing"
                            element={<MerchantBillingPage />}
                        />

                        <Route
                            path="/support"
                            element={<SupportPage />}
                        />

                        <Route
                            path="/merchant/integrations"
                            element={<IntegrationsWorkspaceLayout />}
                        >
                            <Route
                                index
                                element={<IntegrationsOverviewPage />}
                            />
                            <Route
                                path="ezone-pay"
                                element={<EzonePayIntegrationPage />}
                            />
                            <Route
                                path="darb-assabil"
                                element={<DarbAssabilIntegrationPage />}
                            />
                            <Route
                                path="erpnext"
                                element={<ErpNextIntegrationPage />}
                            />
                        </Route>

                        <Route
                            path="/settings/integrations/erpnext/callback"
                            element={<ErpNextOAuthCallbackPage />}
                        />

                        <Route
                            path="/products"
                            element={<ProductsPage />}
                        />

                        <Route
                            path="/orders"
                            element={<OrdersPage />}
                        />
                        
                        <Route
                            path="/customers"
                            element={<CustomersPage />}
                        />

                        <Route
                            path="/store"
                            element={<StorefrontPage />}
                        />

                        <Route
                            path="/store/setup"
                            element={<StorefrontSetupPage />}
                        />

                        <Route
                            path="/store/customize"
                            element={<StorefrontCustomizePage />}
                        />

                        <Route
                            path="/store/preview"
                            element={<StorefrontPreviewPage />}
                        />

                    </Route>
                </Route>

                <Route
                    path="/store/:merchantSlug/*"
                    element={<PublicStorefrontPage />}
                />

                {/* Unknown route */}
                <Route
                    path="*"
                    element={<HomeRedirect />}
                />
            </Routes>
        </ClerkProvider>
    );
}

createRoot(
    document.getElementById("root")!,
).render(
    <StrictMode>
        <AppErrorBoundary>
            <I18nProvider>
                <BrowserRouter>
                    <Suspense fallback={<LoadingPage />}>
                        <RootLayout />
                    </Suspense>
                    <GlobalFeedback />
                </BrowserRouter>
            </I18nProvider>
        </AppErrorBoundary>
    </StrictMode>,
);

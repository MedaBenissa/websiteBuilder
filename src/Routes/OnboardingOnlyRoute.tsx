import {
    Navigate,
    Outlet,
} from "react-router";

import {
    useMerchant,
} from "../Context/MerchantContext";

export default function OnboardingOnlyRoute() {
    const {
        activeMerchant,
        loading,
    } = useMerchant();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#070a13] text-sm text-slate-400">
                Preparing your workspace...
            </div>
        );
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
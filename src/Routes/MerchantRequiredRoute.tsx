import {
    Navigate,
    Outlet,
} from "react-router";

import {
    useMerchant,
} from "../Context/MerchantContext";

export default function MerchantRequiredRoute() {
    const {
        activeMerchant,
        loading,
        error,
    } = useMerchant();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#070a13] text-sm text-slate-400">
                Loading your store...
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#070a13] px-6">
                <div className="max-w-md rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-300">
                    {error}
                </div>
            </div>
        );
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
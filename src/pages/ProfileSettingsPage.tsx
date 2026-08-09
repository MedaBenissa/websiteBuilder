import { useState } from "react";

import {
    LockKeyhole,
    UserRound,
} from "lucide-react";

import AppLayout from "../Components/layout/AppLayout/AppLayout";
import ProfileSettings from "../Components/Settings/Profile/settings";
import SecuritySettings from "../Components/Settings/security";

type SettingsTab =
    | "profile"
    | "security";

export default function SettingsPage() {
    const [activeTab, setActiveTab] =
        useState<SettingsTab>("profile");

    return (
        <AppLayout
            title="Settings"
            subtitle="Manage your profile and account"
            contentMode="workspace"
        >
            <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[230px_1fr]">
                    <aside className="h-fit rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
                        <button
                            type="button"
                            onClick={() =>
                                setActiveTab("profile")
                            }
                            className={[
                                "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition",
                                activeTab === "profile"
                                    ? "bg-violet-600 text-white"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-white",
                            ].join(" ")}
                        >
                            <UserRound size={18} />
                            Profile
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                setActiveTab("security")
                            }
                            className={[
                                "mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition",
                                activeTab === "security"
                                    ? "bg-violet-600 text-white"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-white",
                            ].join(" ")}
                        >
                            <LockKeyhole size={18} />
                            Security
                        </button>
                    </aside>

                    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8">
                        {activeTab === "profile" ? (
                            <ProfileSettings />
                        ) : (
                            <SecuritySettings />
                        )}
                    </section>
                </div>
            </main>
        </AppLayout>
    );
}
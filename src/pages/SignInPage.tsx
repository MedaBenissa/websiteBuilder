import { SignIn } from "@clerk/react";

import LanguageSwitcher
    from "../Components/LanguageSwitcher";
import { useI18n } from "../i18n/I18nProvider";

export default function SignInPage() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";

    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-[#F4F6F7] px-5 pb-10 pt-24 sm:py-10">
            <LanguageSwitcher className="absolute end-5 top-5 z-20 !border-[#0B1F33] !bg-white !text-[#0B1F33] !shadow-none hover:!border-[#D98A16] hover:!bg-[#FFF8EA] hover:!text-[#0B1F33] sm:end-8 sm:top-8" />

            <div className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-[#D98A16]" />
            <div className="pointer-events-none absolute bottom-0 start-0 h-[44%] w-[38%] border-e border-t border-[#0B1F33]/10" />

            {/* Unified authentication card */}
            <section className="relative z-10 w-full max-w-[440px] overflow-hidden rounded-[24px] border border-[#0B1F33]/15 bg-white p-8 shadow-[12px_12px_0_#D98A16] sm:p-10">
                {/* Custom header */}
                <header className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B1F33] shadow-lg shadow-black/10">
                        <span className="text-xl font-bold text-[#D98A16]">
                            S
                        </span>
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight text-[#0B1F33]">
                        {isArabic ? "مرحباً بعودتك" : "Welcome back"}
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        {isArabic
                            ? "سجّل الدخول للمتابعة إلى سمارت مسار"
                            : "Sign in to continue to Smart Masar"}
                    </p>
                </header>

                <SignIn
                    path="/sign-in"
                    signUpUrl="/sign-up"
                    appearance={{
                        options: {
                            elevation: "flush",
                        },

                        variables: {
                            colorPrimary: "#D98A16",
                            colorPrimaryForeground: "#0B1F33",

                            colorForeground: "#0B1F33",
                            colorMutedForeground: "#5C6773",

                            colorBackground: "transparent",

                            colorInput: "#ffffff",
                            colorInputForeground: "#0B1F33",

                            colorBorder: "#DDE2E6",
                            colorRing: "#D98A16",
                            colorDanger: "#fb7185",

                            borderRadius: "12px",
                            spacing: "1rem",
                        },

                        elements: {
                            rootBox: {
                                width: "100%",
                            },

                            cardBox: {
                                width: "100%",
                                background: "transparent",
                                boxShadow: "none",
                            },

                            card: {
                                width: "100%",
                                padding: "0",
                                border: "none",
                                background: "transparent",
                                boxShadow: "none",
                            },

                            /*
                             * Hides Clerk's duplicate:
                             * "Sign in to Website-builder" header
                             */
                            header: {
                                display: "none",
                            },

                            main: {
                                width: "100%",
                            },

                            form: {
                                width: "100%",
                            },

                            formFieldLabel: {
                                marginBottom: "8px",
                                color: "#0B1F33",
                                fontSize: "13px",
                                fontWeight: "600",
                            },

                            formFieldInput: {
                                height: "48px",
                                padding: "0 14px",
                                color: "#0B1F33",
                                backgroundColor: "#ffffff",
                                border: "1px solid #DDE2E6",
                                borderRadius: "12px",
                                boxShadow: "none",
                            },

                            formFieldInputShowPasswordButton: {
                                color: "#5C6773",
                            },

                            formButtonPrimary: {
                                height: "48px",
                                marginTop: "6px",
                                color: "#0B1F33",
                                fontSize: "14px",
                                fontWeight: "700",
                                border: "none",
                                borderRadius: "12px",
                                background: "#D98A16",
                                boxShadow: "none",
                            },

                            formButtonReset: {
                                color: "#A7640A",
                            },

                            formFieldAction: {
                                color: "#A7640A",
                                fontWeight: "600",
                            },

                            identityPreviewText: {
                                color: "#0B1F33",
                            },

                            identityPreviewEditButton: {
                                color: "#A7640A",
                            },

                            alertText: {
                                color: "#fecdd3",
                            },

                            footer: {
                                width: "100%",
                                marginTop: "28px",
                                padding: "24px 0 0",
                                background: "transparent",
                                borderTop: "1px solid #DDE2E6",
                            },

                            footerAction: {
                                width: "100%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "5px",
                                textAlign: "center",
                            },

                            footerActionText: {
                                color: "#5C6773",
                                fontSize: "13px",
                            },

                            footerActionLink: {
                                color: "#A7640A",
                                fontSize: "13px",
                                fontWeight: "600",
                            },

                            footerPages: {
                                marginTop: "18px",
                                color: "#5C6773",
                            },

                            footerPagesLink: {
                                color: "#5C6773",
                                fontSize: "12px",
                            },

                            dividerLine: {
                                backgroundColor: "#DDE2E6",
                            },

                            dividerText: {
                                color: "#5C6773",
                            },

                            socialButtonsBlockButton: {
                                height: "48px",
                                color: "#0B1F33",
                                backgroundColor: "#ffffff",
                                border: "1px solid #DDE2E6",
                                borderRadius: "12px",
                            },

                            socialButtonsBlockButtonText: {
                                color: "#0B1F33",
                                fontWeight: "600",
                            },
                        },
                    }}
                />
            </section>
        </main>
    );
}

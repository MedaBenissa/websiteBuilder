import { SignUp } from "@clerk/react";

import smartMasarLogo from "../assets/brand/smartmasar-logo-navy.png";
import LanguageSwitcher from "../Components/LanguageSwitcher";

export default function SignUpPage() {
    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-[#F4F6F7] px-5 pb-10 pt-24 sm:py-10">
            <LanguageSwitcher className="absolute end-5 top-5 z-20 !border-[#0B1F33] !bg-white !text-[#0B1F33] !shadow-none hover:!border-[#D98A16] hover:!bg-[#FFF8EA] hover:!text-[#0B1F33] sm:end-8 sm:top-8" />

            <div className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-[#D98A16]" />
            <div className="pointer-events-none absolute bottom-0 end-0 h-[44%] w-[38%] border-s border-t border-[#0B1F33]/10" />

            {/* One unified card */}
            <section className="relative z-10 w-full max-w-[440px] rounded-[24px] border border-[#0B1F33]/15 bg-white p-8 shadow-[12px_12px_0_#D98A16] sm:p-10">
                <img src={smartMasarLogo} alt="SmartMasar" className="mx-auto mb-7 w-28" />
                <SignUp
                    path="/sign-up"
                    signInUrl="/sign-in"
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

                            header: {
                                width: "100%",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                textAlign: "center",
                                marginBottom: "30px",
                            },

                            headerTitle: {
                                width: "100%",
                                color: "#0B1F33",
                                fontSize: "24px",
                                fontWeight: "700",
                                lineHeight: "1.25",
                                textAlign: "center",
                            },

                            headerSubtitle: {
                                width: "100%",
                                marginTop: "8px",
                                color: "#5C6773",
                                fontSize: "14px",
                                lineHeight: "1.5",
                                textAlign: "center",
                            },

                            main: {
                                width: "100%",
                            },

                            form: {
                                width: "100%",
                            },

                            formFieldLabel: {
                                color: "#0B1F33",
                                fontSize: "13px",
                                fontWeight: "600",
                                marginBottom: "8px",
                            },

                            formFieldInput: {
                                height: "46px",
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
                                height: "46px",
                                marginTop: "8px",
                                color: "#0B1F33",
                                fontSize: "14px",
                                fontWeight: "700",
                                borderRadius: "12px",
                                background: "#D98A16",
                                boxShadow: "none",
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
                                justifyContent: "center",
                                alignItems: "center",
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
                        },
                    }}
                />
            </section>
        </main>
    );
}

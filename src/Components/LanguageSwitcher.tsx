import {
    Languages,
} from "lucide-react";

import {
    useI18n,
} from "../i18n/I18nProvider";

interface LanguageSwitcherProps {
    className?: string;
}

export default function LanguageSwitcher({
    className = "",
}: LanguageSwitcherProps) {
    const {
        locale,
        toggleLocale,
    } = useI18n();

    const label = locale === "ar"
        ? "التبديل إلى الإنجليزية"
        : "Switch to Arabic";

    return (
        <button
            type="button"
            onClick={toggleLocale}
            aria-label={label}
            title={label}
            data-no-translate
            className={[
                "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs font-semibold text-slate-200 shadow-lg shadow-black/10 transition hover:border-violet-500 hover:bg-slate-800 hover:text-white",
                className,
            ].join(" ")}
        >
            <Languages size={17} />
            <span>
                {locale === "ar" ? "EN" : "العربية"}
            </span>
        </button>
    );
}

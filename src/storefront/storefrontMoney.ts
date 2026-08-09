function storefrontLocale(): string {
    return currentStorefrontLanguage() === "ar"
        ? "ar-LY-u-nu-latn"
        : "en-US";
}

function currentStorefrontLanguage(): "ar" | "en" {
    return window.localStorage.getItem(
        "platform-language",
    ) === "en"
        ? "en"
        : "ar";
}

export function formatStorefrontMoney(
    amount: number,
    currency: string,
): string {
    const normalizedCurrency =
        currency.trim().toUpperCase() || "LYD";

    if (
        currentStorefrontLanguage() === "ar" &&
        normalizedCurrency === "LYD"
    ) {
        const formattedAmount = new Intl.NumberFormat("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);

        return `${formattedAmount}\u00a0د.ل`;
    }

    try {
        return new Intl.NumberFormat(
            storefrontLocale(),
            {
                style: "currency",
                currency: normalizedCurrency,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            },
        ).format(amount);
    } catch {
        return `${normalizedCurrency} ${amount.toFixed(2)}`;
    }
}

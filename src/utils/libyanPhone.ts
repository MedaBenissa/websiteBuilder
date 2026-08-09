export const LIBYAN_DIALING_CODE = "+218";

/** Keeps the UI on the national portion while the API always receives +218. */
export function normalizeLibyanLocalPhone(value: string | null | undefined): string {
    const digits = (value ?? "").replace(/\D/g, "");
    const withoutCountryCode = digits.startsWith("218")
        ? digits.slice(3)
        : digits;
    return withoutCountryCode.replace(/^0+/, "").slice(0, 9);
}

export function toLibyanInternationalPhone(value: string): string {
    const local = normalizeLibyanLocalPhone(value);
    return local ? `${LIBYAN_DIALING_CODE}${local}` : "";
}

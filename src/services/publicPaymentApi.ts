import { publicRequest } from "./apiClient";

export interface PublicPaymentMethodOption {
    id: number;
    name: string;
    logoUrl: string | null;
    online: boolean;
    method: string | null;
}

export interface PublicPaymentOptions {
    cashEnabled: boolean;
    bankTransferEnabled: boolean;
    bankName: string | null;
    accountHolderName: string | null;
    accountNumber: string | null;
    iban: string | null;
    transferInstructions: string | null;
    ezonePayEnabled: boolean;
    ezonePayMethods: PublicPaymentMethodOption[];
    currency: string;
}

export function getPublicPaymentOptions(
    merchantSlug: string,
): Promise<PublicPaymentOptions> {
    return publicRequest<PublicPaymentOptions>(
        `/api/public/storefronts/${encodeURIComponent(
            merchantSlug,
        )}/payment-options`,
    );
}

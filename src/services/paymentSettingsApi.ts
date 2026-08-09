import {
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export interface MerchantPaymentSettings {
    cashEnabled: boolean;
    bankTransferEnabled: boolean;
    bankName: string | null;
    accountHolderName: string | null;
    accountNumber: string | null;
    iban: string | null;
    transferInstructions: string | null;
    updatedAt: string | null;
}

export interface UpdateMerchantPaymentSettingsPayload {
    cashEnabled: boolean;
    bankTransferEnabled: boolean;
    bankName?: string | null;
    accountHolderName?: string | null;
    accountNumber?: string | null;
    iban?: string | null;
    transferInstructions?: string | null;
}

export function getMerchantPaymentSettings(
    getToken: GetTokenFunction,
    merchantId: number,
): Promise<MerchantPaymentSettings> {
    return authenticatedRequest<MerchantPaymentSettings>(
        getToken,
        `/api/v1/merchants/${merchantId}/payment-settings`,
    );
}

export function updateMerchantPaymentSettings(
    getToken: GetTokenFunction,
    merchantId: number,
    payload: UpdateMerchantPaymentSettingsPayload,
): Promise<MerchantPaymentSettings> {
    return authenticatedRequest<MerchantPaymentSettings>(
        getToken,
        `/api/v1/merchants/${merchantId}/payment-settings`,
        {
            method: "PUT",
            body: JSON.stringify(payload),
        },
    );
}

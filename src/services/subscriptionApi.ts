import { authenticatedBlobRequest, authenticatedRequest, type GetTokenFunction } from "./apiClient";

export type SubscriptionPlanCode = "ThreeMonths" | "Yearly";
export type SubscriptionPaymentMethod = "BankTransfer" | "EzonePay";
export type SubscriptionPaymentStatus = "AwaitingPayment" | "AwaitingReview" | "Paid" | "Rejected" | "Cancelled" | "Expired" | "Failed";

export interface PendingSubscriptionCheckout { id: number; paymentMethod: SubscriptionPaymentMethod; planCode: SubscriptionPlanCode; planName: string; amount: number; currency: string; expiresAt: string; redirectUrl: string | null; cancellable: boolean; }
export interface BillingSummary { status: "Trialing" | "Active" | "Expired"; trialStartedAt: string; trialEndsAt: string; currentPeriodEndsAt: string | null; storefrontAccessAllowed: boolean; pendingCheckout: PendingSubscriptionCheckout | null; }
export interface SubscriptionPlan { code: SubscriptionPlanCode; name: string; durationMonths: number; price: number; currency: string; active: boolean; }
export interface SubscriptionPayment { id: number; planCode: SubscriptionPlanCode; planName: string; durationMonths: number; amount: number; currency: string; paymentMethod: SubscriptionPaymentMethod; status: SubscriptionPaymentStatus; reference: string; paymentLinkUrl: string | null; proofUploaded: boolean; expiresAt: string; paidAt: string | null; createdAt: string; }
export interface BankDetails { bankName: string; accountHolder: string; accountNumber: string; iban: string; instructions: string; }
// An Ezone checkout is an intent until the provider confirms the transaction,
// so no subscription payment exists at the time the redirect link is returned.
export interface PaymentStart { checkout: PendingSubscriptionCheckout | null; bankDetails: BankDetails | null; redirectUrl: string | null; }
export interface AdminSubscriptionPayment { payment: SubscriptionPayment; merchantName: string; merchantId: number; }
export interface AdminSubscriptionPaymentPage { items: AdminSubscriptionPayment[]; page: number; size: number; totalItems: number; totalPages: number; }

const path = (merchantId: number) => `/api/v1/merchants/${merchantId}/subscription`;
export const getBillingSummary = (getToken: GetTokenFunction, merchantId: number) => authenticatedRequest<BillingSummary>(getToken, path(merchantId));
export const getSubscriptionPlans = (getToken: GetTokenFunction, merchantId: number) => authenticatedRequest<SubscriptionPlan[]>(getToken, `${path(merchantId)}/plans`);
export const getSubscriptionPaymentHistory = (getToken: GetTokenFunction, merchantId: number) => authenticatedRequest<SubscriptionPayment[]>(getToken, `${path(merchantId)}/payments`);
export const getSubscriptionBankDetails = (getToken: GetTokenFunction, merchantId: number) => authenticatedRequest<BankDetails>(getToken, `${path(merchantId)}/bank-details`);
export const startSubscriptionPayment = (getToken: GetTokenFunction, merchantId: number, planCode: SubscriptionPlanCode, paymentMethod: SubscriptionPaymentMethod) => authenticatedRequest<PaymentStart>(getToken, `${path(merchantId)}/payments`, { method: "POST", body: JSON.stringify({ planCode, paymentMethod }) });
export const uploadSubscriptionProof = (getToken: GetTokenFunction, merchantId: number, paymentId: number, file: File) => { const body = new FormData(); body.append("file", file); return authenticatedRequest<SubscriptionPayment>(getToken, `${path(merchantId)}/payments/${paymentId}/proof`, { method: "POST", body }); };
export const submitSubscriptionBankTransferProof = (getToken: GetTokenFunction, merchantId: number, planCode: SubscriptionPlanCode, file: File) => { const body = new FormData(); body.append("planCode", planCode); body.append("file", file); return authenticatedRequest<SubscriptionPayment>(getToken, `${path(merchantId)}/bank-transfer-proofs`, { method: "POST", body }); };
export const cancelSubscriptionPayment = (getToken: GetTokenFunction, merchantId: number, paymentId: number) => authenticatedRequest<SubscriptionPayment>(getToken, `${path(merchantId)}/payments/${paymentId}/cancel`, { method: "POST" });
export const cancelSubscriptionEzoneCheckout = (getToken: GetTokenFunction, merchantId: number, checkoutId: number) => authenticatedRequest<BillingSummary>(getToken, `${path(merchantId)}/ezone-checkouts/${checkoutId}/cancel`, { method: "POST" });
export const reconcileSubscriptionPayment = (getToken: GetTokenFunction, merchantId: number, paymentId: number) => authenticatedRequest<BillingSummary>(getToken, `${path(merchantId)}/payments/${paymentId}/reconcile`, { method: "POST" });
export const getAdminSubscriptionPlans = (getToken: GetTokenFunction) => authenticatedRequest<SubscriptionPlan[]>(getToken, "/api/v1/platform-admin/subscriptions/plans");
export const getSubscriptionPaymentsForReview = (getToken: GetTokenFunction) => authenticatedRequest<SubscriptionPayment[]>(getToken, "/api/v1/platform-admin/subscriptions/payments/review");
export const getAdminSubscriptionPaymentHistory = (getToken: GetTokenFunction, page = 0, size = 20) => authenticatedRequest<AdminSubscriptionPaymentPage>(getToken, `/api/v1/platform-admin/subscriptions/payments?page=${page}&size=${size}`);
export const updateSubscriptionPlan = (getToken: GetTokenFunction, code: SubscriptionPlanCode, price?: number, active?: boolean) => authenticatedRequest<SubscriptionPlan>(getToken, `/api/v1/platform-admin/subscriptions/plans/${code}`, { method: "PATCH", body: JSON.stringify({ price, active }) });
export const reviewSubscriptionPayment = (getToken: GetTokenFunction, paymentId: number, action: "approve" | "reject") => authenticatedRequest<void>(getToken, `/api/v1/platform-admin/subscriptions/payments/${paymentId}/${action}`, { method: "POST" });
export const getSubscriptionPaymentProof = (getToken: GetTokenFunction, paymentId: number) => authenticatedBlobRequest(getToken, `/api/v1/platform-admin/subscriptions/payments/${paymentId}/proof`);
export const getPlatformBankDetails = (getToken: GetTokenFunction) => authenticatedRequest<BankDetails>(getToken, "/api/v1/platform-admin/subscriptions/bank-details");
export const updatePlatformBankDetails = (getToken: GetTokenFunction, details: BankDetails) => authenticatedRequest<BankDetails>(getToken, "/api/v1/platform-admin/subscriptions/bank-details", { method: "PUT", body: JSON.stringify(details) });

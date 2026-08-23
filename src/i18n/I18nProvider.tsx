import {
    createContext,
    useCallback,
    useContext,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import { arabicTranslations } from "./ar";

// Billing was added after the first localization pass. Keeping these strings
// explicit also prevents supplier-provided plan labels from leaking into RTL UI.
const subscriptionArabic: Record<string, string> = {
    "Subscription status": "\u062d\u0627\u0644\u0629 \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643",
    "Current plan": "\u0627\u0644\u062e\u0637\u0629 \u0627\u0644\u062d\u0627\u0644\u064a\u0629",
    "Free trial": "\u0627\u0644\u062a\u062c\u0631\u0628\u0629 \u0627\u0644\u0645\u062c\u0627\u0646\u064a\u0629",
    "Paid access": "\u0627\u0634\u062a\u0631\u0627\u0643 \u0645\u062f\u0641\u0648\u0639",
    "No active plan": "\u0644\u0627 \u062a\u0648\u062c\u062f \u062e\u0637\u0629 \u0646\u0634\u0637\u0629",
    "Your 2-month free trial is active": "\u0641\u062a\u0631\u0629 \u0627\u0644\u062a\u062c\u0631\u0628\u0629 \u0627\u0644\u0645\u062c\u0627\u0646\u064a\u0629 \u0644\u0645\u062f\u0629 \u0634\u0647\u0631\u064a\u0646 \u0646\u0634\u0637\u0629",
    "Your 2-month free trial is active.": "\u0641\u062a\u0631\u0629 \u0627\u0644\u062a\u062c\u0631\u064a\u0628 \u0627\u0644\u0645\u062c\u0627\u0646\u064a\u0629 \u0644\u0645\u062f\u0629 \u0634\u0647\u0631\u064a\u0646 \u0646\u0634\u0637\u0629.",
    "View billing": "\u0639\u0631\u0636 \u0627\u0644\u0641\u0648\u062a\u0631\u0629",
    "Product description cannot exceed 3000 characters.": "\u0644\u0627 \u064a\u0645\u0643\u0646 \u0623\u0646 \u064a\u062a\u062c\u0627\u0648\u0632 \u0648\u0635\u0641 \u0627\u0644\u0645\u0646\u062a\u062c 3000 \u062d\u0631\u0641.",
    "Bank details are shown only on the published checkout. Customers copy them to complete the transfer before delivery.": "\u062a\u0638\u0647\u0631 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0628\u0646\u0643 \u0641\u0642\u0637 \u0641\u064a \u0635\u0641\u062d\u0629 \u0627\u0644\u062f\u0641\u0639 \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0629. \u064a\u0646\u0633\u062e\u0647\u0627 \u0627\u0644\u0639\u0645\u0644\u0627\u0621 \u0644\u0625\u062a\u0645\u0627\u0645 \u0627\u0644\u062a\u062d\u0648\u064a\u0644 \u0642\u0628\u0644 \u0627\u0644\u062a\u0633\u0644\u064a\u0645.",
    "Remove saved image": "\u062d\u0630\u0641 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u062d\u0641\u0648\u0638\u0629",
    "Remove": "\u062d\u0630\u0641",
    "Dismiss notification": "\u0625\u062e\u0641\u0627\u0621 \u0627\u0644\u0625\u0634\u0639\u0627\u0631",
    "Removing...": "\u062c\u0627\u0631\u064d \u0627\u0644\u062d\u0630\u0641...",
    "Could not remove the product image.": "\u062a\u0639\u0630\u0631 \u062d\u0630\u0641 \u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0646\u062a\u062c.",
    "Remove this image from the color options before deleting it": "\u0627\u062d\u0630\u0641 \u0647\u0630\u0647 \u0627\u0644\u0635\u0648\u0631\u0629 \u0645\u0646 \u062e\u064a\u0627\u0631\u0627\u062a \u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0642\u0628\u0644 \u062d\u0630\u0641\u0647\u0627.",
    "Could not delete the product image": "\u062a\u0639\u0630\u0631 \u062d\u0630\u0641 \u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u0646\u062a\u062c.",
    "Add at least one replacement code.": "\u0623\u0636\u0641 \u0631\u0645\u0632 \u0627\u0633\u062a\u0628\u062f\u0627\u0644 \u0648\u0627\u062d\u062f \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.",
    "Replace remaining unused codes": "\u0627\u0633\u062a\u0628\u062f\u0644 \u0627\u0644\u0631\u0645\u0648\u0632 \u063a\u064a\u0631 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645\u0629 \u0627\u0644\u0645\u062a\u0628\u0642\u064a\u0629",
    "This permanently removes only unused codes, then adds the codes above. Reserved and delivered codes stay protected.": "\u064a\u062d\u0630\u0641 \u0647\u0630\u0627 \u0628\u0634\u0643\u0644 \u0646\u0647\u0627\u0626\u064a \u0627\u0644\u0631\u0645\u0648\u0632 \u063a\u064a\u0631 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645\u0629 \u0641\u0642\u0637\u060c \u062b\u0645 \u064a\u0636\u064a\u0641 \u0627\u0644\u0631\u0645\u0648\u0632 \u0627\u0644\u0645\u062f\u062e\u0644\u0629 \u0623\u0639\u0644\u0627\u0647. \u062a\u0628\u0642\u0649 \u0627\u0644\u0631\u0645\u0648\u0632 \u0627\u0644\u0645\u062d\u062c\u0648\u0632\u0629 \u0648\u0627\u0644\u0645\u0633\u0644\u0645\u0629 \u0645\u062d\u0645\u064a\u0629.",
    "Remove a saved image to replace it. The first remaining image becomes the primary image.": "\u0627\u062d\u0630\u0641 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0645\u062d\u0641\u0648\u0638\u0629 \u0644\u0627\u0633\u062a\u0628\u062f\u0627\u0644\u0647\u0627. \u062a\u0635\u0628\u062d \u0623\u0648\u0644 \u0635\u0648\u0631\u0629 \u0645\u062a\u0628\u0642\u064a\u0629 \u0647\u064a \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629.",
    "A payment is created only when you upload the transfer proof.": "\u064a\u064f\u0646\u0634\u0623 \u0627\u0644\u062f\u0641\u0639 \u0641\u0642\u0637 \u0639\u0646\u062f \u0631\u0641\u0639 \u0625\u062b\u0628\u0627\u062a \u0627\u0644\u062d\u0648\u0627\u0644\u0629.",
    "Cancel pending payment": "\u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062f\u0641\u0639 \u0627\u0644\u0645\u0639\u0644\u0642",
    "Cancelling...": "\u062c\u0627\u0631\u064d \u0627\u0644\u0625\u0644\u063a\u0627\u0621...",
    "Could not cancel the pending payment.": "\u062a\u0639\u0630\u0631 \u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u062f\u0641\u0639 \u0627\u0644\u0645\u0639\u0644\u0642.",
    "A pending bank-transfer payment already exists. Cancel it before creating another payment.": "\u064a\u0648\u062c\u062f \u062f\u0641\u0639 \u0628\u0627\u0644\u062d\u0648\u0627\u0644\u0629 \u0645\u0639\u0644\u0642 \u0628\u0627\u0644\u0641\u0639\u0644. \u0623\u0644\u063a\u0647 \u0642\u0628\u0644 \u0625\u0646\u0634\u0627\u0621 \u062f\u0641\u0639 \u0622\u062e\u0631.",
    "An Ezone checkout is already in progress. Finish it or wait for it to expire before choosing another payment method.": "\u062a\u0648\u062c\u062f \u0639\u0645\u0644\u064a\u0629 \u062f\u0641\u0639 Ezone \u0642\u064a\u062f \u0627\u0644\u062a\u0646\u0641\u064a\u0630. \u0623\u0643\u0645\u0644\u0647\u0627 \u0623\u0648 \u0627\u0646\u062a\u0638\u0631 \u062d\u062a\u0649 \u062a\u0646\u062a\u0647\u064a \u0635\u0644\u0627\u062d\u064a\u062a\u0647\u0627 \u0642\u0628\u0644 \u0627\u062e\u062a\u064a\u0627\u0631 \u0637\u0631\u064a\u0642\u0629 \u062f\u0641\u0639 \u0623\u062e\u0631\u0649.",
    "Resume checkout": "\u0627\u0633\u062a\u0626\u0646\u0627\u0641 \u0627\u0644\u062f\u0641\u0639",
    "Cancel checkout": "\u0625\u0644\u063a\u0627\u0621 \u0639\u0645\u0644\u064a\u0629 \u0627\u0644\u062f\u0641\u0639",
    "Expires": "\u062a\u0646\u062a\u0647\u064a \u0641\u064a",
    "Your storefront access is active": "\u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u0645\u062a\u062c\u0631\u0643 \u0646\u0634\u0637",
    "Renew to restore your storefront": "\u062c\u062f\u0651\u062f \u0644\u0627\u0633\u062a\u0639\u0627\u062f\u0629 \u0645\u062a\u062c\u0631\u0643",
    "Trial ends": "\u062a\u0646\u062a\u0647\u064a \u0627\u0644\u0641\u062a\u0631\u0629 \u0627\u0644\u062a\u062c\u0631\u064a\u0628\u064a\u0629 \u0641\u064a",
    "A paid plan activates immediately and replaces the free trial.": "\u064a\u062a\u0645 \u062a\u0641\u0639\u064a\u0644 \u0627\u0644\u062e\u0637\u0629 \u0627\u0644\u0645\u062f\u0641\u0648\u0639\u0629 \u0641\u0648\u0631\u064b\u0627 \u0648\u062a\u0646\u0647\u064a \u0627\u0644\u0641\u062a\u0631\u0629 \u0627\u0644\u062a\u062c\u0631\u064a\u0628\u064a\u0629 \u0627\u0644\u0645\u062c\u0627\u0646\u064a\u0629.",
    "Your paid access ends": "\u062a\u0646\u062a\u0647\u064a \u0635\u0644\u0627\u062d\u064a\u0629 \u0627\u0634\u062a\u0631\u0627\u0643\u0643 \u0627\u0644\u0645\u062f\u0641\u0648\u0639 \u0641\u064a",
    "Your storefront is unpublished and customers cannot place orders until you renew.": "\u0645\u062a\u062c\u0631\u0643 \u063a\u064a\u0631 \u0645\u0646\u0634\u0648\u0631 \u0648\u0644\u0627 \u064a\u0645\u0643\u0646 \u0644\u0644\u0639\u0645\u0644\u0627\u0621 \u0625\u0646\u0634\u0627\u0621 \u0637\u0644\u0628\u0627\u062a \u062d\u062a\u0649 \u062a\u0642\u0648\u0645 \u0628\u0627\u0644\u062a\u062c\u062f\u064a\u062f.",
    "Your paid plan is active. Automatic renewal is not enabled.": "\u062e\u0637\u062a\u0643 \u0627\u0644\u0645\u062f\u0641\u0648\u0639\u0629 \u0646\u0634\u0637\u0629. \u0627\u0644\u062a\u062c\u062f\u064a\u062f \u0627\u0644\u062a\u0644\u0642\u0627\u0626\u064a \u063a\u064a\u0631 \u0645\u0641\u0639\u0651\u0644.",
    "3 months": "3 \u0623\u0634\u0647\u0631",
    "Yearly": "\u0633\u0646\u0648\u064a\u0629",
    "months": "\u0623\u0634\u0647\u0631",
    "months of access": "\u0623\u0634\u0647\u0631 \u0645\u0646 \u0627\u0644\u0648\u0635\u0648\u0644",
    "Best value": "\u0623\u0641\u0636\u0644 \u0642\u064a\u0645\u0629",
    "One payment, a full year of momentum.": "\u062f\u0641\u0639\u0629 \u0648\u0627\u062d\u062f\u0629 \u062a\u0645\u0646\u062d \u0645\u062a\u062c\u0631\u0643 \u0639\u0627\u0645\u064b\u0627 \u0643\u0627\u0645\u0644\u064b\u0627 \u0645\u0646 \u0627\u0644\u0627\u0633\u062a\u0645\u0631\u0627\u0631\u064a\u0629.",
    "Flexible coverage for your store.": "\u062a\u063a\u0637\u064a\u0629 \u0645\u0631\u0646\u0629 \u0644\u0645\u062a\u062c\u0631\u0643.",
    "Save": "\u0648\u0641\u0651\u0631",
    "compared with four 3-month renewals": "\u0645\u0642\u0627\u0631\u0646\u0629 \u0628\u0623\u0631\u0628\u0639 \u062a\u062c\u062f\u064a\u062f\u0627\u062a \u0644\u0645\u062f\u0629 3 \u0623\u0634\u0647\u0631",
    "One secure renewal payment.": "\u062f\u0641\u0639\u0629 \u062a\u062c\u062f\u064a\u062f \u0648\u0627\u062d\u062f\u0629 \u0648\u0622\u0645\u0646\u0629.",
    "Keep your storefront published": "\u062d\u0627\u0641\u0638 \u0639\u0644\u0649 \u0646\u0634\u0631 \u0648\u0627\u062c\u0647\u0629 \u0645\u062a\u062c\u0631\u0643",
    "Continue accepting new orders": "\u0648\u0627\u0635\u0644 \u0627\u0633\u062a\u0642\u0628\u0627\u0644 \u0627\u0644\u0637\u0644\u0628\u0627\u062a \u0627\u0644\u062c\u062f\u064a\u062f\u0629",
    "Secure subscription payment records": "\u0633\u062c\u0644 \u0622\u0645\u0646 \u0644\u0645\u062f\u0641\u0648\u0639\u0627\u062a \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643",
    "Pay with Ezone": "\u0627\u062f\u0641\u0639 \u0639\u0628\u0631 \u0625\u064a\u0632\u0648\u0646",
    "Plan already active": "\u0627\u0644\u062e\u0637\u0629 \u0646\u0634\u0637\u0629 \u0628\u0627\u0644\u0641\u0639\u0644",
    "Bank transfer payment": "\u062f\u0641\u0639 \u0639\u0628\u0631 \u062a\u062d\u0648\u064a\u0644 \u0645\u0635\u0631\u0641\u064a",
    "Transfer": "\u062d\u0648\u0651\u0644",
    "Use this reference so we can match your payment:": "\u0627\u0633\u062a\u062e\u062f\u0645 \u0647\u0630\u0627 \u0627\u0644\u0645\u0631\u062c\u0639 \u062d\u062a\u0649 \u0646\u062a\u0645\u0643\u0646 \u0645\u0646 \u0645\u0637\u0627\u0628\u0642\u0629 \u062f\u0641\u0639\u062a\u0643:",
    "Bank": "\u0627\u0644\u0628\u0646\u0643", "Account holder": "\u0635\u0627\u062d\u0628 \u0627\u0644\u062d\u0633\u0627\u0628", "Account number": "\u0631\u0642\u0645 \u0627\u0644\u062d\u0633\u0627\u0628", "IBAN": "\u0631\u0642\u0645 \u0627\u0644\u0622\u064a\u0628\u0627\u0646",
    "Proof received. A platform administrator will review it before access is activated.": "\u062a\u0645 \u0627\u0633\u062a\u0644\u0627\u0645 \u0627\u0644\u0625\u062b\u0628\u0627\u062a. \u0633\u064a\u0642\u0648\u0645 \u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0645\u0646\u0635\u0629 \u0628\u0645\u0631\u0627\u062c\u0639\u062a\u0647 \u0642\u0628\u0644 \u062a\u0641\u0639\u064a\u0644 \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643.",
    "Uploading...": "\u062c\u0627\u0631\u064d \u0627\u0644\u0631\u0641\u0639...", "Loading billing...": "\u062c\u0627\u0631\u064d \u062a\u062d\u0645\u064a\u0644 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643...",
    "Could not load subscription billing.": "\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643.", "Could not start the subscription payment.": "\u062a\u0639\u0630\u0631 \u0628\u062f\u0621 \u062f\u0641\u0639 \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643.", "Could not upload the payment proof.": "\u062a\u0639\u0630\u0631 \u0631\u0641\u0639 \u0625\u062b\u0628\u0627\u062a \u0627\u0644\u062f\u0641\u0639.", "Payment confirmation is still pending.": "\u0645\u0627 \u0632\u0627\u0644 \u062a\u0623\u0643\u064a\u062f \u0627\u0644\u062f\u0641\u0639 \u0642\u064a\u062f \u0627\u0644\u0627\u0646\u062a\u0638\u0627\u0631.",
    "Your future subscription payments will appear here.": "\u0633\u062a\u0638\u0647\u0631 \u0647\u0646\u0627 \u0645\u062f\u0641\u0648\u0639\u0627\u062a \u0627\u0634\u062a\u0631\u0627\u0643\u0643 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0648\u0627\u0644\u0642\u0627\u062f\u0645\u0629.",
    "Need help with a renewal? Keep your payment reference, then": "\u062a\u062d\u062a\u0627\u062c \u0645\u0633\u0627\u0639\u062f\u0629 \u0628\u0634\u0623\u0646 \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643\u061f \u0627\u062d\u062a\u0641\u0638 \u0628\u0645\u0631\u062c\u0639 \u0627\u0644\u062f\u0641\u0639 \u062b\u0645", "review your store settings": "\u0631\u0627\u062c\u0639 \u0625\u0639\u062f\u0627\u062f\u0627\u062a \u0645\u062a\u062c\u0631\u0643",
    "Connect and verify Darb Assabil before publishing the storefront": "\u064a\u0631\u062c\u0649 \u0631\u0628\u0637 \u062f\u0631\u0628 \u0627\u0644\u0633\u0628\u064a\u0644 \u0648\u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646\u0647 \u0642\u0628\u0644 \u0646\u0634\u0631 \u0648\u0627\u062c\u0647\u0629 \u0627\u0644\u0645\u062a\u062c\u0631.",
    "Complete and save the Darb Assabil pickup details and delivery service before publishing the storefront": "\u064a\u0631\u062c\u0649 \u0625\u0643\u0645\u0627\u0644 \u0648\u062d\u0641\u0638 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0627\u0633\u062a\u0644\u0627\u0645 \u0648\u062e\u062f\u0645\u0629 \u0627\u0644\u062a\u0648\u0635\u064a\u0644 \u0641\u064a \u062f\u0631\u0628 \u0627\u0644\u0633\u0628\u064a\u0644 \u0642\u0628\u0644 \u0646\u0634\u0631 \u0648\u0627\u062c\u0647\u0629 \u0627\u0644\u0645\u062a\u062c\u0631.",
    "Renew the platform subscription before publishing the storefront": "\u064a\u0631\u062c\u0649 \u062a\u062c\u062f\u064a\u062f \u0627\u0634\u062a\u0631\u0627\u0643 \u0627\u0644\u0645\u0646\u0635\u0629 \u0642\u0628\u0644 \u0646\u0634\u0631 \u0648\u0627\u062c\u0647\u0629 \u0627\u0644\u0645\u062a\u062c\u0631.",
    "Store address": "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u062a\u062c\u0631",
    "Use your Smart Masar address now, or add a domain you already own.": "\u0627\u0633\u062a\u062e\u062f\u0645 \u0639\u0646\u0648\u0627\u0646 Smart Masar \u0627\u0644\u0622\u0646\u060c \u0623\u0648 \u0623\u0636\u0641 \u0646\u0637\u0627\u0642\u064b\u0627 \u062a\u0645\u0644\u0643\u0647.",
    "Default address": "\u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0627\u0641\u062a\u0631\u0627\u0636\u064a",
    "Custom domain": "\u0646\u0637\u0627\u0642 \u062e\u0627\u0635",
    "Add domain": "\u0625\u0636\u0627\u0641\u0629 \u0646\u0637\u0627\u0642",
    "Your domain request is saved securely. DNS verification will be available when production domain hosting is enabled.": "\u062a\u0645 \u062d\u0641\u0638 \u0637\u0644\u0628 \u0627\u0644\u0646\u0637\u0627\u0642 \u0628\u0623\u0645\u0627\u0646. \u0633\u062a\u0638\u0647\u0631 \u062e\u0637\u0648\u0627\u062a \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 DNS \u0639\u0646\u062f \u062a\u0641\u0639\u064a\u0644 \u0627\u0633\u062a\u0636\u0627\u0641\u0629 \u0627\u0644\u0625\u0646\u062a\u0627\u062c.",
    "Connected": "\u0645\u062a\u0635\u0644",
    "Awaiting DNS verification": "\u0628\u0627\u0646\u062a\u0638\u0627\u0631 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 DNS",
    "Needs attention": "\u064a\u062d\u062a\u0627\u062c \u0625\u0644\u0649 \u0625\u062c\u0631\u0627\u0621",
    "Saved for setup": "\u0645\u062d\u0641\u0648\u0638 \u0644\u0644\u0625\u0639\u062f\u0627\u062f",
    "Custom domain saved. DNS verification will be available when production domain hosting is enabled.": "\u062a\u0645 \u062d\u0641\u0638 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u062e\u0627\u0635. \u0633\u064a\u062a\u0648\u0641\u0631 \u062a\u062d\u0642\u0642 DNS \u0639\u0646\u062f \u062a\u0641\u0639\u064a\u0644 \u0627\u0633\u062a\u0636\u0627\u0641\u0629 \u0627\u0644\u0625\u0646\u062a\u0627\u062c.",
    "Custom domain removed.": "\u062a\u0645 \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u062e\u0627\u0635.",
    "Could not save the custom domain.": "\u062a\u0639\u0630\u0631 \u062d\u0641\u0638 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u062e\u0627\u0635.",
    "Could not remove the custom domain.": "\u062a\u0639\u0630\u0631 \u0625\u0632\u0627\u0644\u0629 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u062e\u0627\u0635.",
    "Add a CNAME record for": "\u0623\u0636\u0641 \u0633\u062c\u0644 CNAME \u0644\u0640",
    "pointing to": "\u064a\u0634\u064a\u0631 \u0625\u0644\u0649",
    "Check verification": "\u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0631\u0628\u0637",
    "Custom domain is connected and ready.": "\u062a\u0645 \u0631\u0628\u0637 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u062e\u0627\u0635 \u0648\u0647\u0648 \u062c\u0627\u0647\u0632.",
    "DNS is still being verified. Confirm your CNAME and try again shortly.": "\u0645\u0627 \u0632\u0627\u0644 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 DNS \u0642\u064a\u062f \u0627\u0644\u062a\u0646\u0641\u064a\u0630. \u062a\u0623\u0643\u062f \u0645\u0646 \u0633\u062c\u0644 CNAME \u0648\u062d\u0627\u0648\u0644 \u0645\u062c\u062f\u062f\u064b\u0627 \u0628\u0639\u062f \u0642\u0644\u064a\u0644.",
    "Could not check the custom domain.": "\u062a\u0639\u0630\u0631 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u062e\u0627\u0635.",
    "Custom domain added. Add the required CNAME shown below, then check verification.": "\u062a\u0645\u062a \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u062e\u0627\u0635. \u0623\u0636\u0641 \u0633\u062c\u0644 CNAME \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0623\u062f\u0646\u0627\u0647\u060c \u062b\u0645 \u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0631\u0628\u0637.",
    "Custom domain saved.": "\u062a\u0645 \u062d\u0641\u0638 \u0627\u0644\u0646\u0637\u0627\u0642 \u0627\u0644\u062e\u0627\u0635.",
    "Platform": "\u0627\u0644\u0645\u0646\u0635\u0629",
    "Platform overview": "\u0646\u0638\u0631\u0629 \u0639\u0627\u0645\u0629 \u0639\u0644\u0649 \u0627\u0644\u0645\u0646\u0635\u0629",
    "Platform subscriptions": "\u0627\u0634\u062a\u0631\u0627\u0643\u0627\u062a \u0627\u0644\u0645\u0646\u0635\u0629",
    "Platform operations": "\u0639\u0645\u0644\u064a\u0627\u062a \u0627\u0644\u0645\u0646\u0635\u0629",
    "Merchant overview": "\u0646\u0638\u0631\u0629 \u0639\u0627\u0645\u0629 \u0639\u0644\u0649 \u0627\u0644\u062a\u062c\u0627\u0631",
    "Monitor storefront health and operational workload without exposing customer, order, payment-proof, or access-link data.": "\u0631\u0627\u0642\u0628 \u0635\u062d\u0629 \u0627\u0644\u0645\u062a\u0627\u062c\u0631 \u0648\u0639\u0628\u0621 \u0627\u0644\u0639\u0645\u0644 \u062f\u0648\u0646 \u0625\u0638\u0647\u0627\u0631 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0639\u0645\u0644\u0627\u0621 \u0623\u0648 \u0627\u0644\u0637\u0644\u0628\u0627\u062a \u0623\u0648 \u0625\u062b\u0628\u0627\u062a\u0627\u062a \u0627\u0644\u062f\u0641\u0639 \u0623\u0648 \u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0648\u0635\u0648\u0644.",
    "Subscription controls": "\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643\u0627\u062a",
    "Refreshing...": "\u062c\u0627\u0631\u064d \u0627\u0644\u062a\u062d\u062f\u064a\u062b...",
    "Merchants": "\u0627\u0644\u062a\u062c\u0627\u0631",
    "Paid subscriptions": "\u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643\u0627\u062a \u0627\u0644\u0645\u062f\u0641\u0648\u0639\u0629",
    "Orders, last 30 days": "\u0627\u0644\u0637\u0644\u0628\u0627\u062a \u062e\u0644\u0627\u0644 \u0622\u062e\u0631 30 \u064a\u0648\u0645\u064b\u0627",
    "Payment reviews": "\u0645\u0631\u0627\u062c\u0639\u0627\u062a \u0627\u0644\u062f\u0641\u0639",
    "Customer bank-transfer orders awaiting merchant review": "\u0637\u0644\u0628\u0627\u062a \u0627\u0644\u062a\u062d\u0648\u064a\u0644 \u0627\u0644\u0645\u0635\u0631\u0641\u064a \u0627\u0644\u0645\u0646\u062a\u0638\u0631\u0629 \u0644\u0645\u0631\u0627\u062c\u0639\u0629 \u0627\u0644\u062a\u0627\u062c\u0631",
    "Paid sales, last 30 days": "\u0627\u0644\u0645\u0628\u064a\u0639\u0627\u062a \u0627\u0644\u0645\u062f\u0641\u0648\u0639\u0629 \u062e\u0644\u0627\u0644 \u0622\u062e\u0631 30 \u064a\u0648\u0645\u064b\u0627",
    "Currencies are intentionally kept separate and never combined.": "\u064a\u062a\u0645 \u0639\u0631\u0636 \u0643\u0644 \u0639\u0645\u0644\u0629 \u0628\u0634\u0643\u0644 \u0645\u0633\u062a\u0642\u0644 \u0648\u0644\u0627 \u064a\u062a\u0645 \u062c\u0645\u0639 \u0627\u0644\u0639\u0645\u0644\u0627\u062a.",
    "No paid sales recorded in this period.": "\u0644\u0627 \u062a\u0648\u062c\u062f \u0645\u0628\u064a\u0639\u0627\u062a \u0645\u062f\u0641\u0648\u0639\u0629 \u0645\u0633\u062c\u0644\u0629 \u062e\u0644\u0627\u0644 \u0647\u0630\u0647 \u0627\u0644\u0641\u062a\u0631\u0629.",
    "Merchant health": "\u062d\u0627\u0644\u0629 \u0627\u0644\u062a\u062c\u0627\u0631",
    "Aggregated operational signals per merchant. No customer identities or payment documents are displayed here.": "\u0645\u0624\u0634\u0631\u0627\u062a \u062a\u0634\u063a\u064a\u0644\u064a\u0629 \u0645\u062c\u0645\u0639\u0629 \u0644\u0643\u0644 \u062a\u0627\u062c\u0631. \u0644\u0627 \u062a\u064f\u0639\u0631\u0636 \u0647\u0646\u0627 \u0647\u0648\u064a\u0627\u062a \u0627\u0644\u0639\u0645\u0644\u0627\u0621 \u0623\u0648 \u0645\u0633\u062a\u0646\u062f\u0627\u062a \u0627\u0644\u062f\u0641\u0639.",
    "No merchants yet.": "\u0644\u0627 \u064a\u0648\u062c\u062f \u062a\u062c\u0627\u0631 \u062d\u062a\u0649 \u0627\u0644\u0622\u0646.",
    "Merchant": "\u0627\u0644\u062a\u0627\u062c\u0631",
    "Storefront": "\u0648\u0627\u062c\u0647\u0629 \u0627\u0644\u0645\u062a\u062c\u0631",
    "Subscription": "\u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643",
    "Orders (30d)": "\u0627\u0644\u0637\u0644\u0628\u0627\u062a (30 \u064a\u0648\u0645\u064b\u0627)",
    "Paid sales (30d)": "\u0627\u0644\u0645\u0628\u064a\u0639\u0627\u062a \u0627\u0644\u0645\u062f\u0641\u0648\u0639\u0629 (30 \u064a\u0648\u0645\u064b\u0627)",
    "Open": "\u0645\u0641\u062a\u0648\u062d\u0629",
    "Reviews": "\u0645\u0631\u0627\u062c\u0639\u0627\u062a",
    "Last order": "\u0622\u062e\u0631 \u0637\u0644\u0628",
    "Trialing": "\u0641\u062a\u0631\u0629 \u062a\u062c\u0631\u064a\u0628\u064a\u0629",
    "Rejected": "\u0645\u0631\u0641\u0648\u0636",
};

export type AppLocale = "ar" | "en";

interface I18nContextValue {
    locale: AppLocale;
    direction: "rtl" | "ltr";
    setLocale: (locale: AppLocale) => void;
    toggleLocale: () => void;
    t: (english: string) => string;
}

const STORAGE_KEY = "platform-language";

const I18nContext = createContext<I18nContextValue | null>(null);

function translateDynamicPhrase(source: string): string {
    const exact = subscriptionArabic[source] ?? arabicTranslations[source];

    if (exact) {
        return exact;
    }

    const patterns: Array<[RegExp, (...matches: string[]) => string]> = [
        [/^Step (\d+) of (\d+)$/i, (_whole, current, total) => `الخطوة ${current} من ${total}`],
        [/^Showing (\d+)[–-](\d+) of (\d+)$/i, (_whole, from, to, total) => `عرض ${from}–${to} من ${total}`],
        [/^(\d+) products?$/i, (_whole, count) => `${count} منتج`],
        [/^(\d+) codes available$/i, (_whole, count) => `${count} أكواد متاحة`],
        [/^(\d+) codes?$/i, (_whole, count) => `${count} أكواد`],
        [/^Checked (.+)$/i, (_whole, value) => `تم التحقق ${value}`],
        [/^(\d+) products loaded for review$/i, (_whole, count) => `تم تحميل ${count} منتج للمراجعة`],
        [/^(\d+) created, (\d+) updated, (\d+) conflicts?\.$/i, (_whole, created, updated, conflicts) => `تم إنشاء ${created} وتحديث ${updated}، مع ${conflicts} تعارض.`],
        [/^(\d+) items?$/i, (_whole, count) => `${count} عنصر`],
        [/^(\d+) orders?$/i, (_whole, count) => `${count} طلب`],
        [/^Order #(.*)$/i, (_whole, id) => `الطلب رقم ${id}`],
        [/^Page (\d+) of (\d+)$/i, (_whole, current, total) => `الصفحة ${current} من ${total}`],
        [/^Payment:\s*(.*)$/i, (_whole, value) => `الدفع: ${translateDynamicPhrase(value)}`],
        [/^Status:\s*(.*)$/i, (_whole, value) => `الحالة: ${translateDynamicPhrase(value)}`],
        [/^Product ID:\s*(.*)$/i, (_whole, value) => `معرّف المنتج: ${value}`],
        [/^Last updated\s*(.*)$/i, (_whole, value) => `آخر تحديث ${value}`],
        [/^Created\s*(.*)$/i, (_whole, value) => `أُنشئ ${value}`],
        [/^(\d+) non-cancelled orders?$/i, (_whole, count) => `${count} طلب غير ملغي`],
        [/^(\d+) products? in your catalog$/i, (_whole, count) => `${count} منتج في الكتالوج`],
        [/^(\d+) active orders are recorded\. Review payment and order statuses from the orders page\.$/i, (_whole, count) => `تم تسجيل ${count} طلب نشط. راجع حالات الدفع والطلبات من صفحة الطلبات.`],
        [/^(\d+) orders? placed$/i, (_whole, count) => `تم تقديم ${count} طلب`],
        [/^(\d+) published storefronts$/i, (_whole, count) => `${count} متاجر منشورة`],
        [/^(\d+) trials · (\d+) expired$/i, (_whole, trials, expired) => `${trials} تجريبية · ${expired} منتهية`],
        [/^(\d+) open fulfilment tasks$/i, (_whole, count) => `${count} مهام تنفيذ مفتوحة`],
        [/^(\d+) merchants$/i, (_whole, count) => `${count} تاجر`],
        [/^Generated (.+)$/i, (_whole, value) => `تم الإنشاء ${value}`],
        [/^Reconciliation checked (\d+) payment\(s\), confirmed (\d+), expired (\d+), and failed (\d+)\.$/i, (_whole, inspected, paid, expired, failed) => `تمت مطابقة ${inspected} دفعة: تأكيد ${paid}، وانتهاء ${expired}، وفشل ${failed}.`],
        [/^Customer #(.*)$/i, (_whole, id) => `العميل رقم ${id}`],
        [/^Delete (.+)\?$/i, (_whole, name) => `حذف ${name}؟`],
        [/^© (\d{4}) (.+)\. All rights reserved\.$/i, (_whole, year, store) => `© ${year} ${store}. جميع الحقوق محفوظة.`],
        [/^Preview order #(.*)$/i, (_whole, id) => `طلب تجريبي رقم ${id}`],
        [/^Quantity (\d+)$/i, (_whole, quantity) => `الكمية ${quantity}`],
        [/^(\d+) results?$/i, (_whole, count) => `${count} نتيجة`],
        [/^(.+) is currently out of stock\.$/i, (_whole, product) => `المنتج ${product} غير متوفر حاليًا.`],
        [/^All (\d+) available units? (?:is|are) already in your cart\.$/i, (_whole, count) => `جميع الوحدات المتوفرة وعددها ${count} موجودة بالفعل في سلتك.`],
        [/^(\d+) [×x] (.+) added to your cart\.$/i, (_whole, count, product) => `تمت إضافة ${count} × ${product} إلى سلتك.`],
        [/^(\d+) [×x] (.+) added\. You now have the maximum available quantity \((\d+)\) in your cart\.$/i, (_whole, count, product, maximum) => `تمت إضافة ${count} × ${product}. لديك الآن الحد الأقصى المتوفر (${maximum}) في سلتك.`],
        [/^You now have the maximum available quantity of (.+) \((\d+)\) in your cart\.$/i, (_whole, product, maximum) => `لديك الآن الحد الأقصى المتوفر من ${product} (${maximum}) في سلتك.`],
        [/^(.+) was removed from your cart\.$/i, (_whole, product) => `تمت إزالة ${product} من سلتك.`],
        [/^Total (.+)$/i, (_whole, total) => `الإجمالي ${total}`],
    ];

    for (const [pattern, replacement] of patterns) {
        const match = source.match(pattern);

        if (match) {
            return replacement(...match);
        }
    }

    const dateTerms: Record<string, string> = {
        January: "يناير",
        February: "فبراير",
        March: "مارس",
        April: "أبريل",
        May: "مايو",
        June: "يونيو",
        July: "يوليو",
        August: "أغسطس",
        September: "سبتمبر",
        October: "أكتوبر",
        November: "نوفمبر",
        December: "ديسمبر",
        Jan: "يناير",
        Feb: "فبراير",
        Mar: "مارس",
        Apr: "أبريل",
        Jun: "يونيو",
        Jul: "يوليو",
        Aug: "أغسطس",
        Sep: "سبتمبر",
        Oct: "أكتوبر",
        Nov: "نوفمبر",
        Dec: "ديسمبر",
        AM: "ص",
        PM: "م",
    };

    const dateTranslated = source.replace(
        /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec|AM|PM)\b/g,
        (term) => dateTerms[term] ?? term,
    );

    if (dateTranslated !== source) {
        return dateTranslated;
    }

    const currencyTranslated = source.replace(
        /\bLYD\b/g,
        "د.ل",
    );

    if (currencyTranslated !== source) {
        return currencyTranslated;
    }

    return source;
}

function translatePreservingWhitespace(value: string): string {
    const leading = value.match(/^\s*/)?.[0] ?? "";
    const trailing = value.match(/\s*$/)?.[0] ?? "";
    const source = value.trim();

    if (!source) {
        return value;
    }

    const translated = translateDynamicPhrase(source);
    return translated === source
        ? value
        : `${leading}${translated}${trailing}`;
}

interface TranslationRecord {
    source: string;
    translated: string;
}

const translatedTextNodes = new WeakMap<Node, TranslationRecord>();
const translatedAttributes = new WeakMap<Element, Map<string, TranslationRecord>>();
const TRANSLATABLE_ATTRIBUTES = ["placeholder", "title", "aria-label", "alt"] as const;

function translateTextNode(node: Node, locale: AppLocale) {
    const current = node.nodeValue ?? "";
    const previous = translatedTextNodes.get(node);

    if (locale === "en") {
        if (previous && current === previous.translated) {
            node.nodeValue = previous.source;
        }

        translatedTextNodes.delete(node);
        return;
    }

    if (previous && current === previous.translated) {
        return;
    }

    const translated = translatePreservingWhitespace(current);

    if (translated !== current) {
        translatedTextNodes.set(node, {
            source: current,
            translated,
        });
        node.nodeValue = translated;
    } else {
        translatedTextNodes.delete(node);
    }
}

function translateElementAttributes(element: Element, locale: AppLocale) {
    let records = translatedAttributes.get(element);

    for (const attribute of TRANSLATABLE_ATTRIBUTES) {
        const current = element.getAttribute(attribute);

        if (current === null) {
            continue;
        }

        const previous = records?.get(attribute);

        if (locale === "en") {
            if (previous && current === previous.translated) {
                element.setAttribute(attribute, previous.source);
            }

            records?.delete(attribute);
            continue;
        }

        if (previous && current === previous.translated) {
            continue;
        }

        const translated = translatePreservingWhitespace(current);

        if (translated !== current) {
            if (!records) {
                records = new Map();
                translatedAttributes.set(element, records);
            }

            records.set(attribute, {
                source: current,
                translated,
            });
            element.setAttribute(attribute, translated);
        } else {
            records?.delete(attribute);
        }
    }
}

function localizeTree(root: Node, locale: AppLocale) {
    const visit = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            const parent = node.parentElement;

            if (!parent?.closest("script, style, code, pre, [data-no-translate]")) {
                translateTextNode(node, locale);
            }

            return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) {
            return;
        }

        const element = node as Element;

        if (element.matches("script, style, code, pre, [data-no-translate]")) {
            return;
        }

        translateElementAttributes(element, locale);
        Array.from(element.childNodes).forEach(visit);
    };

    visit(root);
}

export function I18nProvider({ children }: { children: ReactNode }) {
    const [locale, setLocaleState] = useState<AppLocale>(() => {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        return saved === "en" ? "en" : "ar";
    });

    const localeRef = useRef(locale);
    localeRef.current = locale;

    const setLocale = useCallback((nextLocale: AppLocale) => {
        window.localStorage.setItem(STORAGE_KEY, nextLocale);
        setLocaleState(nextLocale);
    }, []);

    const toggleLocale = useCallback(() => {
        setLocale(localeRef.current === "ar" ? "en" : "ar");
    }, [setLocale]);

    const t = useCallback(
        (english: string) => locale === "ar" ? translateDynamicPhrase(english) : english,
        [locale],
    );

    useLayoutEffect(() => {
        const root = document.getElementById("root");
        const direction = locale === "ar" ? "rtl" : "ltr";

        document.documentElement.lang = locale;
        document.documentElement.dir = direction;
        document.body.dir = direction;
        document.title = "SmartMasar";

        if (!root) {
            return;
        }

        let queued = false;
        let applying = false;

        const apply = () => {
            queued = false;
            applying = true;
            localizeTree(root, locale);
            applying = false;
        };

        apply();

        const observer = new MutationObserver(() => {
            if (applying || queued) {
                return;
            }

            queued = true;
            window.requestAnimationFrame(apply);
        });

        observer.observe(root, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: [...TRANSLATABLE_ATTRIBUTES],
        });

        return () => observer.disconnect();
    }, [locale]);

    const value = useMemo<I18nContextValue>(() => ({
        locale,
        direction: locale === "ar" ? "rtl" : "ltr",
        setLocale,
        toggleLocale,
        t,
    }), [locale, setLocale, t, toggleLocale]);

    return (
        <I18nContext.Provider value={value}>
            {children}
        </I18nContext.Provider>
    );
}

export function useI18n(): I18nContextValue {
    const context = useContext(I18nContext);

    if (!context) {
        throw new Error("useI18n must be used inside I18nProvider");
    }

    return context;
}

import type {
    StorefrontLayoutPreset,
    StorefrontProduct,
    StorefrontThemePreset,
} from "../services/storefrontApi";

export type StorefrontMode =
    | "setup"
    | "editor"
    | "preview"
    | "public";

export type StorefrontPreviewPage =
    | "home"
    | "about"
    | "contact"
    | "products"
    | "product"
    | "cart"
    | "checkout"
    | "success";

export interface StorefrontCartItem {
    product: StorefrontProduct;
    colorHex: string | null;
    colorName: string | null;
    colorImageUrl: string | null;
    quantity: number;
}

export interface StorefrontRuntimeValue {
    merchantName: string;
    merchantSlug: string;
    merchantPhone: string;
    mode: StorefrontMode;
    locale: "ar" | "en";
    overlayRoot: HTMLElement | null;
    products: StorefrontProduct[];
    currency: string;
    cartItems: StorefrontCartItem[];
    cartCount: number;
    cartSubtotal: number;
    addToCart: (
        product: StorefrontProduct,
        quantity?: number,
        colorHex?: string | null,
    ) => void;
    updateCartQuantity: (
        productId: number,
        quantity: number,
        colorHex?: string | null,
    ) => void;
    removeFromCart: (productId: number, colorHex?: string | null) => void;
    clearCart: () => void;
    navigateTo: (path: string) => void;
}

export interface StorefrontComponentProps {
    AnnouncementBar: {
        text: string;
        linkText: string;
        linkUrl: string;
        dismissible: boolean;
    };

    Header: {
        logoText: string;
        logoUrl?: string;
        showSearch: boolean;
        /** Kept for stored-data compatibility. Customer login is not rendered. */
        showAccount: boolean;
        sticky: boolean;
        navStyle: "minimal" | "pill";
        navigation?: Array<{
            id: string;
            label: string;
            path: string;
        }>;
    };

    Hero: {
        eyebrow: string;
        title: string;
        description: string;
        primaryButtonText: string;
        primaryButtonLink: string;
        secondaryButtonText: string;
        secondaryButtonLink: string;
        imageUrl: string;
        imageAlt: string;
        badgeText: string;
        variant:
            | "split"
            | "centered"
            | "full-image";
    };

    CategoryShowcase: {
        title: string;
        description: string;
        firstTitle: string;
        firstImageUrl: string;
        firstLink: string;
        secondTitle: string;
        secondImageUrl: string;
        secondLink: string;
        thirdTitle: string;
        thirdImageUrl: string;
        thirdLink: string;
    };

    ProductCollection: {
        eyebrow: string;
        title: string;
        description: string;
        source:
            | "Newest"
            | "Featured"
            | "All";
        limit: number;
        columns: 2 | 3 | 4;
        showFilters: boolean;
        showQuickAdd: boolean;
        cardStyle:
            | "floating"
            | "minimal"
            | "editorial";
    };

    EditorialBanner: {
        eyebrow: string;
        title: string;
        description: string;
        buttonText: string;
        buttonLink: string;
        imageUrl: string;
        imageAlt: string;
        imagePosition: "left" | "right";
    };

    BrandStory: {
        eyebrow: string;
        title: string;
        description: string;
        statOneValue: string;
        statOneLabel: string;
        statTwoValue: string;
        statTwoLabel: string;
        imageUrl: string;
        imageAlt: string;
    };

    StoreBenefits: {
        title: string;
        secureCheckoutText: string;
        deliveryText: string;
        supportText: string;
        returnsText: string;
    };

    Testimonials: {
        eyebrow: string;
        title: string;
        quoteOne: string;
        authorOne: string;
        quoteTwo: string;
        authorTwo: string;
        quoteThree: string;
        authorThree: string;
    };

    Newsletter: {
        eyebrow: string;
        title: string;
        description: string;
        buttonText: string;
        placeholder: string;
    };

    Footer: {
        description: string;
        showSocialLinks: boolean;
        copyrightText: string;
        contactEmail?: string;
        phoneNumber?: string;
        address?: string;
        socialLinks?: {
            instagram: string;
            twitter: string;
            linkedin: string;
        };
    };
}

export type EditableSectionType =
    | "Hero"
    | "CategoryShowcase"
    | "ProductCollection"
    | "EditorialBanner"
    | "BrandStory"
    | "StoreBenefits"
    | "Testimonials"
    | "Newsletter";

export type StorefrontSection = {
    [Key in EditableSectionType]: {
        id: string;
        type: Key;
        enabled: boolean;
        settings: StorefrontComponentProps[Key];
    };
}[EditableSectionType];

export interface StorefrontPageContent {
    schemaVersion: 1;
    title: string;
    sections: StorefrontSection[];
}

export interface StorefrontBrandingSettings {
    storeName: string;
    logoUrl: string;
    faviconUrl: string;
}

export interface MerchantStorefrontContact {
    email?: string;
    phoneNumber?: string;
    address?: string;
}

export type StorefrontHeaderSettings =
    StorefrontComponentProps["Header"] & {
        navigation: Array<{
            id: string;
            label: string;
            path: string;
        }>;
    };

export type StorefrontFooterSettings =
    StorefrontComponentProps["Footer"] & {
        contactEmail: string;
        phoneNumber: string;
        address: string;
        socialLinks: {
            instagram: string;
            twitter: string;
            linkedin: string;
        };
    };

export interface StorefrontCatalogSettings {
    heading: string;
    description: string;
    productsPerPage: number;
    columns: 2 | 3 | 4;
    showCategoryFilters: boolean;
    showPriceFilter: boolean;
    showAvailabilityFilter: boolean;
    showQuickAdd: boolean;
    defaultSort:
        | "newest"
        | "price-asc"
        | "price-desc"
        | "name";
}

export interface StorefrontProductPageSettings {
    showBreadcrumbs: boolean;
    showStockStatus: boolean;
    showRelatedProducts: boolean;
    showBenefits: boolean;
    galleryLayout: "grid" | "stacked";
}

export interface StorefrontContactSettings {
    email: string;
    phone: string;
    address: string;
    openingHours: string;
    showContactForm: boolean;
    showMap: boolean;
}

export interface StorefrontSiteContent {
    schemaVersion: 1;
    layoutPreset: StorefrontLayoutPreset | null;
    themePreset: StorefrontThemePreset | null;
    themeSettings: Record<string, unknown>;
    branding: StorefrontBrandingSettings;
    announcement: StorefrontComponentProps["AnnouncementBar"];
    header: StorefrontHeaderSettings;
    footer: StorefrontFooterSettings;
    pages: {
        home: StorefrontPageContent;
        about: StorefrontPageContent;
        contact: StorefrontPageContent;
    };
    catalog: StorefrontCatalogSettings;
    productPage: StorefrontProductPageSettings;
    contact: StorefrontContactSettings;
}

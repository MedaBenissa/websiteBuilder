import type {
    SaveStorefrontDraftRequest,
    Storefront,
    StorefrontPage,
} from "../services/storefrontApi";

import {
    createPresetSiteContent,
    normalizePageContent,
} from "./storefrontData";

import type {
    MerchantStorefrontContact,
    StorefrontPageContent,
    StorefrontSiteContent,
} from "./storefrontTypes";

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

function stringOr(
    value: unknown,
    fallback: string,
): string {
    return typeof value === "string"
        ? value
        : fallback;
}

function booleanOr(
    value: unknown,
    fallback: boolean,
): boolean {
    return typeof value === "boolean"
        ? value
        : fallback;
}

function numberOr(
    value: unknown,
    fallback: number,
): number {
    return typeof value === "number" &&
        Number.isFinite(value)
        ? value
        : fallback;
}

function pageByType(
    pages: StorefrontPage[],
    type: "Home" | "About" | "Contact",
): StorefrontPage | undefined {
    return pages.find(
        (page) => page.pageType === type,
    );
}

function mergePage(
    source: StorefrontPage | undefined,
    fallback: StorefrontPageContent,
): StorefrontPageContent {
    return normalizePageContent(
        source?.draftContent ?? null,
        fallback,
    );
}

export function hydrateStorefrontSite(
    storefront: Storefront,
    pages: StorefrontPage[],
    merchantName: string,
    merchantContact: MerchantStorefrontContact = {},
): StorefrontSiteContent {
    const fallback = createPresetSiteContent(
        storefront.layoutPreset,
        storefront.themePreset,
        merchantName,
        merchantContact,
    );

    const draftTheme =
        storefront.draftThemeSettings;

    const storedContent = isRecord(
        draftTheme.storefrontContent,
    )
        ? draftTheme.storefrontContent
        : {};

    const branding = isRecord(
        storedContent.branding,
    )
        ? storedContent.branding
        : {};

    const announcement = isRecord(
        storedContent.announcement,
    )
        ? storedContent.announcement
        : {};

    const header = isRecord(
        storedContent.header,
    )
        ? storedContent.header
        : {};

    const footer = isRecord(
        storedContent.footer,
    )
        ? storedContent.footer
        : {};

    const catalog = isRecord(
        storedContent.catalog,
    )
        ? storedContent.catalog
        : {};

    const productPage = isRecord(
        storedContent.productPage,
    )
        ? storedContent.productPage
        : {};

    const contact = isRecord(
        storedContent.contact,
    )
        ? storedContent.contact
        : {};

    const storedNavigation = Array.isArray(
        header.navigation,
    )
        ? header.navigation
            .filter(isRecord)
            .map((item, index) => ({
                id: stringOr(
                    item.id,
                    `nav-${index}`,
                ),
                label: stringOr(
                    item.label,
                    "Link",
                ),
                path: stringOr(
                    item.path,
                    "/",
                ),
            }))
        : fallback.header.navigation;

    /*
     * Migrate the old redundant New + Shop navigation
     * to one clear Products destination.
     */
    const navigation = storedNavigation
        .filter(
            (item) =>
                item.path !==
                    "/products?sort=newest" &&
                item.label.toLowerCase() !== "new",
        )
        .map((item) =>
            item.path === "/products" &&
            item.label.toLowerCase() === "shop"
                ? {
                      ...item,
                      id: "products",
                      label: "Products",
                  }
                : item,
        );

    const socialLinks = isRecord(
        footer.socialLinks,
    )
        ? footer.socialLinks
        : {};

    const themeSettings = {
        ...draftTheme,
    };

    delete themeSettings.storefrontContent;

    return {
        ...fallback,
        themePreset: storefront.themePreset,
        themeSettings:
            Object.keys(themeSettings).length > 0
                ? themeSettings
                : fallback.themeSettings,
        branding: {
            storeName: stringOr(
                branding.storeName,
                fallback.branding.storeName,
            ),
            logoUrl: stringOr(
                branding.logoUrl,
                fallback.branding.logoUrl,
            ),
            faviconUrl: stringOr(
                branding.faviconUrl,
                fallback.branding.faviconUrl,
            ),
        },
        announcement: {
            text: stringOr(
                announcement.text,
                fallback.announcement.text,
            ),
            linkText: stringOr(
                announcement.linkText,
                fallback.announcement.linkText,
            ),
            linkUrl: stringOr(
                announcement.linkUrl,
                fallback.announcement.linkUrl,
            ),
            dismissible: booleanOr(
                announcement.dismissible,
                fallback.announcement.dismissible,
            ),
        },
        header: {
            logoText: stringOr(
                header.logoText,
                fallback.header.logoText,
            ),
            logoUrl: stringOr(
                header.logoUrl,
                fallback.header.logoUrl ?? "",
            ),
            showSearch: booleanOr(
                header.showSearch,
                fallback.header.showSearch,
            ),
            showAccount: false,
            sticky: booleanOr(
                header.sticky,
                fallback.header.sticky,
            ),
            navStyle:
                header.navStyle === "pill"
                    ? "pill"
                    : header.navStyle === "minimal"
                      ? "minimal"
                      : fallback.header.navStyle,
            navigation,
        },
        footer: {
            description: stringOr(
                footer.description,
                fallback.footer.description,
            ),
            showSocialLinks:
                booleanOr(
                    footer.showSocialLinks,
                    fallback.footer.showSocialLinks,
                ) &&
                Boolean(
                    stringOr(socialLinks.instagram, "") ||
                    stringOr(socialLinks.twitter, "") ||
                    stringOr(socialLinks.linkedin, ""),
                ),
            copyrightText: stringOr(
                footer.copyrightText,
                fallback.footer.copyrightText,
            ),
            contactEmail: stringOr(
                footer.contactEmail,
                fallback.footer.contactEmail,
            ),
            phoneNumber: stringOr(
                footer.phoneNumber,
                fallback.footer.phoneNumber,
            ),
            address: stringOr(
                footer.address,
                fallback.footer.address,
            ),
            socialLinks: {
                instagram: stringOr(
                    socialLinks.instagram,
                    fallback.footer.socialLinks.instagram,
                ),
                twitter: stringOr(
                    socialLinks.twitter,
                    fallback.footer.socialLinks.twitter,
                ),
                linkedin: stringOr(
                    socialLinks.linkedin,
                    fallback.footer.socialLinks.linkedin,
                ),
            },
        },
        pages: {
            home: mergePage(
                pageByType(pages, "Home"),
                fallback.pages.home,
            ),
            about: mergePage(
                pageByType(pages, "About"),
                fallback.pages.about,
            ),
            contact: mergePage(
                pageByType(pages, "Contact"),
                fallback.pages.contact,
            ),
        },
        catalog: {
            heading: stringOr(
                catalog.heading,
                fallback.catalog.heading,
            ),
            description: stringOr(
                catalog.description,
                fallback.catalog.description,
            ),
            productsPerPage: numberOr(
                catalog.productsPerPage,
                fallback.catalog.productsPerPage,
            ),
            columns:
                catalog.columns === 2 ||
                catalog.columns === 3 ||
                catalog.columns === 4
                    ? catalog.columns
                    : fallback.catalog.columns,
            showCategoryFilters: booleanOr(
                catalog.showCategoryFilters,
                fallback.catalog.showCategoryFilters,
            ),
            showPriceFilter: booleanOr(
                catalog.showPriceFilter,
                fallback.catalog.showPriceFilter,
            ),
            showAvailabilityFilter: booleanOr(
                catalog.showAvailabilityFilter,
                fallback.catalog.showAvailabilityFilter,
            ),
            showQuickAdd: booleanOr(
                catalog.showQuickAdd,
                fallback.catalog.showQuickAdd,
            ),
            defaultSort:
                catalog.defaultSort === "price-asc" ||
                catalog.defaultSort === "price-desc" ||
                catalog.defaultSort === "name" ||
                catalog.defaultSort === "newest"
                    ? catalog.defaultSort
                    : fallback.catalog.defaultSort,
        },
        productPage: {
            showBreadcrumbs: booleanOr(
                productPage.showBreadcrumbs,
                fallback.productPage.showBreadcrumbs,
            ),
            showStockStatus: booleanOr(
                productPage.showStockStatus,
                fallback.productPage.showStockStatus,
            ),
            showRelatedProducts: booleanOr(
                productPage.showRelatedProducts,
                fallback.productPage.showRelatedProducts,
            ),
            showBenefits: booleanOr(
                productPage.showBenefits,
                fallback.productPage.showBenefits,
            ),
            galleryLayout:
                productPage.galleryLayout === "stacked"
                    ? "stacked"
                    : productPage.galleryLayout === "grid"
                      ? "grid"
                      : fallback.productPage.galleryLayout,
        },
        contact: {
            email: stringOr(
                contact.email,
                fallback.contact.email,
            ),
            phone: stringOr(
                contact.phone,
                fallback.contact.phone,
            ),
            address: stringOr(
                contact.address,
                fallback.contact.address,
            ),
            openingHours: stringOr(
                contact.openingHours,
                fallback.contact.openingHours,
            ),
            showContactForm: booleanOr(
                contact.showContactForm,
                fallback.contact.showContactForm,
            ),
            showMap: booleanOr(
                contact.showMap,
                fallback.contact.showMap,
            ),
        },
    };
}

export function createDraftSaveRequest(
    site: StorefrontSiteContent,
): SaveStorefrontDraftRequest {
    return {
        draftThemeSettings: {
            ...site.themeSettings,
            storefrontContent: {
                schemaVersion: 1,
                branding: site.branding,
                announcement: site.announcement,
                header: site.header,
                footer: site.footer,
                catalog: site.catalog,
                productPage: site.productPage,
                contact: site.contact,
            },
        },
        pages: [
            {
                pageType: "Home",
                slug: "",
                title: site.pages.home.title,
                draftContent:
                    site.pages.home as unknown as Record<string, unknown>,
            },
            {
                pageType: "About",
                slug: "about",
                title: site.pages.about.title,
                draftContent:
                    site.pages.about as unknown as Record<string, unknown>,
            },
            {
                pageType: "Contact",
                slug: "contact",
                title: site.pages.contact.title,
                draftContent:
                    site.pages.contact as unknown as Record<string, unknown>,
            },
        ],
    };
}


export function hydratePublishedStorefrontSite(
    storefront: Storefront,
    pages: StorefrontPage[],
    merchantName: string,
    merchantContact: MerchantStorefrontContact = {},
): StorefrontSiteContent {
    const publishedStorefront: Storefront = {
        ...storefront,
        draftThemeSettings:
            storefront.publishedThemeSettings ?? {},
    };

    const publishedPages = pages.map(
        (page) => ({
            ...page,
            draftContent:
                page.publishedContent ?? {},
        }),
    );

    return hydrateStorefrontSite(
        publishedStorefront,
        publishedPages,
        merchantName,
        merchantContact,
    );
}

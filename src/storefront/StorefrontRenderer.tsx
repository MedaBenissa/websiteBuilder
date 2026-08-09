import type {
    MouseEvent,
    ReactNode,
} from "react";

import type {
    StorefrontProduct,
} from "../services/storefrontApi";

import {
    StorefrontRuntimeProvider,
} from "./StorefrontRuntime";

import {
    AnnouncementBarSection,
    BrandStorySection,
    CategoryShowcaseSection,
    EditorialBannerSection,
    FooterSection,
    HeaderSection,
    HeroSection,
    NewsletterSection,
    ProductCollectionSection,
    StoreBenefitsSection,
    TestimonialsSection,
} from "./StorefrontSections";

import {
    CartPageView,
    CheckoutPageView,
    CheckoutSuccessView,
    ContactDetailsView,
    ProductDetailsPageView,
    ProductsPageView,
} from "./StorefrontSystemPages";

import {
    normalizeThemeSettings,
    themeToCssVariables,
} from "./storefrontTheme";

import type {
    StorefrontMode,
    StorefrontPreviewPage,
    StorefrontSection,
    StorefrontSiteContent,
} from "./storefrontTypes";

interface StorefrontRendererProps {
    site: StorefrontSiteContent;
    currentPage: StorefrontPreviewPage;
    merchantName: string;
    merchantSlug: string;
    merchantPhone?: string;
    mode: StorefrontMode;
    currency?: string;
    products?: StorefrontProduct[];
    selectedProductSlug?: string | null;
    onNavigate?: (path: string) => void;
    overlayRoot?: HTMLElement | null;
    onSelectTarget?: (target: string) => void;
    selectedTarget?: string | null;
    className?: string;
}

function SectionRenderer({
    section,
}: {
    section: StorefrontSection;
}) {
    switch (section.type) {
        case "Hero":
            return (
                <HeroSection
                    {...section.settings}
                />
            );

        case "CategoryShowcase":
            return (
                <CategoryShowcaseSection
                    {...section.settings}
                />
            );

        case "ProductCollection":
            return (
                <ProductCollectionSection
                    {...section.settings}
                />
            );

        case "EditorialBanner":
            return (
                <EditorialBannerSection
                    {...section.settings}
                />
            );

        case "BrandStory":
            return (
                <BrandStorySection
                    {...section.settings}
                />
            );

        case "StoreBenefits":
            return (
                <StoreBenefitsSection
                    {...section.settings}
                />
            );

        case "Testimonials":
            return (
                <TestimonialsSection
                    {...section.settings}
                />
            );

        case "Newsletter":
            return (
                <NewsletterSection
                    {...section.settings}
                />
            );

        default:
            return null;
    }
}

function EditableRegion({
    target,
    selectedTarget,
    onSelectTarget,
    children,
}: {
    target: string;
    selectedTarget?: string | null;
    onSelectTarget?: (target: string) => void;
    children: ReactNode;
}) {
    function select(
        event: MouseEvent<HTMLDivElement>,
    ) {
        if (!onSelectTarget) {
            return;
        }

        const element = event.target as HTMLElement;

        if (
            element.closest(
                "[data-storefront-editor-ignore]",
            )
        ) {
            return;
        }

        onSelectTarget(target);
    }

    return (
        <div
            className={[
                onSelectTarget
                    ? "sf-editable-region"
                    : "",
                selectedTarget === target
                    ? "sf-editable-region--selected"
                    : "",
            ].join(" ")}
            data-editor-target={target}
            onClickCapture={select}
        >
            {children}

            {onSelectTarget && (
                <span className="sf-editable-region__label">
                    Edit
                </span>
            )}
        </div>
    );
}

export default function StorefrontRenderer({
    site,
    currentPage,
    merchantName,
    merchantSlug,
    merchantPhone,
    mode,
    currency,
    products,
    selectedProductSlug,
    onNavigate,
    overlayRoot,
    onSelectTarget,
    selectedTarget,
    className = "",
}: StorefrontRendererProps) {
    const theme = normalizeThemeSettings(
        site.themeSettings,
        site.themePreset,
    );

    const contentPage =
        currentPage === "home" ||
        currentPage === "about" ||
        currentPage === "contact"
            ? site.pages[currentPage]
            : null;

    return (
        <StorefrontRuntimeProvider
            merchantName={merchantName}
            merchantSlug={merchantSlug}
            merchantPhone={
                merchantPhone ||
                site.footer.phoneNumber ||
                site.contact.phone ||
                ""
            }
            mode={mode}
            currency={currency}
            products={products}
            overlayRoot={overlayRoot}
            onNavigate={onNavigate}
        >
            <div
                className={[
                    "sf-storefront",
                    `sf-storefront--${theme.mode}`,
                    `sf-storefront--${mode}`,
                    `sf-layout--${
                        site.layoutPreset === "BrandFocused"
                            ? "brand-focused"
                            : site.layoutPreset === "Minimal"
                              ? "minimal"
                              : "product-focused"
                    }`,
                    className,
                ].join(" ")}
                style={themeToCssVariables(theme)}
            >
                <EditableRegion
                    target="announcement"
                    selectedTarget={selectedTarget}
                    onSelectTarget={onSelectTarget}
                >
                    <AnnouncementBarSection
                        {...site.announcement}
                    />
                </EditableRegion>

                <EditableRegion
                    target="header"
                    selectedTarget={selectedTarget}
                    onSelectTarget={onSelectTarget}
                >
                    <HeaderSection
                        {...site.header}
                        logoText={
                            site.branding.storeName ||
                            site.header.logoText
                        }
                        logoUrl={
                            site.branding.logoUrl ||
                            site.header.logoUrl
                        }
                    />
                </EditableRegion>

                {contentPage && (
                    <main>
                        {contentPage.sections
                            .filter(
                                (section) =>
                                    section.enabled,
                            )
                            .map((section) => (
                                <EditableRegion
                                    key={section.id}
                                    target={`section:${currentPage}:${section.id}`}
                                    selectedTarget={
                                        selectedTarget
                                    }
                                    onSelectTarget={
                                        onSelectTarget
                                    }
                                >
                                    <SectionRenderer
                                        section={section}
                                    />
                                </EditableRegion>
                            ))}

                        {currentPage === "contact" && (
                            <EditableRegion
                                target="contact-details"
                                selectedTarget={
                                    selectedTarget
                                }
                                onSelectTarget={
                                    onSelectTarget
                                }
                            >
                                <ContactDetailsView
                                    settings={site.contact}
                                />
                            </EditableRegion>
                        )}
                    </main>
                )}

                {currentPage === "products" && (
                    <EditableRegion
                        target="catalog"
                        selectedTarget={selectedTarget}
                        onSelectTarget={onSelectTarget}
                    >
                        <ProductsPageView
                            settings={site.catalog}
                        />
                    </EditableRegion>
                )}

                {currentPage === "product" && (
                    <EditableRegion
                        target="product-page"
                        selectedTarget={selectedTarget}
                        onSelectTarget={onSelectTarget}
                    >
                        <ProductDetailsPageView
                            settings={site.productPage}
                            productSlug={
                                selectedProductSlug
                            }
                        />
                    </EditableRegion>
                )}

                {currentPage === "cart" && (
                    <CartPageView />
                )}

                {currentPage === "checkout" && (
                    <CheckoutPageView />
                )}

                {currentPage === "success" && (
                    <CheckoutSuccessView />
                )}

                {currentPage !== "checkout" && (
                    <EditableRegion
                        target="footer"
                        selectedTarget={
                            selectedTarget
                        }
                        onSelectTarget={
                            onSelectTarget
                        }
                    >
                        <FooterSection
                            {...site.footer}
                        />
                    </EditableRegion>
                )}
            </div>
        </StorefrontRuntimeProvider>
    );
}
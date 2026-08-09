import type {
    StorefrontLayoutPreset,
    StorefrontThemePreset,
} from "../services/storefrontApi";

import {
    createThemeSettingsFromPreset,
} from "./storefrontTheme";

import type {
    StorefrontComponentProps,
    MerchantStorefrontContact,
    StorefrontPageContent,
    StorefrontSection,
    StorefrontSiteContent,
} from "./storefrontTypes";

export function merchantStorefrontContactFrom(
    merchant: unknown,
): MerchantStorefrontContact {
    if (
        typeof merchant !== "object" ||
        merchant === null ||
        Array.isArray(merchant)
    ) {
        return {};
    }

    const record = merchant as Record<string, unknown>;

    const firstString = (...keys: string[]) => {
        for (const key of keys) {
            const value = record[key];
            if (
                typeof value === "string" &&
                value.trim().length > 0
            ) {
                return value.trim();
            }
        }
        return undefined;
    };

    return {
        email: firstString(
            "email",
            "contactEmail",
            "supportEmail",
            "businessEmail",
        ),
        phoneNumber: firstString(
            "phoneNumber",
            "phone",
            "contactPhone",
            "businessPhone",
        ),
        address: firstString(
            "address",
            "businessAddress",
            "formattedAddress",
        ),
    };
}

function block(
    type: string,
    id: string,
    props: Record<string, unknown>,
): Record<string, unknown> {
    return {
        id,
        type,
        enabled: true,
        settings: props,
    };
}

const sharedHeader = (
    merchantName: string,
): Record<string, unknown>[] => [
    block(
        "AnnouncementBar",
        "announcement-main",
        {
            text:
                "Complimentary delivery on selected orders",
            linkText: "Discover more",
            linkUrl: "/products",
            dismissible: true,
        },
    ),
    block("Header", "header-main", {
        logoText: merchantName,
        showSearch: true,
        showAccount: false,
        sticky: true,
        navStyle: "minimal",
    }),
];

const sharedFooter = (
    merchantName: string,
): Record<string, unknown>[] => [
    block("Newsletter", "newsletter-main", {
        eyebrow: "Private access",
        title:
            "New arrivals, thoughtful stories and occasional offers.",
        description:
            "Join the list and be the first to discover what is next.",
        buttonText: "Join the list",
        placeholder: "Email address",
    }),
    block("Footer", "footer-main", {
        description:
            "A considered collection designed to make everyday choices feel exceptional.",
        showSocialLinks: false,
        copyrightText:
            `© ${new Date().getFullYear()} ${merchantName}. All rights reserved.`,
    }),
];

function productFocusedContent(
    merchantName: string,
): Record<string, unknown>[] {
    return [
        ...sharedHeader(merchantName),
        block("Hero", "hero-product", {
            eyebrow: "The new collection",
            title:
                "Products that earn their place in your everyday.",
            description:
                "Discover considered essentials, fresh arrivals and customer favourites selected by our team.",
            primaryButtonText: "Shop new arrivals",
            primaryButtonLink: "/products?sort=newest",
            secondaryButtonText: "Explore all products",
            secondaryButtonLink: "/products",
            imageUrl:
                "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=85",
            imageAlt:
                "Curated modern retail collection",
            badgeText: "Just landed",
            variant: "split",
        }),
        block(
            "CategoryShowcase",
            "categories-product",
            {
                title: "Shop by mood",
                description:
                    "Three fast ways to discover the collection that suits you.",
                firstTitle: "New arrivals",
                firstImageUrl:
                    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=82",
                firstLink: "/products?sort=newest",
                secondTitle: "Everyday essentials",
                secondImageUrl:
                    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=82",
                secondLink: "/products?collection=essentials",
                thirdTitle: "Accessories",
                thirdImageUrl:
                    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=82",
                thirdLink: "/products?category=accessories",
            },
        ),
        block(
            "ProductCollection",
            "products-featured",
            {
                eyebrow: "Customer favourites",
                title: "The pieces everyone is talking about",
                description:
                    "Current favourites, available to add directly from the collection.",
                source: "Featured",
                limit: 8,
                columns: 4,
                showFilters: true,
                showQuickAdd: true,
                cardStyle: "floating",
            },
        ),
        block(
            "EditorialBanner",
            "editorial-product",
            {
                eyebrow: "Built for real life",
                title:
                    "Good design should feel effortless from the first use.",
                description:
                    "Explore versatile pieces chosen for comfort, quality and lasting relevance.",
                buttonText: "Read our approach",
                buttonLink: "/about",
                imageUrl:
                    "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1500&q=85",
                imageAlt:
                    "Editorial lifestyle collection",
                imagePosition: "right",
            },
        ),
        block("StoreBenefits", "benefits-main", {
            title: "Shopping, without the friction",
            secureCheckoutText:
                "Protected checkout",
            deliveryText: "Fast, tracked delivery",
            supportText: "Human customer support",
            returnsText: "Straightforward returns",
        }),
        block("Testimonials", "testimonials-main", {
            eyebrow: "Loved by customers",
            title:
                "The kind of experience people come back for.",
            quoteOne:
                "The website made it easy to find exactly what I needed, and the product felt even better in person.",
            authorOne: "Maya — verified customer",
            quoteTwo:
                "Beautiful presentation, quick delivery and genuinely helpful support. Everything felt considered.",
            authorTwo: "Daniel — repeat customer",
            quoteThree:
                "A rare store where the quality of the experience matches the quality of the products.",
            authorThree: "Noor — verified customer",
        }),
        ...sharedFooter(merchantName),
    ];
}

function brandFocusedContent(
    merchantName: string,
): Record<string, unknown>[] {
    return [
        ...sharedHeader(merchantName),
        block("Hero", "hero-brand", {
            eyebrow: "Made with intention",
            title:
                "A distinctive point of view, shaped into objects you can live with.",
            description:
                "Discover a collection where thoughtful materials, purposeful details and modern character come together.",
            primaryButtonText: "Explore the collection",
            primaryButtonLink: "/products",
            secondaryButtonText: "Our story",
            secondaryButtonLink: "/about",
            imageUrl:
                "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1800&q=88",
            imageAlt:
                "Premium lifestyle brand interior",
            badgeText: "Our world",
            variant: "full-image",
        }),
        block("BrandStory", "brand-story", {
            eyebrow: "Why we exist",
            title:
                "We believe the things around you should be useful, beautiful and made to last.",
            description:
                "Our collection is built slowly and selected deliberately. We favour enduring design, honest materials and products that continue to feel relevant long after the first impression.",
            statOneValue: "Curated",
            statOneLabel: "Every product is selected",
            statTwoValue: "Human",
            statTwoLabel: "Support from real people",
            imageUrl:
                "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1400&q=85",
            imageAlt:
                "Creative studio and brand workspace",
        }),
        block(
            "ProductCollection",
            "products-brand",
            {
                eyebrow: "The current edit",
                title: "Selected for this moment",
                description:
                    "An editorial selection of pieces that express the character of the brand.",
                source: "Featured",
                limit: 6,
                columns: 3,
                showFilters: false,
                showQuickAdd: true,
                cardStyle: "editorial",
            },
        ),
        block(
            "EditorialBanner",
            "editorial-brand",
            {
                eyebrow: "Behind the collection",
                title:
                    "A slower process creates a more meaningful result.",
                description:
                    "From the first idea to the final selection, every decision is made with purpose.",
                buttonText: "Discover the process",
                buttonLink: "/about",
                imageUrl:
                    "https://images.unsplash.com/photo-1497215842964-222b430dc094?auto=format&fit=crop&w=1500&q=85",
                imageAlt:
                    "Creative team working in a design studio",
                imagePosition: "left",
            },
        ),
        block("Testimonials", "testimonials-brand", {
            eyebrow: "Customer notes",
            title:
                "Objects people enjoy owning. Service they remember.",
            quoteOne:
                "It feels less like shopping and more like discovering something genuinely special.",
            authorOne: "Amelia — verified customer",
            quoteTwo:
                "The storytelling drew me in, but the quality is what made me return.",
            authorTwo: "Sam — repeat customer",
            quoteThree:
                "Every detail, from the site to the packaging, feels like it belongs to the same thoughtful world.",
            authorThree: "Leila — verified customer",
        }),
        block("StoreBenefits", "benefits-brand", {
            title: "Care at every step",
            secureCheckoutText:
                "Secure, private payment",
            deliveryText: "Considered packaging",
            supportText: "Personal support",
            returnsText: "Simple returns",
        }),
        ...sharedFooter(merchantName),
    ];
}

function minimalContent(
    merchantName: string,
): Record<string, unknown>[] {
    return [
        ...sharedHeader(merchantName),
        block("Hero", "hero-minimal", {
            eyebrow: "Edition 01",
            title:
                "Fewer things. Better choices.",
            description:
                "A focused collection of useful, enduring products chosen for their clarity and quality.",
            primaryButtonText: "View the collection",
            primaryButtonLink: "/products",
            secondaryButtonText: "About us",
            secondaryButtonLink: "/about",
            imageUrl:
                "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1700&q=86",
            imageAlt:
                "Minimal modern product environment",
            badgeText: "A considered edit",
            variant: "centered",
        }),
        block(
            "ProductCollection",
            "products-minimal",
            {
                eyebrow: "The collection",
                title: "Made for everyday use",
                description:
                    "A concise selection with nothing unnecessary.",
                source: "All",
                limit: 6,
                columns: 3,
                showFilters: true,
                showQuickAdd: false,
                cardStyle: "minimal",
            },
        ),
        block("BrandStory", "story-minimal", {
            eyebrow: "Our standard",
            title:
                "Useful first. Beautiful because it is resolved.",
            description:
                "We look for products that solve a real need, feel natural to use and remain visually relevant over time.",
            statOneValue: "01",
            statOneLabel: "Purpose before decoration",
            statTwoValue: "02",
            statTwoLabel: "Quality before quantity",
            imageUrl:
                "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=84",
            imageAlt:
                "Minimal creative workspace",
        }),
        block("StoreBenefits", "benefits-minimal", {
            title: "Simple from start to finish",
            secureCheckoutText: "Secure checkout",
            deliveryText: "Tracked delivery",
            supportText: "Direct support",
            returnsText: "Clear returns",
        }),
        ...sharedFooter(merchantName),
    ];
}


function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

function settingsOf<Key extends keyof StorefrontComponentProps>(
    blocks: Record<string, unknown>[],
    type: Key,
    fallback: StorefrontComponentProps[Key],
): StorefrontComponentProps[Key] {
    const block = blocks.find(
        (candidate) => candidate.type === type,
    );

    return block && isRecord(block.settings)
        ? block.settings as unknown as StorefrontComponentProps[Key]
        : fallback;
}

function page(
    title: string,
    sections: StorefrontSection[],
): StorefrontPageContent {
    return {
        schemaVersion: 1,
        title,
        sections,
    };
}

function homeSections(
    blocks: Record<string, unknown>[],
): StorefrontSection[] {
    const pageTypes = new Set([
        "Hero",
        "CategoryShowcase",
        "ProductCollection",
        "EditorialBanner",
        "BrandStory",
        "StoreBenefits",
        "Testimonials",
        "Newsletter",
    ]);

    return blocks
        .filter(
            (candidate) =>
                typeof candidate.type === "string" &&
                pageTypes.has(candidate.type),
        )
        .map(
            (candidate) =>
                candidate as unknown as StorefrontSection,
        );
}

function aboutPage(
    layoutPreset: StorefrontLayoutPreset | null,
): StorefrontPageContent {
    if (layoutPreset === "BrandFocused") {
        return page("About", [
            block("Hero", "about-hero", {
                eyebrow: "The story behind the store",
                title: "Objects with meaning, selected with intention.",
                description:
                    "Introduce the people, point of view and standards behind your collection through a cinematic editorial opening.",
                primaryButtonText: "Explore the collection",
                primaryButtonLink: "/products",
                secondaryButtonText: "Contact our team",
                secondaryButtonLink: "/contact",
                imageUrl:
                    "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1800&q=86",
                imageAlt: "Creative studio and workspace",
                badgeText: "Independent by design",
                variant: "full-image",
            }),
            block("BrandStory", "about-story", {
                eyebrow: "Our point of view",
                title: "A collection shaped by character, usefulness and lasting appeal.",
                description:
                    "Use this section to tell customers where the business began, how you choose products and what you want every order to feel like.",
                statOneValue: "01",
                statOneLabel: "Considered selection",
                statTwoValue: "02",
                statTwoLabel: "Personal service",
                imageUrl:
                    "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1600&q=86",
                imageAlt: "Editorial business interior",
            }),
            block("EditorialBanner", "about-editorial", {
                eyebrow: "What we believe",
                title: "Buy fewer things. Choose better ones.",
                description:
                    "A strong brand page should explain the principles that guide the assortment and the experience around it.",
                buttonText: "Shop our favourites",
                buttonLink: "/products",
                imageUrl:
                    "https://images.unsplash.com/photo-1449247709967-d4461a6a6103?auto=format&fit=crop&w=1600&q=86",
                imageAlt: "Minimal design studio",
                imagePosition: "right",
            }),
            block("Testimonials", "about-testimonials", {
                eyebrow: "Customer perspective",
                title: "A store people remember and return to.",
                quoteOne:
                    "The selection feels personal rather than endless.",
                authorOne: "Amelia R.",
                quoteTwo:
                    "Every detail, from the website to delivery, feels considered.",
                authorTwo: "Jonas K.",
                quoteThree:
                    "It is easy to trust what they choose to sell.",
                authorThree: "Sofia M.",
            }),
        ] as unknown as StorefrontSection[]);
    }

    if (layoutPreset === "Minimal") {
        return page("About", [
            block("Hero", "about-hero", {
                eyebrow: "About",
                title: "Clear choices. Honest quality. Thoughtful service.",
                description:
                    "Tell customers what you value, why the store exists and how you decide what deserves a place in the collection.",
                primaryButtonText: "View the collection",
                primaryButtonLink: "/products",
                secondaryButtonText: "Contact us",
                secondaryButtonLink: "/contact",
                imageUrl:
                    "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1700&q=84",
                imageAlt: "Calm modern workspace",
                badgeText: "Simply considered",
                variant: "centered",
            }),
            block("BrandStory", "about-story", {
                eyebrow: "Our approach",
                title: "We keep the range focused so every product has a reason to be here.",
                description:
                    "Use this section for a concise introduction to your sourcing, service and long-term commitment to customers.",
                statOneValue: "01",
                statOneLabel: "Useful by design",
                statTwoValue: "02",
                statTwoLabel: "Chosen for quality",
                imageUrl:
                    "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1500&q=84",
                imageAlt: "Simple contemporary interior",
            }),
            block("StoreBenefits", "about-benefits", {
                title: "The essentials, handled well",
                secureCheckoutText: "Protected payments",
                deliveryText: "Reliable delivery",
                supportText: "Direct support",
                returnsText: "Clear returns",
            }),
        ] as unknown as StorefrontSection[]);
    }

    return page("About", [
        block("Hero", "about-hero", {
            eyebrow: "Why shop with us",
            title: "A better product experience starts with better decisions.",
            description:
                "Show customers how you select products, support purchases and make finding the right choice easier.",
            primaryButtonText: "Shop new arrivals",
            primaryButtonLink: "/products?sort=newest",
            secondaryButtonText: "Contact us",
            secondaryButtonLink: "/contact",
            imageUrl:
                "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1700&q=84",
            imageAlt: "Team working in a modern studio",
            badgeText: "Customer-first retail",
            variant: "split",
        }),
        block("CategoryShowcase", "about-categories", {
            title: "A collection built around real needs",
            description:
                "Use categories to show the areas your store understands best.",
            firstTitle: "Everyday essentials",
            firstImageUrl:
                "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1100&q=84",
            firstLink: "/products",
            secondTitle: "New arrivals",
            secondImageUrl:
                "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1100&q=84",
            secondLink: "/products?sort=newest",
            thirdTitle: "Customer favourites",
            thirdImageUrl:
                "https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=1100&q=84",
            thirdLink: "/products",
        }),
        block("BrandStory", "about-story", {
            eyebrow: "How we work",
            title: "Useful products, straightforward service and confidence after checkout.",
            description:
                "Explain how your business helps customers compare options, make informed choices and get support when they need it.",
            statOneValue: "01",
            statOneLabel: "Product expertise",
            statTwoValue: "02",
            statTwoLabel: "Reliable service",
            imageUrl:
                "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1500&q=84",
            imageAlt: "Modern business workspace",
        }),
        block("StoreBenefits", "about-benefits", {
            title: "Built around the customer",
            secureCheckoutText: "Protected checkout",
            deliveryText: "Tracked delivery",
            supportText: "Helpful support",
            returnsText: "Clear returns",
        }),
    ] as unknown as StorefrontSection[]);
}

function contactPage(
    layoutPreset: StorefrontLayoutPreset | null,
): StorefrontPageContent {
    if (layoutPreset === "BrandFocused") {
        return page("Contact", [
            block("Hero", "contact-hero", {
                eyebrow: "A conversation, not a ticket number",
                title: "Let us help you find the right piece.",
                description:
                    "Invite customers to ask about products, sourcing, delivery or an existing order through a warm editorial contact experience.",
                primaryButtonText: "Email our studio",
                primaryButtonLink: "mailto:hello@example.com",
                secondaryButtonText: "Explore the collection",
                secondaryButtonLink: "/products",
                imageUrl:
                    "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1800&q=86",
                imageAlt: "Team collaborating in a studio",
                badgeText: "Personal support",
                variant: "full-image",
            }),
            block("EditorialBanner", "contact-editorial", {
                eyebrow: "Visit or write",
                title: "Questions deserve thoughtful answers.",
                description:
                    "Use the contact details below for product guidance, order support, partnerships or press enquiries.",
                buttonText: "Browse before you write",
                buttonLink: "/products",
                imageUrl:
                    "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=84",
                imageAlt: "Welcoming office reception",
                imagePosition: "left",
            }),
            block("Newsletter", "contact-newsletter", {
                eyebrow: "Stay close",
                title: "Stories, launches and selected offers.",
                description:
                    "Give customers another way to stay connected with the brand.",
                buttonText: "Join the list",
                placeholder: "Email address",
            }),
        ] as unknown as StorefrontSection[]);
    }

    if (layoutPreset === "Minimal") {
        return page("Contact", [
            block("Hero", "contact-hero", {
                eyebrow: "Contact",
                title: "How can we help?",
                description:
                    "Keep support simple with clear contact information, response expectations and a focused form.",
                primaryButtonText: "Email us",
                primaryButtonLink: "mailto:hello@example.com",
                secondaryButtonText: "View products",
                secondaryButtonLink: "/products",
                imageUrl:
                    "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1700&q=82",
                imageAlt: "Quiet modern office",
                badgeText: "Direct support",
                variant: "centered",
            }),
            block("StoreBenefits", "contact-benefits", {
                title: "Clear support, without friction",
                secureCheckoutText: "Secure communication",
                deliveryText: "Order assistance",
                supportText: "Human replies",
                returnsText: "Returns guidance",
            }),
        ] as unknown as StorefrontSection[]);
    }

    return page("Contact", [
        block("Hero", "contact-hero", {
            eyebrow: "Customer support",
            title: "Questions about a product or an order?",
            description:
                "Make it easy for customers to get product advice, delivery updates and after-sales support.",
            primaryButtonText: "Email our team",
            primaryButtonLink: "mailto:hello@example.com",
            secondaryButtonText: "Browse products",
            secondaryButtonLink: "/products",
            imageUrl:
                "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1700&q=84",
            imageAlt: "Customer support team",
            badgeText: "We are here to help",
            variant: "split",
        }),
        block("StoreBenefits", "contact-benefits", {
            title: "Support throughout the order",
            secureCheckoutText: "Secure communication",
            deliveryText: "Tracking assistance",
            supportText: "Product guidance",
            returnsText: "Returns support",
        }),
        block("Newsletter", "contact-newsletter", {
            eyebrow: "Stay updated",
            title: "New products and useful updates, without the noise.",
            description:
                "Customers can join your list to hear about launches, restocks and selected offers.",
            buttonText: "Join the list",
            placeholder: "Email address",
        }),
    ] as unknown as StorefrontSection[]);
}

export function createPresetSiteContent(
    layoutPreset: StorefrontLayoutPreset | null,
    themePreset: StorefrontThemePreset | null,
    merchantName: string,
    merchantContact: MerchantStorefrontContact = {},
): StorefrontSiteContent {
    const blocks =
        layoutPreset === "BrandFocused"
            ? brandFocusedContent(merchantName)
            : layoutPreset === "Minimal"
              ? minimalContent(merchantName)
              : productFocusedContent(merchantName);

    const announcement = settingsOf(
        blocks,
        "AnnouncementBar",
        {
            text: "Complimentary delivery on selected orders",
            linkText: "Discover more",
            linkUrl: "/products",
            dismissible: true,
        },
    );

    const header = settingsOf(
        blocks,
        "Header",
        {
            logoText: merchantName,
            logoUrl: "",
            showSearch: true,
            showAccount: false,
            sticky: true,
            navStyle: "minimal",
        },
    );

    const footer = settingsOf(
        blocks,
        "Footer",
        {
            description:
                "A considered collection designed to make everyday choices feel exceptional.",
            showSocialLinks: false,
            copyrightText:
                `© ${new Date().getFullYear()} ${merchantName}. All rights reserved.`,
        },
    );

    return {
        schemaVersion: 1,
        layoutPreset,
        themePreset,
        themeSettings:
            createThemeSettingsFromPreset(
                themePreset,
            ) as unknown as Record<string, unknown>,
        branding: {
            storeName: merchantName,
            logoUrl: "",
            faviconUrl: "",
        },
        announcement,
        header: {
            ...header,
            logoUrl: header.logoUrl ?? "",
            navigation: [
                {
                    id: "products",
                    label: "Products",
                    path: "/products",
                },
                {
                    id: "about",
                    label: "About",
                    path: "/about",
                },
                {
                    id: "contact",
                    label: "Contact",
                    path: "/contact",
                },
            ],
        },
        footer: {
            ...footer,
            contactEmail: merchantContact.email ?? "",
            phoneNumber: merchantContact.phoneNumber ?? "",
            address: merchantContact.address ?? "",
            socialLinks: {
                instagram: "",
                twitter: "",
                linkedin: "",
            },
        },
        pages: {
            home: page(
                "Home",
                homeSections(blocks),
            ),
            about: aboutPage(layoutPreset),
            contact: contactPage(layoutPreset),
        },
        catalog:
            layoutPreset === "BrandFocused"
                ? {
                    heading:
                        "The collection, told through objects",
                    description:
                        "Explore signature pieces, new editions and considered essentials selected to work beautifully together.",
                    productsPerPage: 9,
                    columns: 3,
                    showCategoryFilters: true,
                    showPriceFilter: false,
                    showAvailabilityFilter: false,
                    showQuickAdd: false,
                    defaultSort: "newest",
                }
                : layoutPreset === "Minimal"
                  ? {
                      heading:
                          "A focused collection",
                      description:
                          "Fewer products, clearer choices and enduring quality.",
                      productsPerPage: 8,
                      columns: 3,
                      showCategoryFilters: true,
                      showPriceFilter: false,
                      showAvailabilityFilter: false,
                      showQuickAdd: false,
                      defaultSort: "name",
                  }
                  : {
                      heading:
                          "Find the right product faster",
                      description:
                          "Search, filter and compare the newest products and customer favourites.",
                      productsPerPage: 12,
                      columns: 4,
                      showCategoryFilters: true,
                      showPriceFilter: true,
                      showAvailabilityFilter: true,
                      showQuickAdd: true,
                      defaultSort: "newest",
                  },
        productPage:
            layoutPreset === "BrandFocused"
                ? {
                    showBreadcrumbs: false,
                    showStockStatus: true,
                    showRelatedProducts: true,
                    showBenefits: true,
                    galleryLayout: "stacked",
                }
                : layoutPreset === "Minimal"
                  ? {
                      showBreadcrumbs: true,
                      showStockStatus: false,
                      showRelatedProducts: true,
                      showBenefits: false,
                      galleryLayout: "stacked",
                  }
                  : {
                      showBreadcrumbs: true,
                      showStockStatus: true,
                      showRelatedProducts: true,
                      showBenefits: true,
                      galleryLayout: "grid",
                  },
        contact: {
            email: merchantContact.email ?? "",
            phone: "",
            address: "",
            openingHours: "Monday–Friday, 09:00–17:00",
            showContactForm: true,
            showMap: false,
        },
    };
}

function normalizeSection(
    value: unknown,
    index: number,
): StorefrontSection | null {
    if (!isRecord(value)) {
        return null;
    }

    const settings = isRecord(value.settings)
        ? value.settings
        : isRecord(value.props)
          ? value.props
          : {};

    const type =
        typeof value.type === "string"
            ? value.type
            : "";

    const allowed = new Set([
        "Hero",
        "CategoryShowcase",
        "ProductCollection",
        "EditorialBanner",
        "BrandStory",
        "StoreBenefits",
        "Testimonials",
        "Newsletter",
    ]);

    if (!allowed.has(type)) {
        if (type === "ImageText") {
            return block(
                "EditorialBanner",
                typeof value.id === "string"
                    ? value.id
                    : `editorial-${index}`,
                {
                    eyebrow: "Our story",
                    title:
                        settings.title ??
                        "What makes us different",
                    description:
                        settings.description ?? "",
                    buttonText: "Learn more",
                    buttonLink: "/about",
                    imageUrl:
                        settings.imageUrl ?? "",
                    imageAlt: "Brand story",
                    imagePosition:
                        settings.imagePosition === "right"
                            ? "right"
                            : "left",
                },
            ) as unknown as StorefrontSection;
        }

        return null;
    }

    return {
        id:
            typeof value.id === "string"
                ? value.id
                : typeof settings.id === "string"
                  ? settings.id
                  : `${type}-${index}`,
        type,
        enabled:
            typeof value.enabled === "boolean"
                ? value.enabled
                : true,
        settings,
    } as unknown as StorefrontSection;
}

export function normalizePageContent(
    value: Record<string, unknown> | null,
    fallback: StorefrontPageContent,
): StorefrontPageContent {
    if (!value || Object.keys(value).length === 0) {
        return fallback;
    }

    const rawSections = Array.isArray(value.sections)
        ? value.sections
        : Array.isArray(value.content)
          ? value.content
          : [];

    const sections = rawSections
        .map(normalizeSection)
        .filter(
            (section): section is StorefrontSection =>
                section !== null,
        );

    return {
        schemaVersion: 1,
        title:
            typeof value.title === "string"
                ? value.title
                : fallback.title,
        sections:
            sections.length > 0
                ? sections
                : fallback.sections,
    };
}

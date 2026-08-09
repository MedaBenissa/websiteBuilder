import type {
    StorefrontLayoutPreset,
    StorefrontThemePreset,
} from "./storefrontApi";

export interface LayoutPresetOption {
    value: StorefrontLayoutPreset;
    name: string;
    eyebrow: string;
    description: string;
    features: string[];
    recommendedFor: string;
}

export interface ThemePresetOption {
    value: StorefrontThemePreset;
    name: string;
    family: string;
    description: string;
    mode: "light" | "dark";
    preview: {
        background: string;
        surface: string;
        primary: string;
        secondary: string;
        text: string;
        mutedText: string;
    };
}

export const layoutPresetOptions:
    LayoutPresetOption[] = [
        {
            value: "ProductFocused",
            name: "Product focused",
            eyebrow: "Sell immediately",
            description:
                "Puts collections, new arrivals and quick-add product cards at the centre of the experience.",
            features: [
                "Conversion-led hero",
                "Category discovery",
                "Quick-add products",
            ],
            recommendedFor:
                "Fashion, electronics, beauty and general retail",
        },
        {
            value: "BrandFocused",
            name: "Brand focused",
            eyebrow: "Tell your story",
            description:
                "Combines cinematic imagery, brand storytelling and editorial product presentation.",
            features: [
                "Immersive hero",
                "Editorial story blocks",
                "Premium social proof",
            ],
            recommendedFor:
                "Luxury, lifestyle, handmade and premium brands",
        },
        {
            value: "Minimal",
            name: "Minimal",
            eyebrow: "Quiet confidence",
            description:
                "A refined, spacious storefront with strong typography and a carefully selected product range.",
            features: [
                "Elegant whitespace",
                "Focused product grid",
                "Fast navigation",
            ],
            recommendedFor:
                "Design-led, boutique and small-catalogue stores",
        },
    ];

export const themePresetOptions:
    ThemePresetOption[] = [
        {
            value: "ModernLight",
            name: "Modern light",
            family: "Modern",
            description:
                "Bright, polished and versatile with Smart Masar navy and amber accents.",
            mode: "light",
            preview: {
                background: "#F4F6F7",
                surface: "#FFFFFF",
                primary: "#D98A16",
                secondary: "#0B1F33",
                text: "#0B1F33",
                mutedText: "#5C6773",
            },
        },
        {
            value: "ModernDark",
            name: "Modern dark",
            family: "Modern",
            description:
                "Deep navy surfaces, amber actions and clear operational contrast.",
            mode: "dark",
            preview: {
                background: "#07131F",
                surface: "#0B1F33",
                primary: "#D98A16",
                secondary: "#F6C36E",
                text: "#F8FAFC",
                mutedText: "#9AA5B1",
            },
        },
        {
            value: "MinimalLight",
            name: "Minimal light",
            family: "Minimal",
            description:
                "Restrained monochrome styling with sharp typography and generous space.",
            mode: "light",
            preview: {
                background: "#FAFAF8",
                surface: "#FFFFFF",
                primary: "#111111",
                secondary: "#777777",
                text: "#111111",
                mutedText: "#71717A",
            },
        },
        {
            value: "MinimalDark",
            name: "Minimal dark",
            family: "Minimal",
            description:
                "A gallery-like dark theme with subtle borders and clean product imagery.",
            mode: "dark",
            preview: {
                background: "#0A0A0A",
                surface: "#151515",
                primary: "#F5F5F5",
                secondary: "#A3A3A3",
                text: "#FAFAFA",
                mutedText: "#A1A1AA",
            },
        },
        {
            value: "LuxuryLight",
            name: "Luxury light",
            family: "Luxury",
            description:
                "Warm ivory, editorial serif type and restrained champagne-gold details.",
            mode: "light",
            preview: {
                background: "#F7F3EC",
                surface: "#FFFDF9",
                primary: "#A47B3C",
                secondary: "#44382B",
                text: "#261F18",
                mutedText: "#7A6F63",
            },
        },
        {
            value: "LuxuryDark",
            name: "Luxury dark",
            family: "Luxury",
            description:
                "Deep espresso surfaces, elegant typography and muted gold highlights.",
            mode: "dark",
            preview: {
                background: "#0B0907",
                surface: "#18130F",
                primary: "#C8A56A",
                secondary: "#756047",
                text: "#FBF7EF",
                mutedText: "#B6AA9A",
            },
        },
        {
            value: "BoldLight",
            name: "Bold light",
            family: "Bold",
            description:
                "Confident typography, energetic red accents and graphic card layouts.",
            mode: "light",
            preview: {
                background: "#F7F7F3",
                surface: "#FFFFFF",
                primary: "#E11D48",
                secondary: "#F59E0B",
                text: "#101010",
                mutedText: "#60646C",
            },
        },
        {
            value: "BoldDark",
            name: "Bold dark",
            family: "Bold",
            description:
                "A vivid nightlife-inspired look with bright rose accents and heavy type.",
            mode: "dark",
            preview: {
                background: "#09090B",
                surface: "#18181B",
                primary: "#FB356D",
                secondary: "#FACC15",
                text: "#FAFAFA",
                mutedText: "#A1A1AA",
            },
        },
        {
            value: "FriendlyLight",
            name: "Friendly light",
            family: "Friendly",
            description:
                "Soft shapes, warm orange colour and an approachable retail personality.",
            mode: "light",
            preview: {
                background: "#FFF7ED",
                surface: "#FFFFFF",
                primary: "#F97316",
                secondary: "#0EA5E9",
                text: "#1F2937",
                mutedText: "#6B7280",
            },
        },
        {
            value: "FriendlyDark",
            name: "Friendly dark",
            family: "Friendly",
            description:
                "Rounded, playful components with warm highlights on rich navy surfaces.",
            mode: "dark",
            preview: {
                background: "#0F172A",
                surface: "#1E293B",
                primary: "#FB923C",
                secondary: "#38BDF8",
                text: "#F8FAFC",
                mutedText: "#94A3B8",
            },
        },
    ];

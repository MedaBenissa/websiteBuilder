import type {
    CSSProperties,
} from "react";

import type {
    StorefrontThemePreset,
} from "../services/storefrontApi";

import {
    themePresetOptions,
} from "../services/storefrontPresets";

export interface StorefrontThemeSettings {
    mode: "light" | "dark";
    colors: {
        background: string;
        surface: string;
        elevated: string;
        primary: string;
        primaryContrast: string;
        secondary: string;
        text: string;
        mutedText: string;
        border: string;
        success: string;
    };
    typography: {
        headingFont: string;
        bodyFont: string;
        headingWeight: number;
    };
    layout: {
        contentWidth: string;
        borderRadius: string;
        sectionSpacing: string;
    };
    effects: {
        shadow: string;
        glow: string;
    };
}

const fallbackPreset: StorefrontThemePreset =
    "ModernLight";

const legacyModernPresetValues: Partial<
    Record<
        StorefrontThemePreset,
        Record<string, readonly string[]>
    >
> = {
    ModernLight: {
        background: ["#F6F7FB"],
        primary: ["#6D4AFF"],
        primaryContrast: ["#FFFFFF"],
        secondary: ["#22C55E"],
        text: ["#111827"],
        mutedText: ["#667085"],
        glow: ["#6D4AFF30"],
    },
    ModernDark: {
        background: ["#080A10"],
        surface: ["#121620"],
        primary: ["#8B6CFF"],
        primaryContrast: ["#09090B"],
        secondary: ["#34D399"],
        mutedText: ["#98A2B3"],
        glow: ["#8B6CFF30"],
    },
};

function asRecord(
    value: unknown,
): Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    )
        ? value as Record<string, unknown>
        : {};
}

function asString(
    value: unknown,
    fallback: string,
): string {
    return typeof value === "string" &&
        value.trim().length > 0
        ? value
        : fallback;
}

function asNumber(
    value: unknown,
    fallback: number,
): number {
    return typeof value === "number" &&
        Number.isFinite(value)
        ? value
        : fallback;
}

function useCurrentModernDefault(
    value: unknown,
    fallback: string,
    preset: StorefrontThemePreset | null,
    property: string,
): string {
    const resolved = asString(value, fallback);
    const legacyValues = preset
        ? legacyModernPresetValues[preset]?.[property]
        : undefined;

    return legacyValues?.some(
        (legacyValue) =>
            legacyValue.toLowerCase() ===
            resolved.toLowerCase(),
    )
        ? fallback
        : resolved;
}

export function createThemeSettingsFromPreset(
    preset: StorefrontThemePreset | null,
): StorefrontThemeSettings {
    const selected =
        themePresetOptions.find(
            (option) =>
                option.value ===
                (preset ?? fallbackPreset),
        ) ?? themePresetOptions[0];

    const luxury =
        selected.family === "Luxury";
    const friendly =
        selected.family === "Friendly";
    const bold =
        selected.family === "Bold";
    const minimal =
        selected.family === "Minimal";

    return {
        mode: selected.mode,
        colors: {
            background:
                selected.preview.background,
            surface:
                selected.preview.surface,
            elevated:
                selected.mode === "dark"
                    ? "rgba(255,255,255,0.075)"
                    : "rgba(255,255,255,0.86)",
            primary:
                selected.preview.primary,
            primaryContrast:
                selected.value === "ModernLight" ||
                selected.value === "ModernDark"
                    ? "#0B1F33"
                    : selected.mode === "dark"
                      ? "#09090B"
                      : "#FFFFFF",
            secondary:
                selected.preview.secondary,
            text:
                selected.preview.text,
            mutedText:
                selected.preview.mutedText,
            border:
                selected.mode === "dark"
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(16,24,40,0.10)",
            success: "#22C55E",
        },
        typography: {
            headingFont:
                luxury
                    ? "'Playfair Display', Georgia, serif"
                    : bold || friendly
                      ? "'Poppins', Inter, sans-serif"
                      : "Inter, ui-sans-serif, system-ui, sans-serif",
            bodyFont:
                "Inter, ui-sans-serif, system-ui, sans-serif",
            headingWeight:
                luxury
                    ? 600
                    : minimal
                      ? 600
                      : bold
                        ? 800
                        : 750,
        },
        layout: {
            contentWidth: "1280px",
            borderRadius:
                minimal
                    ? "10px"
                    : luxury
                      ? "14px"
                      : friendly
                        ? "28px"
                        : bold
                          ? "8px"
                          : "20px",
            sectionSpacing:
                luxury || minimal
                    ? "108px"
                    : "88px",
        },
        effects: {
            shadow:
                selected.mode === "dark"
                    ? "0 28px 80px rgba(0,0,0,0.42)"
                    : "0 28px 80px rgba(16,24,40,0.13)",
            glow:
                `${selected.preview.primary}30`,
        },
    };
}

export function normalizeThemeSettings(
    value: Record<string, unknown> | null,
    preset: StorefrontThemePreset | null,
): StorefrontThemeSettings {
    const defaults =
        createThemeSettingsFromPreset(preset);

    if (!value || Object.keys(value).length === 0) {
        return defaults;
    }

    const colors = asRecord(value.colors);
    const typography =
        asRecord(value.typography);
    const layout = asRecord(value.layout);
    const effects = asRecord(value.effects);

    return {
        mode:
            value.mode === "dark"
                ? "dark"
                : value.mode === "light"
                  ? "light"
                  : defaults.mode,
        colors: {
            background: asString(
                useCurrentModernDefault(
                    colors.background,
                    defaults.colors.background,
                    preset,
                    "background",
                ),
                defaults.colors.background,
            ),
            surface: asString(
                useCurrentModernDefault(
                    colors.surface,
                    defaults.colors.surface,
                    preset,
                    "surface",
                ),
                defaults.colors.surface,
            ),
            elevated: asString(
                colors.elevated,
                defaults.colors.elevated,
            ),
            primary: asString(
                useCurrentModernDefault(
                    colors.primary,
                    defaults.colors.primary,
                    preset,
                    "primary",
                ),
                defaults.colors.primary,
            ),
            primaryContrast: asString(
                useCurrentModernDefault(
                    colors.primaryContrast,
                    defaults.colors.primaryContrast,
                    preset,
                    "primaryContrast",
                ),
                defaults.colors.primaryContrast,
            ),
            secondary: asString(
                useCurrentModernDefault(
                    colors.secondary,
                    defaults.colors.secondary,
                    preset,
                    "secondary",
                ),
                defaults.colors.secondary,
            ),
            text: asString(
                useCurrentModernDefault(
                    colors.text,
                    defaults.colors.text,
                    preset,
                    "text",
                ),
                defaults.colors.text,
            ),
            mutedText: asString(
                useCurrentModernDefault(
                    colors.mutedText,
                    defaults.colors.mutedText,
                    preset,
                    "mutedText",
                ),
                defaults.colors.mutedText,
            ),
            border: asString(
                colors.border,
                defaults.colors.border,
            ),
            success: asString(
                colors.success,
                defaults.colors.success,
            ),
        },
        typography: {
            headingFont: asString(
                typography.headingFont,
                defaults.typography.headingFont,
            ),
            bodyFont: asString(
                typography.bodyFont,
                defaults.typography.bodyFont,
            ),
            headingWeight: asNumber(
                typography.headingWeight,
                defaults.typography.headingWeight,
            ),
        },
        layout: {
            contentWidth: asString(
                layout.contentWidth,
                defaults.layout.contentWidth,
            ),
            borderRadius: asString(
                layout.borderRadius,
                defaults.layout.borderRadius,
            ),
            sectionSpacing: asString(
                layout.sectionSpacing,
                defaults.layout.sectionSpacing,
            ),
        },
        effects: {
            shadow: asString(
                effects.shadow,
                defaults.effects.shadow,
            ),
            glow: asString(
                useCurrentModernDefault(
                    effects.glow,
                    defaults.effects.glow,
                    preset,
                    "glow",
                ),
                defaults.effects.glow,
            ),
        },
    };
}

export function themeToCssVariables(
    theme: StorefrontThemeSettings,
): CSSProperties {
    return {
        "--sf-bg": theme.colors.background,
        "--sf-surface": theme.colors.surface,
        "--sf-elevated": theme.colors.elevated,
        "--sf-primary": theme.colors.primary,
        "--sf-primary-contrast":
            theme.colors.primaryContrast,
        "--sf-secondary": theme.colors.secondary,
        "--sf-text": theme.colors.text,
        "--sf-muted": theme.colors.mutedText,
        "--sf-border": theme.colors.border,
        "--sf-success": theme.colors.success,
        "--sf-heading-font":
            theme.typography.headingFont,
        "--sf-body-font":
            theme.typography.bodyFont,
        "--sf-heading-weight":
            String(theme.typography.headingWeight),
        "--sf-width": theme.layout.contentWidth,
        "--sf-radius": theme.layout.borderRadius,
        "--sf-section-space":
            theme.layout.sectionSpacing,
        "--sf-shadow": theme.effects.shadow,
        "--sf-glow": theme.effects.glow,
    } as CSSProperties;
}

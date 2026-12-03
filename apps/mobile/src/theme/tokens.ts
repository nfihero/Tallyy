import { Platform, type TextStyle } from "react-native";

export interface ThemeColors {
  bgCanvas: string;
  bgSurface: string;
  bgSubtle: string;
  borderHairline: string;
  inkPrimary: string;
  inkSecondary: string;
  accentPrimary: string;
  accentDeep: string;
  accentTint: string;
  onAccent: string;
  onAccentMuted: string;
  statusProfit: string;
  statusProfitBg: string;
  statusWarningBg: string;
  statusWarningInk: string;
  statusDanger: string;
  statusInfoBg: string;
  statusInfoInk: string;
  appleButtonBg: string;
  appleButtonFg: string;
}

/**
 * Forest Craft Color System (from DESIGN.md).
 * Light mode tuned for outdoor job-site sunlight legibility;
 * Dark mode tuned as a first-class dusk / truck-cab surface.
 */
export const LIGHT_COLORS: ThemeColors = {
  bgCanvas: "#F4F7F5",
  bgSurface: "#FFFFFF",
  bgSubtle: "#EBF1EE",
  borderHairline: "#D7E2DC",
  inkPrimary: "#0D1F1C",
  inkSecondary: "#4A615C",
  accentPrimary: "#0F766E",
  accentDeep: "#0B4F4A",
  accentTint: "#E3F2EF",
  onAccent: "#FFFFFF",
  onAccentMuted: "#C7EAE4",
  statusProfit: "#047857",
  statusProfitBg: "#D1FAE5",
  statusWarningBg: "#FEF3C7",
  statusWarningInk: "#92400E",
  statusDanger: "#BE123C",
  statusInfoBg: "#CCFBF1",
  statusInfoInk: "#115E59",
  appleButtonBg: "#0D1F1C",
  appleButtonFg: "#FFFFFF"
};

export const DARK_COLORS: ThemeColors = {
  bgCanvas: "#091311",
  bgSurface: "#10201D",
  bgSubtle: "#162A26",
  borderHairline: "#1E3530",
  inkPrimary: "#ECFDF5",
  inkSecondary: "#9BB5AE",
  accentPrimary: "#14B8A6",
  accentDeep: "#0F766E",
  accentTint: "#133630",
  onAccent: "#042F2E",
  onAccentMuted: "#A7F3D0",
  statusProfit: "#34D399",
  statusProfitBg: "#064E3B",
  statusWarningBg: "#451A03",
  statusWarningInk: "#FDE68A",
  statusDanger: "#FB7185",
  statusInfoBg: "#134E4A",
  statusInfoInk: "#99F6E4",
  appleButtonBg: "#FFFFFF",
  appleButtonFg: "#091311"
};

/** Adaptive touch-target floor: 44pt iOS HIG / 48dp Android Material 3 */
export const TOUCH_MIN_HEIGHT = Platform.OS === "android" ? 48 : 44;

/** Tabular numerals enforced on every currency total, timer, and margin readout */
export const TABULAR_NUMS: TextStyle = {
  fontVariant: ["tabular-nums"]
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999
} as const;

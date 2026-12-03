import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAppStore } from "../state/AppStore";
import { SPACING } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";

/**
 * Subtle, non-intrusive worker-app banner strictly shown on Free tier only.
 * Never shown during 5-Day Trial, Paid Pro, Auth/Onboarding, or on Client Web Bills.
 */
export function FreeBannerSlot() {
  const { isProActive } = useAppStore();
  const { colors } = useTheme();
  const router = useRouter();

  if (isProActive) return null;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: colors.bgSubtle,
          borderTopColor: colors.borderHairline
        }
      ]}
    >
      <View style={styles.left}>
        <Text
          style={[
            styles.adBadge,
            { backgroundColor: colors.borderHairline, color: colors.inkPrimary }
          ]}
        >
          Ad
        </Text>
        <Text numberOfLines={1} style={[styles.copy, { color: colors.inkSecondary }]}>
          Pro Trade Supply — 10% off exterior fasteners
        </Text>
      </View>
      <Pressable onPress={() => router.replace("/(tabs)/account")} hitSlop={8}>
        <Text style={[styles.cta, { color: colors.accentPrimary }]}>Go Pro</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    gap: SPACING.sm
  },
  left: { flex: 1, flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  adBadge: {
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: "hidden"
  },
  copy: { flex: 1, fontSize: 12 },
  cta: { fontSize: 12, fontWeight: "800" }
});

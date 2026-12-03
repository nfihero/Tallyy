import { usePathname, useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { TOUCH_MIN_HEIGHT } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";

const TABS = [
  { key: "jobs", label: "Jobs", href: "/(tabs)" },
  { key: "clients", label: "Clients", href: "/(tabs)/clients" },
  { key: "account", label: "Account", href: "/(tabs)/account" }
] as const;

export function TopPageTabs() {
  const { colors } = useTheme();
  const pathname = usePathname();
  const router = useRouter();

  const isTabActive = (key: (typeof TABS)[number]["key"]) => {
    if (key === "jobs") {
      return pathname === "/" || pathname === "/(tabs)" || pathname.startsWith("/job");
    }
    return pathname.endsWith(`/${key}`);
  };

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.bgSurface,
          borderBottomColor: colors.borderHairline
        }
      ]}
    >
      {TABS.map((tab) => {
        const active = isTabActive(tab.key);
        return (
          <Pressable
            key={tab.key}
            onPress={() => router.replace(tab.href)}
            style={({ pressed }) => [
              styles.tab,
              {
                borderBottomColor: active ? colors.accentPrimary : "transparent",
                backgroundColor: active ? colors.accentTint : "transparent",
                opacity: pressed ? 0.7 : 1
              }
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  color: active ? colors.accentPrimary : colors.inkSecondary,
                  fontWeight: active ? "800" : "600"
                }
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    borderBottomWidth: 1
  },
  tab: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 2
  },
  label: {
    fontSize: 14
  }
});

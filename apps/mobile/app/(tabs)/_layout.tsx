import { Redirect, Slot } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FreeBannerSlot } from "../../src/components/FreeBannerSlot";
import { TopPageTabs } from "../../src/components/TopPageTabs";
import { useAppStore } from "../../src/state/AppStore";
import { useTheme } from "../../src/theme/useTheme";

export default function TabsShellLayout() {
  const { isAuthenticated } = useAppStore();
  const { colors } = useTheme();

  if (!isAuthenticated) {
    return <Redirect href="/auth" />;
  }

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safe, { backgroundColor: colors.bgSurface }]}
    >
      <TopPageTabs />
      <View style={[styles.body, { backgroundColor: colors.bgCanvas }]}>
        <Slot />
      </View>
      <FreeBannerSlot />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1 }
});

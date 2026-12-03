import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppStoreProvider } from "../src/state/AppStore";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="auth/index" />
          <Stack.Screen name="job/[id]" />
        </Stack>
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}

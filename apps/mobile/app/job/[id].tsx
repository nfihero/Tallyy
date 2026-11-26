import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function JobWorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<"stream" | "bill">("stream");

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>Job Workspace ({id})</Text>
      <View style={styles.segment}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "stream" && styles.tabActive]}
          onPress={() => setActiveTab("stream")}
        >
          <Text style={styles.tabLabel}>Stream</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "bill" && styles.tabActive]}
          onPress={() => setActiveTab("bill")}
        >
          <Text style={styles.tabLabel}>Live Bill</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <Text style={styles.placeholder}>
          {activeTab === "stream"
            ? "Capture receipts, work photos, voice notes, and resolve 1-tap AI clarification cards here."
            : "Live deterministic preview of the client bill powered by @tally/ledger."}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC", padding: 20 },
  heading: { fontSize: 20, fontWeight: "700", color: "#0F172A", marginBottom: 14 },
  segment: {
    flexDirection: "row",
    backgroundColor: "#E2E8F0",
    borderRadius: 10,
    padding: 4,
    marginBottom: 20
  },
  tab: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 8 },
  tabActive: { backgroundColor: "#FFFFFF" },
  tabLabel: { fontSize: 14, fontWeight: "600", color: "#0F172A" },
  body: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 16 },
  placeholder: { textAlign: "center", color: "#475569", lineHeight: 20 }
});

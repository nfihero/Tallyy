import { Link } from "expo-router";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function JobsDashboardScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Jobs</Text>
        <Text style={styles.subtitle}>Tap a job or snap a receipt to start billing</Text>
      </View>

      <Link href="/job/demo-miller-deck" asChild>
        <TouchableOpacity style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.jobTitle}>Miller Deck Repair</Text>
            <Text style={styles.amount}>$464.49</Text>
          </View>
          <Text style={styles.meta}>Sarah Miller · 1 Clarification Needed</Text>
        </TouchableOpacity>
      </Link>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC", padding: 20 },
  header: { marginBottom: 20 },
  title: { fontSize: 28, fontWeight: "700", color: "#0F172A" },
  subtitle: { fontSize: 14, color: "#64748B", marginTop: 4 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0"
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  jobTitle: { fontSize: 16, fontWeight: "600", color: "#0F172A" },
  amount: { fontSize: 16, fontWeight: "700", color: "#0F172A" },
  meta: { fontSize: 13, color: "#64748B", marginTop: 6 }
});

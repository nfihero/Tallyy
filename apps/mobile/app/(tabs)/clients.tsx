import { formatCents } from "@tally/ledger";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAppStore } from "../../src/state/AppStore";
import { RADIUS, SPACING, TABULAR_NUMS } from "../../src/theme/tokens";
import { useTheme } from "../../src/theme/useTheme";

export default function ClientsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { clients, isProActive } = useAppStore();

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View>
        <Text style={[styles.title, { color: colors.inkPrimary }]}>Clients</Text>
        <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
          Saved homeowners &amp; repeat jobs
        </Text>
      </View>

      <View style={styles.list}>
        {clients.map((client) => (
          <Pressable
            key={client.id}
            onPress={() => {
              if (client.activeJobId) router.push(`/job/${client.activeJobId}`);
            }}
            style={[
              styles.card,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
            ]}
          >
            <View style={styles.row}>
              <Text style={[styles.name, { color: colors.inkPrimary }]}>{client.name}</Text>
              <Text style={[styles.link, { color: colors.accentPrimary }]}>Open Job</Text>
            </View>
            <Text style={[styles.meta, { color: colors.inkSecondary }]}>
              {client.phone} · {client.address}
            </Text>

            {isProActive ? (
              <View style={[styles.proRow, { borderTopColor: colors.borderHairline }]}>
                <Text style={[styles.proLabel, { color: colors.inkSecondary }]}>
                  {client.jobCount} jobs · Lifetime billed
                </Text>
                <Text style={[styles.proVal, TABULAR_NUMS, { color: colors.inkPrimary }]}>
                  {formatCents(client.lifetimeBilledCents)}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ))}
      </View>

      {!isProActive ? (
        <Pressable
          onPress={() => router.replace("/(tabs)/account")}
          style={[styles.upsell, { backgroundColor: colors.accentTint }]}
        >
          <Text style={[styles.upsellText, { color: colors.accentDeep }]}>
            Pro unlocks client lifetime totals and 1-tap auto-fill for repeat jobs.
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: SPACING.lg, gap: SPACING.md },
  title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  subtitle: { fontSize: 13, marginTop: 2 },
  list: { gap: SPACING.md },
  card: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg, gap: 6 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 16, fontWeight: "700" },
  link: { fontSize: 13, fontWeight: "700" },
  meta: { fontSize: 13 },
  proRow: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between"
  },
  proLabel: { fontSize: 12 },
  proVal: { fontSize: 13, fontWeight: "800" },
  upsell: { borderRadius: RADIUS.md, padding: SPACING.md },
  upsellText: { fontSize: 12, fontWeight: "700", lineHeight: 18 }
});

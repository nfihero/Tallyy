import { formatCents } from "@tally/ledger";
import { useRouter } from "expo-router";
import React from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MarginBar } from "../../src/components/MarginBar";
import { useAppStore } from "../../src/state/AppStore";
import { RADIUS, SPACING, TABULAR_NUMS, TOUCH_MIN_HEIGHT } from "../../src/theme/tokens";
import { useTheme } from "../../src/theme/useTheme";

export default function JobsDashboardScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    profile,
    planTier,
    isProActive,
    trialDaysLeft,
    jobs,
    getJobTotals,
    monthlyMetrics,
    addMaterialEntry,
    addLaborEntry
  } = useAppStore();

  const primaryJobId = jobs[0]?.config.id;

  const handleSnapReceipt = () => {
    if (!primaryJobId) return;
    addMaterialEntry(primaryJobId, "Exterior Wood Sealant (1 Gallon)", 4250);
    Alert.alert("Receipt Parsed", "Added Exterior Wood Sealant ($42.50) to Miller Deck Repair.");
  };

  const handleBatchSnap = () => {
    if (!primaryJobId) return;
    addMaterialEntry(primaryJobId, "Exterior Wood Sealant (1 Gallon)", 4250);
    addMaterialEntry(primaryJobId, "Galvanized Lag Bolts (Box)", 1875);
    Alert.alert(
      "Batch Fast-Lane Complete",
      "Parsed 2 receipts in parallel and added both to Miller Deck Repair."
    );
  };

  const handleVoiceLog = () => {
    if (!primaryJobId) return;
    addLaborEntry(primaryJobId, "Helper labor — Jake (cleanup)", 2, 4500);
    Alert.alert("Voice Log Added", "Logged 2 hrs for Jake @ $45/hr (+$90.00).");
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: colors.inkPrimary }]}>Jobs</Text>
            <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
              {profile.businessName}
            </Text>
          </View>
        </View>

        {planTier === "trial" ? (
          <Pressable
            onPress={() => router.replace("/(tabs)/account")}
            style={[
              styles.trialStrip,
              { backgroundColor: colors.accentTint, borderColor: colors.borderHairline }
            ]}
          >
            <Text style={[styles.trialStripText, { color: colors.accentDeep }]}>
              5-Day Free Pro active · No card on file
            </Text>
            <Text style={[styles.trialStripLink, { color: colors.accentPrimary }]}>Details</Text>
          </Pressable>
        ) : null}

        {isProActive ? (
          <View style={[styles.cockpitCard, { backgroundColor: colors.accentDeep }]}>
            <View style={styles.cockpitTop}>
              <Text style={[styles.cockpitLabel, { color: colors.onAccentMuted }]}>
                Monthly Net Take-Home
              </Text>
              <Text style={[styles.cockpitMargin, TABULAR_NUMS, { color: colors.onAccent }]}>
                {monthlyMetrics.marginPct}% Overall Margin
              </Text>
            </View>
            <Text style={[styles.cockpitAmount, TABULAR_NUMS, { color: colors.onAccent }]}>
              {formatCents(monthlyMetrics.netTakeHomeCents)}
            </Text>
            <View style={styles.cockpitTrack}>
              <View
                style={[
                  styles.cockpitFill,
                  { width: `${Math.min(100, Math.max(0, monthlyMetrics.marginPct))}%` }
                ]}
              />
            </View>
            <View style={styles.cockpitBottom}>
              <Text style={[styles.cockpitMeta, TABULAR_NUMS, { color: colors.onAccentMuted }]}>
                Billed: {formatCents(monthlyMetrics.billedCents)}
              </Text>
              <Text style={[styles.cockpitMeta, TABULAR_NUMS, { color: colors.onAccentMuted }]}>
                Materials Cost: {formatCents(monthlyMetrics.materialsCostCents)}
              </Text>
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.freeSummary,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
            ]}
          >
            <View>
              <Text style={[styles.freeSummaryTitle, { color: colors.inkPrimary }]}>
                {jobs.length} Active Jobs
              </Text>
              <Text style={[styles.freeSummarySub, { color: colors.inkSecondary }]}>
                Single-scan receipts, voice logs &amp; billing unlocked
              </Text>
            </View>
            <Pressable
              onPress={() => router.replace("/(tabs)/account")}
              style={[styles.seeProBtn, { backgroundColor: colors.accentTint }]}
            >
              <Text style={[styles.seeProText, { color: colors.accentPrimary }]}>See Pro</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.jobList}>
          {jobs.map((job) => {
            const totals = getJobTotals(job.config.id);
            if (!totals) return null;
            const billed = Math.max(0, totals.subtotalCents - totals.discountCents);
            const marginPct =
              billed > 0 ? Math.round((totals.internalNetRevenueCents / billed) * 100) : 0;

            return (
              <Pressable
                key={job.config.id}
                onPress={() => router.push(`/job/${job.config.id}`)}
                style={[
                  styles.jobCard,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
                ]}
              >
                <View style={styles.jobTopRow}>
                  <Text
                    numberOfLines={1}
                    style={[styles.jobTitle, { color: colors.inkPrimary }]}
                  >
                    {job.config.title}
                  </Text>
                  <Text style={[styles.jobAmount, TABULAR_NUMS, { color: colors.inkPrimary }]}>
                    {formatCents(
                      job.config.status === "paid" ? totals.totalCents : totals.balanceDueCents
                    )}
                  </Text>
                </View>

                <View style={styles.jobMetaRow}>
                  <Text style={[styles.jobClient, { color: colors.inkSecondary }]}>
                    {job.config.clientName}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          job.config.status === "paid"
                            ? colors.statusProfitBg
                            : job.config.status === "sent"
                              ? colors.statusInfoBg
                              : colors.statusWarningBg
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        {
                          color:
                            job.config.status === "paid"
                              ? colors.statusProfit
                              : job.config.status === "sent"
                                ? colors.statusInfoInk
                                : colors.statusWarningInk
                        }
                      ]}
                    >
                      {job.statusNote}
                    </Text>
                  </View>
                </View>

                {isProActive ? (
                  <MarginBar
                    netCents={totals.internalNetRevenueCents}
                    costCents={totals.internalMaterialsCostCents}
                    marginPct={marginPct}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Persistent Capture Dock (Single Scan on Free, + Batch on Pro/Trial) */}
      <View
        style={[
          styles.captureDock,
          { backgroundColor: colors.bgSurface, borderTopColor: colors.borderHairline }
        ]}
      >
        <Pressable
          onPress={handleSnapReceipt}
          style={[styles.dockPrimary, { backgroundColor: colors.accentPrimary }]}
        >
          <Text style={[styles.dockPrimaryText, { color: colors.onAccent }]}>Snap Receipt</Text>
        </Pressable>

        <Pressable
          onPress={handleVoiceLog}
          style={[styles.dockSecondary, { backgroundColor: colors.accentTint }]}
        >
          <Text style={[styles.dockSecondaryText, { color: colors.accentPrimary }]}>Voice Log</Text>
        </Pressable>

        {isProActive ? (
          <Pressable
            onPress={handleBatchSnap}
            style={[styles.dockBatch, { backgroundColor: colors.accentDeep }]}
          >
            <Text style={[styles.dockBatchText, { color: colors.onAccent }]}>Batch</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xxl },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  subtitle: { fontSize: 13, marginTop: 2 },
  planPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill },
  planPillText: { fontSize: 12, fontWeight: "800" },
  trialStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    borderWidth: 1
  },
  trialStripText: { fontSize: 12, fontWeight: "700" },
  trialStripLink: { fontSize: 12, fontWeight: "800" },
  cockpitCard: { borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.sm },
  cockpitTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cockpitLabel: { fontSize: 12, fontWeight: "600" },
  cockpitMargin: { fontSize: 12, fontWeight: "800" },
  cockpitAmount: { fontSize: 28, fontWeight: "900", letterSpacing: -0.5 },
  cockpitTrack: {
    height: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: "rgba(255,255,255,0.22)",
    overflow: "hidden"
  },
  cockpitFill: { height: "100%", backgroundColor: "#6EE7B7", borderRadius: RADIUS.pill },
  cockpitBottom: { flexDirection: "row", justifyContent: "space-between" },
  cockpitMeta: { fontSize: 12, fontWeight: "600" },
  freeSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1
  },
  freeSummaryTitle: { fontSize: 14, fontWeight: "800" },
  freeSummarySub: { fontSize: 12, marginTop: 2 },
  seeProBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.md },
  seeProText: { fontSize: 12, fontWeight: "800" },
  jobList: { gap: SPACING.md },
  jobCard: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg },
  jobTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: SPACING.sm
  },
  jobTitle: { flex: 1, fontSize: 16, fontWeight: "700" },
  jobAmount: { fontSize: 16, fontWeight: "800" },
  jobMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6
  },
  jobClient: { fontSize: 13 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.pill },
  statusBadgeText: { fontSize: 12, fontWeight: "700" },
  captureDock: {
    flexDirection: "row",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderTopWidth: 1
  },
  dockPrimary: {
    flex: 1.2,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  dockPrimaryText: { fontSize: 13, fontWeight: "800" },
  dockSecondary: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  dockSecondaryText: { fontSize: 13, fontWeight: "800" },
  dockBatch: {
    minHeight: TOUCH_MIN_HEIGHT,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  dockBatchText: { fontSize: 13, fontWeight: "800" }
});

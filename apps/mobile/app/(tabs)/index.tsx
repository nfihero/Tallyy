import { formatCents } from "@tally/ledger";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { AppIcon } from "../../src/components/AppIcon";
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
    jobs,
    clients,
    createJob,
    getJobTotals,
    monthlyMetrics,
    addMaterialEntry,
    addLaborEntry
  } = useAppStore();

  const [showNewJob, setShowNewJob] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState("");
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");

  const primaryJobId = jobs[0]?.config.id;

  const handleCreateJob = () => {
    if (!newJobTitle.trim() || !newClientName.trim()) {
      Alert.alert("Missing Info", "Enter both a job title and client name.");
      return;
    }
    const createdId = createJob({
      title: newJobTitle,
      clientName: newClientName,
      clientPhone: newClientPhone
    });
    setNewJobTitle("");
    setNewClientName("");
    setNewClientPhone("");
    setShowNewJob(false);
    router.push(`/job/${createdId}`);
  };

  const handleSnapReceipt = () => {
    if (!primaryJobId) return;
    addMaterialEntry(primaryJobId, "Exterior Wood Sealant (1 Gallon)", 4250);
    Alert.alert("Receipt Parsed", "Added Exterior Wood Sealant ($42.50) to your top job.");
  };

  const handleBatchSnap = () => {
    if (!primaryJobId) return;
    addMaterialEntry(primaryJobId, "Exterior Wood Sealant (1 Gallon)", 4250);
    addMaterialEntry(primaryJobId, "Galvanized Lag Bolts (Box)", 1875);
    Alert.alert(
      "Batch Fast-Lane Complete",
      "Parsed 2 receipts in parallel and added both to your top job."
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
          <View style={styles.flex}>
            <Text style={[styles.title, { color: colors.inkPrimary }]}>Jobs</Text>
            <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
              {profile.businessName}
            </Text>
          </View>
          <Pressable
            onPress={() => setShowNewJob(true)}
            style={({ pressed }) => [
              styles.newJobBtn,
              { backgroundColor: colors.accentPrimary, opacity: pressed ? 0.85 : 1 }
            ]}
          >
            <AppIcon name="plus" size={14} color={colors.onAccent} />
            <Text style={[styles.newJobBtnText, { color: colors.onAccent }]}>New Job</Text>
          </Pressable>
        </View>

        {planTier === "trial" ? (
          <Pressable
            onPress={() => router.replace("/(tabs)/account")}
            style={[
              styles.trialStrip,
              { backgroundColor: colors.accentTint, borderColor: colors.borderHairline }
            ]}
          >
            <View style={styles.inlineRow}>
              <AppIcon name="spark" size={14} color={colors.accentPrimary} />
              <Text style={[styles.trialStripText, { color: colors.accentDeep }]}>
                5-Day Free Pro active · No card on file
              </Text>
            </View>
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
                style={({ pressed }) => [
                  styles.jobCard,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderHairline,
                    opacity: pressed ? 0.92 : 1
                  }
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

      {/* Persistent Capture Dock (Native SF Symbols / 1.75px SVGs) */}
      <View
        style={[
          styles.captureDock,
          { backgroundColor: colors.bgSurface, borderTopColor: colors.borderHairline }
        ]}
      >
        <Pressable
          onPress={handleSnapReceipt}
          style={({ pressed }) => [
            styles.dockPrimary,
            { backgroundColor: colors.accentPrimary, opacity: pressed ? 0.85 : 1 }
          ]}
        >
          <AppIcon name="camera" size={16} color={colors.onAccent} />
          <Text style={[styles.dockPrimaryText, { color: colors.onAccent }]}>Snap Receipt</Text>
        </Pressable>

        <Pressable
          onPress={handleVoiceLog}
          style={({ pressed }) => [
            styles.dockSecondary,
            { backgroundColor: colors.accentTint, opacity: pressed ? 0.8 : 1 }
          ]}
        >
          <AppIcon name="mic" size={16} color={colors.accentPrimary} />
          <Text style={[styles.dockSecondaryText, { color: colors.accentPrimary }]}>Voice Log</Text>
        </Pressable>

        {isProActive ? (
          <Pressable
            onPress={handleBatchSnap}
            style={({ pressed }) => [
              styles.dockBatch,
              { backgroundColor: colors.accentDeep, opacity: pressed ? 0.85 : 1 }
            ]}
          >
            <AppIcon name="layers" size={15} color={colors.onAccent} />
            <Text style={[styles.dockBatchText, { color: colors.onAccent }]}>Batch</Text>
          </Pressable>
        ) : null}
      </View>

      {/* + New Job Modal Sheet */}
      <Modal
        visible={showNewJob}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowNewJob(false)}
      >
        <KeyboardAvoidingView
          style={[styles.modalRoot, { backgroundColor: colors.bgCanvas }]}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View
            style={[
              styles.modalHeader,
              { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderHairline }
            ]}
          >
            <Pressable onPress={() => setShowNewJob(false)} hitSlop={8}>
              <Text style={[styles.modalCancel, { color: colors.inkSecondary }]}>Cancel</Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.inkPrimary }]}>New Job</Text>
            <Pressable onPress={handleCreateJob} hitSlop={8}>
              <Text style={[styles.modalSave, { color: colors.accentPrimary }]}>Create</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>Job Title</Text>
              <TextInput
                value={newJobTitle}
                onChangeText={setNewJobTitle}
                placeholder="e.g. Kitchen Faucet Replacement"
                placeholderTextColor={colors.inkSecondary}
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderHairline,
                    color: colors.inkPrimary
                  }
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                Pick Existing Client (or type below)
              </Text>
              <View style={styles.clientChipRow}>
                {clients.map((c) => {
                  const selected = newClientName.toLowerCase() === c.name.toLowerCase();
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => {
                        setNewClientName(c.name);
                        setNewClientPhone(c.phone);
                      }}
                      style={[
                        styles.clientChip,
                        {
                          backgroundColor: selected ? colors.accentPrimary : colors.bgSurface,
                          borderColor: selected ? colors.accentPrimary : colors.borderHairline
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.clientChipText,
                          { color: selected ? colors.onAccent : colors.inkPrimary }
                        ]}
                      >
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>Client Name</Text>
              <TextInput
                value={newClientName}
                onChangeText={setNewClientName}
                placeholder="e.g. Jordan Taylor"
                placeholderTextColor={colors.inkSecondary}
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderHairline,
                    color: colors.inkPrimary
                  }
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                Client Phone (Optional)
              </Text>
              <TextInput
                keyboardType="phone-pad"
                value={newClientPhone}
                onChangeText={setNewClientPhone}
                placeholder="(415) 555-0148"
                placeholderTextColor={colors.inkSecondary}
                style={[
                  styles.modalInput,
                  TABULAR_NUMS,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderHairline,
                    color: colors.inkPrimary
                  }
                ]}
              />
            </View>

            <Pressable
              onPress={handleCreateJob}
              style={[styles.modalSubmitBtn, { backgroundColor: colors.accentPrimary }]}
            >
              <Text style={[styles.modalSubmitText, { color: colors.onAccent }]}>
                Create Job &amp; Start Capturing
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xxl },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: SPACING.sm },
  title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  subtitle: { fontSize: 13, marginTop: 2 },
  newJobBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md
  },
  newJobBtnText: { fontSize: 13, fontWeight: "800" },
  inlineRow: { flexDirection: "row", alignItems: "center", gap: 6 },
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
    flex: 1.25,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  dockPrimaryText: { fontSize: 13, fontWeight: "800" },
  dockSecondary: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  dockSecondaryText: { fontSize: 13, fontWeight: "800" },
  dockBatch: {
    minHeight: TOUCH_MIN_HEIGHT,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5
  },
  dockBatchText: { fontSize: 13, fontWeight: "800" },
  modalRoot: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    borderBottomWidth: 1
  },
  modalCancel: { fontSize: 14, fontWeight: "600" },
  modalTitle: { fontSize: 16, fontWeight: "800" },
  modalSave: { fontSize: 14, fontWeight: "800" },
  modalBody: { padding: SPACING.lg, gap: SPACING.lg },
  fieldGroup: { gap: SPACING.sm },
  fieldLabel: { fontSize: 12, fontWeight: "700" },
  modalInput: {
    minHeight: TOUCH_MIN_HEIGHT + 2,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    fontSize: 15,
    fontWeight: "600"
  },
  clientChipRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  clientChip: {
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  clientChipText: { fontSize: 12, fontWeight: "700" },
  modalSubmitBtn: {
    minHeight: TOUCH_MIN_HEIGHT + 4,
    borderRadius: RADIUS.lg,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.sm
  },
  modalSubmitText: { fontSize: 15, fontWeight: "800" }
});

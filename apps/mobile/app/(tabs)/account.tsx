import type { TaxMode } from "@tally/ledger";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { HourlyRatePicker } from "../../src/components/HourlyRatePicker";
import { LicenseTokenInput } from "../../src/components/LicenseTokenInput";
import { useAppStore } from "../../src/state/AppStore";
import { RADIUS, SPACING, TOUCH_MIN_HEIGHT } from "../../src/theme/tokens";
import { useTheme } from "../../src/theme/useTheme";

type AccountSection = "overview" | "settings";

export default function AccountScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    profile,
    planTier,
    isProActive,
    trialDaysLeft,
    setPlanTier,
    updateProfile,
    setHourlyRate,
    addLicense,
    removeLicense,
    signOut,
    deleteAccount
  } = useAppStore();

  const [section, setSection] = useState<AccountSection>("overview");

  const initials = profile.businessName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const tradeDisplay =
    profile.trade === "Other" && profile.customTrade.trim()
      ? profile.customTrade.trim()
      : profile.trade;

  const handleSignOut = () => {
    signOut();
    router.replace("/auth");
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account Permanently?",
      "This permanently removes your Tally profile, local jobs, receipts, and business settings. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Account",
          style: "destructive",
          onPress: () => {
            deleteAccount();
            router.replace("/auth");
          }
        }
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      {/* Compact Profile Header */}
      <View
        style={[
          styles.profileCard,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
        ]}
      >
        <View style={[styles.avatar, { backgroundColor: colors.accentDeep }]}>
          <Text style={[styles.avatarText, { color: colors.onAccent }]}>{initials || "T"}</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.name, { color: colors.inkPrimary }]}>{profile.businessName}</Text>
          <Text style={[styles.meta, { color: colors.inkSecondary }]}>
            +1 {profile.phone} · {tradeDisplay}
          </Text>
        </View>
      </View>

      {/* Clean Unified Sub-Switch: Overview & Plan | Business Settings */}
      <View style={[styles.segmentBar, { backgroundColor: colors.bgSubtle }]}>
        {(
          [
            { id: "overview", label: "Plan & Account" },
            { id: "settings", label: "Business Settings" }
          ] as Array<{ id: AccountSection; label: string }>
        ).map((tab) => {
          const active = section === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setSection(tab.id)}
              style={[
                styles.segmentBtn,
                active && { backgroundColor: colors.bgSurface }
              ]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  { color: active ? colors.accentPrimary : colors.inkSecondary }
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {section === "overview" ? (
        <View style={styles.sectionStack}>
          {planTier === "trial" ? (
            <View style={[styles.planHero, { backgroundColor: colors.accentDeep }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.planTitle, { color: colors.onAccent }]}>
                  5-Day Free Pro Trial
                </Text>
                <View style={styles.badgeLight}>
                  <Text style={[styles.badgeLightText, { color: colors.onAccent }]}>
                    {trialDaysLeft} days left
                  </Text>
                </View>
              </View>
              <Text style={[styles.planCopy, { color: colors.onAccentMuted }]}>
                No credit card on file. Enjoy Branded Studio Bills, Batch multi-scan, Fast-Lane AI,
                and Per-Job Margins. When your trial ends, you automatically drop to Free—zero
                surprise charges and all your jobs stay unlocked.
              </Text>
              <View style={styles.btnRow}>
                <Pressable
                  onPress={() => setPlanTier("pro")}
                  style={[styles.whiteBtn, { backgroundColor: colors.onAccent }]}
                >
                  <Text style={[styles.whiteBtnText, { color: colors.accentDeep }]}>
                    Keep Pro ($4.99/mo)
                  </Text>
                </Pressable>
                <Pressable onPress={() => setPlanTier("free")} style={styles.ghostBtn}>
                  <Text style={[styles.ghostBtnText, { color: colors.onAccent }]}>
                    Preview Free
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : planTier === "pro" ? (
            <View style={[styles.planHero, { backgroundColor: colors.accentDeep }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.planTitle, { color: colors.onAccent }]}>Tally Pro Active</Text>
                <Text style={[styles.planPrice, { color: colors.onAccent }]}>$4.99/mo</Text>
              </View>
              <Text style={[styles.planCopy, { color: colors.onAccentMuted }]}>
                Zero ads, Branded Studio Bills, Batch multi-scan, Fast-Lane AI, Overall &amp;
                Per-Job Margins, and Tax CSV exports enabled.
              </Text>
              <View style={styles.btnRow}>
                <Pressable onPress={() => setPlanTier("trial")} style={styles.ghostBtn}>
                  <Text style={[styles.ghostBtnText, { color: colors.onAccent }]}>
                    Preview 5d Trial
                  </Text>
                </Pressable>
                <Pressable onPress={() => setPlanTier("free")} style={styles.ghostBtn}>
                  <Text style={[styles.ghostBtnText, { color: colors.onAccent }]}>
                    Preview Free
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.freeCard,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.freeTitle, { color: colors.inkPrimary }]}>
                  Free Utility Plan
                </Text>
                <Text style={[styles.freeStatus, { color: colors.inkSecondary }]}>Active</Text>
              </View>
              <Text style={[styles.freeCopy, { color: colors.inkSecondary }]}>
                Unlimited jobs, single-scan receipts, voice logs, multimodal Agent Chat, and Privacy
                Lock remain free forever.
              </Text>
              <View style={styles.btnRow}>
                <Pressable
                  onPress={() => setPlanTier("pro")}
                  style={[styles.upgradeBtn, { backgroundColor: colors.accentPrimary }]}
                >
                  <Text style={[styles.upgradeText, { color: colors.onAccent }]}>
                    Upgrade to Pro ($4.99/mo)
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setPlanTier("trial")}
                  style={[styles.trialBtn, { backgroundColor: colors.accentTint }]}
                >
                  <Text style={[styles.trialBtnText, { color: colors.accentPrimary }]}>
                    5d Trial
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          <View
            style={[
              styles.groupList,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
            ]}
          >
            <Pressable
              onPress={() => setSection("settings")}
              style={[styles.listRow, { borderBottomColor: colors.borderHairline }]}
            >
              <Text style={[styles.listLabel, { color: colors.inkPrimary }]}>
                Business Profile, Rates &amp; Payment Handles
              </Text>
              <Text style={[styles.listAction, { color: colors.accentPrimary }]}>Edit</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                Alert.alert(
                  isProActive ? "Tax CSV Exported" : "Pro Perk",
                  isProActive
                    ? "Generated 2026 Tax CSV summary for your accountant."
                    : "Pro Tax CSV exports are included in Pro ($4.99/mo)."
                )
              }
              style={[styles.listRow, { borderBottomColor: colors.borderHairline }]}
            >
              <Text style={[styles.listLabel, { color: colors.inkPrimary }]}>
                Export Pro Tax CSV
              </Text>
              <Text
                style={[
                  styles.listAction,
                  { color: isProActive ? colors.accentPrimary : colors.inkSecondary }
                ]}
              >
                {isProActive ? "Export" : "Pro"}
              </Text>
            </Pressable>

            <View style={[styles.listRow, { borderBottomColor: colors.borderHairline }]}>
              <Text style={[styles.listLabel, { color: colors.inkPrimary }]}>
                Offline Local Storage
              </Text>
              <Text style={[styles.listMeta, { color: colors.inkSecondary }]}>Synced · SQLite</Text>
            </View>

            <Pressable
              onPress={handleSignOut}
              style={[styles.listRow, { borderBottomColor: colors.borderHairline }]}
            >
              <Text style={[styles.listLabel, { color: colors.inkPrimary }]}>Sign Out</Text>
            </Pressable>

            <Pressable onPress={handleDeleteAccount} style={styles.listRowLast}>
              <Text style={[styles.signOutText, { color: colors.statusDanger }]}>
                Delete Account
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.sectionStack}>
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>
              Business Profile
            </Text>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.inkSecondary }]}>Business Name</Text>
              <TextInput
                value={profile.businessName}
                onChangeText={(txt) => updateProfile({ businessName: txt })}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.bgCanvas,
                    borderColor: colors.borderHairline,
                    color: colors.inkPrimary
                  }
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.inkSecondary }]}>
                Default Hourly Rate
              </Text>
              <HourlyRatePicker value={profile.hourlyDollars} onChange={setHourlyRate} />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.inkSecondary }]}>Licenses / Certs</Text>
              <LicenseTokenInput
                licenses={profile.licenses}
                onAdd={addLicense}
                onRemove={removeLicense}
              />
            </View>
          </View>

          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>
              Zero-Fee Payment Handles
            </Text>
            <Text style={[styles.helperCopy, { color: colors.inkSecondary }]}>
              Tally simply links to your external accounts. Verification stays between buyer and
              seller.
            </Text>

            {(
              [
                { key: "venmo", label: "Venmo", placeholder: "@handle" },
                { key: "zelle", label: "Zelle", placeholder: "email or phone" },
                { key: "cashApp", label: "Cash App", placeholder: "$cashtag" }
              ] as const
            ).map((row) => (
              <View key={row.key} style={styles.handleRow}>
                <Text style={[styles.handleLabel, { color: colors.accentPrimary }]}>
                  {row.label}
                </Text>
                <TextInput
                  value={profile[row.key]}
                  onChangeText={(txt) => updateProfile({ [row.key]: txt })}
                  placeholder={row.placeholder}
                  placeholderTextColor={colors.inkSecondary}
                  autoCapitalize="none"
                  style={[
                    styles.handleInput,
                    {
                      backgroundColor: colors.bgCanvas,
                      borderColor: colors.borderHairline,
                      color: colors.inkPrimary
                    }
                  ]}
                />
              </View>
            ))}
          </View>

          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>
              Default Tax Rule
            </Text>
            <View style={styles.taxRow}>
              {(
                [
                  { id: "materials_only", label: "Materials Only" },
                  { id: "materials_and_labor", label: "All Items" },
                  { id: "none", label: "No Tax" }
                ] as Array<{ id: TaxMode; label: string }>
              ).map((opt) => {
                const active = profile.defaultTaxMode === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => updateProfile({ defaultTaxMode: opt.id })}
                    style={[
                      styles.taxBtn,
                      {
                        backgroundColor: active ? colors.accentPrimary : colors.bgCanvas,
                        borderColor: active ? colors.accentPrimary : colors.borderHairline
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.taxLabel,
                        { color: active ? colors.onAccent : colors.inkPrimary }
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>
                Custom Thank-You Note
              </Text>
              <Text style={[styles.proBadge, { color: colors.accentPrimary }]}>
                {isProActive ? "Pro Active" : "Pro Perk"}
              </Text>
            </View>
            <TextInput
              editable={isProActive}
              multiline
              value={profile.footerNote}
              onChangeText={(txt) => updateProfile({ footerNote: txt })}
              placeholder="Optional note from your business (e.g. Thank you for your business!)"
              placeholderTextColor={colors.inkSecondary}
              style={[
                styles.noteInput,
                {
                  backgroundColor: colors.bgCanvas,
                  borderColor: colors.borderHairline,
                  color: colors.inkPrimary,
                  opacity: isProActive ? 1 : 0.5
                }
              ]}
            />
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xxl },
  sectionStack: { gap: SPACING.md },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  avatarText: { fontSize: 17, fontWeight: "900" },
  profileInfo: { flex: 1 },
  name: { fontSize: 16, fontWeight: "800" },
  meta: { fontSize: 13, marginTop: 2 },
  segmentBar: {
    flexDirection: "row",
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 4
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center"
  },
  segmentLabel: { fontSize: 13, fontWeight: "800" },
  planHero: { borderRadius: RADIUS.lg, padding: SPACING.lg, gap: SPACING.md },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  planTitle: { fontSize: 16, fontWeight: "800" },
  planPrice: { fontSize: 14, fontWeight: "800" },
  badgeLight: {
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill
  },
  badgeLightText: { fontSize: 12, fontWeight: "700" },
  planCopy: { fontSize: 13, lineHeight: 19 },
  btnRow: { flexDirection: "row", gap: SPACING.sm },
  whiteBtn: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.md
  },
  whiteBtnText: { fontSize: 13, fontWeight: "800" },
  ghostBtn: {
    minHeight: TOUCH_MIN_HEIGHT,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center"
  },
  ghostBtnText: { fontSize: 13, fontWeight: "700" },
  freeCard: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg, gap: SPACING.md },
  freeTitle: { fontSize: 16, fontWeight: "800" },
  freeStatus: { fontSize: 12, fontWeight: "700" },
  freeCopy: { fontSize: 13, lineHeight: 19 },
  upgradeBtn: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  upgradeText: { fontSize: 13, fontWeight: "800" },
  trialBtn: {
    minHeight: TOUCH_MIN_HEIGHT,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  trialBtnText: { fontSize: 13, fontWeight: "800" },
  groupList: { borderRadius: RADIUS.lg, borderWidth: 1, overflow: "hidden" },
  listRow: {
    minHeight: TOUCH_MIN_HEIGHT + 4,
    paddingHorizontal: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: SPACING.sm
  },
  listRowLast: {
    minHeight: TOUCH_MIN_HEIGHT + 4,
    paddingHorizontal: SPACING.lg,
    justifyContent: "center"
  },
  listLabel: { flex: 1, fontSize: 14, fontWeight: "600" },
  listAction: { fontSize: 13, fontWeight: "800" },
  listMeta: { fontSize: 13 },
  signOutText: { fontSize: 14, fontWeight: "800" },
  sectionCard: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg, gap: SPACING.md },
  sectionTitle: { fontSize: 15, fontWeight: "800" },
  helperCopy: { fontSize: 12, lineHeight: 17, marginTop: -6 },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: "700" },
  input: {
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    fontSize: 14,
    fontWeight: "600"
  },
  handleRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  handleLabel: { width: 68, fontSize: 13, fontWeight: "800" },
  handleInput: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT - 2,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    fontSize: 14,
    fontWeight: "600"
  },
  taxRow: { flexDirection: "row", gap: SPACING.sm },
  taxBtn: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  taxLabel: { fontSize: 12, fontWeight: "700" },
  proBadge: { fontSize: 12, fontWeight: "800" },
  noteInput: {
    minHeight: 72,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    fontSize: 13,
    textAlignVertical: "top"
  }
});

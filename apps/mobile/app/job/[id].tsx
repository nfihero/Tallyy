import { formatCents } from "@tally/ledger";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppStore } from "../../src/state/AppStore";
import { RADIUS, SPACING, TABULAR_NUMS, TOUCH_MIN_HEIGHT } from "../../src/theme/tokens";
import { useTheme } from "../../src/theme/useTheme";

type WorkspaceTab = "stream" | "agent" | "bill";

function formatTimer(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function JobWorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const {
    jobs,
    isProActive,
    chatByJobId,
    getJobTotals,
    setReceiptMarkup,
    setReceiptTransparentProof,
    toggleLineItemExcluded,
    addLaborEntry,
    sendAgentMessage
  } = useAppStore();

  const job = jobs.find((j) => j.config.id === id) ?? jobs[0];
  const jobId = job?.config.id ?? "";
  const totals = getJobTotals(jobId);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("stream");
  const [billMode, setBillMode] = useState<"client" | "profit">("client");
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [showAttachTray, setShowAttachTray] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const handle = setInterval(() => setTimerSeconds((prev) => prev + 1), 1000);
    return () => clearInterval(handle);
  }, [timerRunning]);

  if (!job || !totals) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
        <View style={styles.emptyWrap}>
          <Text style={[styles.jobTitle, { color: colors.inkPrimary }]}>Job not found</Text>
          <Pressable onPress={() => router.replace("/(tabs)")}>
            <Text style={[styles.backLink, { color: colors.accentPrimary }]}>← Back to Jobs</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const primaryReceipt = job.evidence[0];
  const chatMessages = chatByJobId[jobId] ?? [];
  const billed = Math.max(0, totals.subtotalCents - totals.discountCents);
  const marginPct = billed > 0 ? Math.round((totals.internalNetRevenueCents / billed) * 100) : 0;

  const handleLogTimer = () => {
    const hrs = Math.max(0.25, Math.round((timerSeconds / 3600) * 4) / 4);
    addLaborEntry(jobId, "On-site labor (Job Timer)", hrs);
    setTimerRunning(false);
    setTimerSeconds(0);
    Alert.alert("Timer Logged", `Added ${hrs} hrs to Labor.`);
  };

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    sendAgentMessage(jobId, chatInput);
    setChatInput("");
  };

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safe, { backgroundColor: colors.bgCanvas }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Top Job Header + Live Job Timer */}
        <View
          style={[
            styles.header,
            { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderHairline }
          ]}
        >
          <View style={styles.headerTopRow}>
            <View style={styles.flex}>
              <Pressable onPress={() => router.replace("/(tabs)")} hitSlop={8}>
                <Text style={[styles.backLink, { color: colors.accentPrimary }]}>← All Jobs</Text>
              </Pressable>
              <Text numberOfLines={1} style={[styles.jobTitle, { color: colors.inkPrimary }]}>
                {job.config.title}
              </Text>
              <Text style={[styles.jobSub, TABULAR_NUMS, { color: colors.inkSecondary }]}>
                {job.config.clientName} · Due {formatCents(totals.balanceDueCents)}
              </Text>
            </View>

            <Pressable
              onPress={() => setTimerRunning((r) => !r)}
              style={[
                styles.timerPill,
                {
                  backgroundColor: timerRunning ? colors.statusDanger : colors.bgSubtle,
                  borderColor: timerRunning ? colors.statusDanger : colors.borderHairline
                }
              ]}
            >
              <Text
                style={[
                  styles.timerText,
                  TABULAR_NUMS,
                  { color: timerRunning ? "#FFFFFF" : colors.inkPrimary }
                ]}
              >
                {timerRunning ? "Pause " : "Timer "}
                {formatTimer(timerSeconds)}
              </Text>
            </Pressable>
          </View>

          {timerSeconds > 0 ? (
            <Pressable
              onPress={handleLogTimer}
              style={[styles.logTimerBar, { backgroundColor: colors.accentTint }]}
            >
              <Text style={[styles.logTimerText, { color: colors.accentDeep }]}>
                Tap to log {formatTimer(timerSeconds)} to Labor
              </Text>
            </Pressable>
          ) : null}

          {/* 3-Tab Segmented Control: Stream | Agent | Bill */}
          <View style={[styles.segmentBar, { backgroundColor: colors.bgSubtle }]}>
            {(
              [
                { id: "stream", label: `Stream (${job.evidence.length})` },
                { id: "agent", label: "Agent" },
                { id: "bill", label: "Live Bill" }
              ] as Array<{ id: WorkspaceTab; label: string }>
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  style={[
                    styles.segmentBtn,
                    active && {
                      backgroundColor:
                        tab.id === "agent" ? colors.accentPrimary : colors.bgSurface
                    }
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      {
                        color: active
                          ? tab.id === "agent"
                            ? colors.onAccent
                            : colors.inkPrimary
                          : colors.inkSecondary
                      }
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Tab Body */}
        <ScrollView contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
          {activeTab === "stream" ? (
            <View style={styles.sectionGap}>
              {primaryReceipt ? (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={[styles.cardTitle, { color: colors.inkPrimary }]}>
                        {primaryReceipt.vendor ?? "Store Receipt"}
                      </Text>
                      <Text style={[styles.cardMeta, { color: colors.inkSecondary }]}>
                        Printed Total:{" "}
                        {formatCents(primaryReceipt.printedTotalCents ?? 0)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setActiveTab("agent")}
                      style={[styles.smallTintBtn, { backgroundColor: colors.accentTint }]}
                    >
                      <Text style={[styles.smallTintText, { color: colors.accentPrimary }]}>
                        Ask Agent
                      </Text>
                    </Pressable>
                  </View>

                  {/* Changeable Markup % + Transparent-by-Default Toggle */}
                  <View style={styles.markupSection}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.markupLabel, { color: colors.inkSecondary }]}>
                        Materials Markup Fee (Always Shown on Bill)
                      </Text>
                      <Text
                        style={[
                          styles.markupFeePreview,
                          TABULAR_NUMS,
                          { color: colors.accentPrimary }
                        ]}
                      >
                        +{formatCents(totals.materialsMarkupFeeCents)}
                      </Text>
                    </View>

                    <View style={styles.pctPresetRow}>
                      {[0, 10, 15, 20].map((pct) => {
                        const active = primaryReceipt.markupPct === pct;
                        return (
                          <Pressable
                            key={pct}
                            onPress={() => setReceiptMarkup(jobId, primaryReceipt.id, pct)}
                            style={[
                              styles.pctPresetBtn,
                              {
                                backgroundColor: active ? colors.accentPrimary : colors.bgCanvas,
                                borderColor: active ? colors.accentPrimary : colors.borderHairline
                              }
                            ]}
                          >
                            <Text
                              style={[
                                styles.pctPresetText,
                                TABULAR_NUMS,
                                { color: active ? colors.onAccent : colors.inkPrimary }
                              ]}
                            >
                              {pct}%
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <View style={styles.pctStepperRow}>
                      <Pressable
                        onPress={() =>
                          setReceiptMarkup(
                            jobId,
                            primaryReceipt.id,
                            Math.max(0, primaryReceipt.markupPct - 1)
                          )
                        }
                        style={[
                          styles.pctStepBtn,
                          { backgroundColor: colors.bgCanvas, borderColor: colors.borderHairline }
                        ]}
                      >
                        <Text style={[styles.pctStepSym, { color: colors.inkPrimary }]}>−</Text>
                      </Pressable>
                      <View
                        style={[
                          styles.pctInputShell,
                          { backgroundColor: colors.bgCanvas, borderColor: colors.borderHairline }
                        ]}
                      >
                        <TextInput
                          keyboardType="decimal-pad"
                          value={String(primaryReceipt.markupPct)}
                          onChangeText={(txt) => {
                            const cleaned = txt.replace(/[^0-9.]/g, "");
                            setReceiptMarkup(
                              jobId,
                              primaryReceipt.id,
                              cleaned ? Number(cleaned) : 0
                            );
                          }}
                          style={[styles.pctInput, TABULAR_NUMS, { color: colors.inkPrimary }]}
                        />
                        <Text style={[styles.pctSuffix, { color: colors.inkSecondary }]}>
                          % markup fee
                        </Text>
                      </View>
                      <Pressable
                        onPress={() =>
                          setReceiptMarkup(jobId, primaryReceipt.id, primaryReceipt.markupPct + 1)
                        }
                        style={[
                          styles.pctStepBtn,
                          { backgroundColor: colors.bgCanvas, borderColor: colors.borderHairline }
                        ]}
                      >
                        <Text style={[styles.pctStepSym, { color: colors.inkPrimary }]}>+</Text>
                      </Pressable>
                    </View>

                    <View style={styles.privacyRow}>
                      <Pressable
                        onPress={() => setReceiptTransparentProof(jobId, primaryReceipt.id, true)}
                        style={[
                          styles.modeBtn,
                          {
                            backgroundColor: !primaryReceipt.privacyLocked
                              ? colors.accentPrimary
                              : colors.bgCanvas,
                            borderColor: !primaryReceipt.privacyLocked
                              ? colors.accentPrimary
                              : colors.borderHairline
                          }
                        ]}
                      >
                        <Text
                          style={[
                            styles.modeBtnText,
                            {
                              color: !primaryReceipt.privacyLocked
                                ? colors.onAccent
                                : colors.inkPrimary
                            }
                          ]}
                        >
                          Transparent (Default)
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setReceiptTransparentProof(jobId, primaryReceipt.id, false)}
                        style={[
                          styles.modeBtn,
                          {
                            backgroundColor: primaryReceipt.privacyLocked
                              ? colors.accentPrimary
                              : colors.bgCanvas,
                            borderColor: primaryReceipt.privacyLocked
                              ? colors.accentPrimary
                              : colors.borderHairline
                          }
                        ]}
                      >
                        <Text
                          style={[
                            styles.modeBtnText,
                            {
                              color: primaryReceipt.privacyLocked
                                ? colors.onAccent
                                : colors.inkPrimary
                            }
                          ]}
                        >
                          Hide Store Slip
                        </Text>
                      </Pressable>
                    </View>

                    <View
                      style={[
                        styles.lockBanner,
                        {
                          backgroundColor: primaryReceipt.privacyLocked
                            ? colors.inkPrimary
                            : colors.accentTint
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.lockBannerText,
                          {
                            color: primaryReceipt.privacyLocked
                              ? colors.bgSurface
                              : colors.accentDeep
                          }
                        ]}
                      >
                        {primaryReceipt.privacyLocked
                          ? "Store receipt image hidden. Customers still see the Materials Markup Fee clearly itemized on the bill."
                          : "Transparent Mode: Items show exact receipt cost, store slip stays verifiable, and the Materials Markup Fee is clearly disclosed."}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.triageList}>
                    {job.lineItems
                      .filter((li) => li.evidenceId === primaryReceipt.id)
                      .map((li) => (
                        <Pressable
                          key={li.id}
                          onPress={() => toggleLineItemExcluded(jobId, li.id)}
                          style={[
                            styles.triageRow,
                            { borderTopColor: colors.borderHairline }
                          ]}
                        >
                          <View style={styles.flex}>
                            <Text
                              style={[
                                styles.triageDesc,
                                {
                                  color: li.excluded ? colors.inkSecondary : colors.inkPrimary,
                                  textDecorationLine: li.excluded ? "line-through" : "none"
                                }
                              ]}
                            >
                              {li.description}
                            </Text>
                            {li.rawDescription ? (
                              <Text style={[styles.rawSku, { color: colors.inkSecondary }]}>
                                {li.rawDescription}
                              </Text>
                            ) : null}
                          </View>
                          <Text
                            style={[
                              styles.triageStatus,
                              {
                                color: li.excluded ? colors.inkSecondary : colors.accentPrimary
                              }
                            ]}
                          >
                            {li.excluded ? "Excluded" : "Included"}
                          </Text>
                        </Pressable>
                      ))}
                  </View>
                </View>
              ) : (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
                  ]}
                >
                  <Text style={[styles.cardTitle, { color: colors.inkPrimary }]}>
                    No store receipts yet
                  </Text>
                  <Text style={[styles.cardMeta, { color: colors.inkSecondary }]}>
                    Switch to Agent to snap a receipt, record a voice memo, or add items cleanly.
                  </Text>
                </View>
              )}
            </View>
          ) : null}

          {activeTab === "agent" ? (
            <View style={styles.sectionGap}>
              <View style={styles.quickChipRow}>
                {[
                  "Apply 15% markup on Home Depot",
                  "Jake helped 2 hrs @ $45",
                  "Explain bill total"
                ].map((prompt) => (
                  <Pressable
                    key={prompt}
                    onPress={() => sendAgentMessage(jobId, prompt)}
                    style={[
                      styles.quickChip,
                      { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
                    ]}
                  >
                    <Text style={[styles.quickChipText, { color: colors.inkPrimary }]}>
                      {prompt}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {chatMessages.map((msg) => (
                <View
                  key={msg.id}
                  style={[
                    styles.bubble,
                    msg.role === "user"
                      ? [styles.userBubble, { backgroundColor: colors.accentPrimary }]
                      : [
                          styles.agentBubble,
                          { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
                        ]
                  ]}
                >
                  {msg.mediaTag ? (
                    <Text
                      style={[
                        styles.mediaTag,
                        { color: msg.role === "user" ? colors.onAccentMuted : colors.accentPrimary }
                      ]}
                    >
                      {msg.mediaTag}
                    </Text>
                  ) : null}
                  <Text
                    style={[
                      styles.bubbleText,
                      { color: msg.role === "user" ? colors.onAccent : colors.inkPrimary }
                    ]}
                  >
                    {msg.text}
                  </Text>
                  {msg.actionSummary ? (
                    <View style={[styles.actionChip, { backgroundColor: colors.accentTint }]}>
                      <Text style={[styles.actionChipText, { color: colors.accentDeep }]}>
                        Applied: {msg.actionSummary}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {activeTab === "bill" ? (
            <View style={styles.sectionGap}>
              <View style={styles.rowBetween}>
                <View style={styles.viewToggleRow}>
                  <Pressable
                    onPress={() => setBillMode("client")}
                    style={[
                      styles.smallModeBtn,
                      {
                        backgroundColor:
                          billMode === "client" ? colors.accentPrimary : colors.bgSurface,
                        borderColor: colors.borderHairline
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.smallModeText,
                        { color: billMode === "client" ? colors.onAccent : colors.inkPrimary }
                      ]}
                    >
                      Client View
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      if (!isProActive) {
                        Alert.alert("Pro Feature", "Profit View is included in Pro ($4.99/mo).");
                        return;
                      }
                      setBillMode("profit");
                    }}
                    style={[
                      styles.smallModeBtn,
                      {
                        backgroundColor:
                          billMode === "profit" ? colors.accentDeep : colors.bgSurface,
                        borderColor: colors.borderHairline
                      }
                    ]}
                  >
                    <Text
                      style={[
                        styles.smallModeText,
                        { color: billMode === "profit" ? colors.onAccent : colors.inkPrimary }
                      ]}
                    >
                      Profit View
                    </Text>
                  </Pressable>
                </View>
              </View>

              {billMode === "profit" && isProActive ? (
                <View style={[styles.profitBox, { backgroundColor: colors.accentDeep }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.profitLabel, { color: colors.onAccentMuted }]}>
                      Worker-Only Job Margin
                    </Text>
                    <Text style={[styles.profitPct, TABULAR_NUMS, { color: colors.onAccent }]}>
                      {marginPct}% Margin
                    </Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.profitMeta, { color: colors.onAccentMuted }]}>
                      Materials Cost
                    </Text>
                    <Text style={[styles.profitMeta, TABULAR_NUMS, { color: colors.onAccent }]}>
                      {formatCents(totals.internalMaterialsCostCents)}
                    </Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.profitMeta, { color: colors.onAccentMuted }]}>
                      Markup Profit
                    </Text>
                    <Text style={[styles.profitMeta, TABULAR_NUMS, { color: "#6EE7B7" }]}>
                      +{formatCents(totals.internalMarkupProfitCents)}
                    </Text>
                  </View>
                  <View style={styles.profitTotalRow}>
                    <Text style={[styles.profitTotalLabel, { color: colors.onAccent }]}>
                      Net Take-Home
                    </Text>
                    <Text style={[styles.profitTotalVal, TABULAR_NUMS, { color: colors.onAccent }]}>
                      {formatCents(totals.internalNetRevenueCents)}
                    </Text>
                  </View>
                </View>
              ) : null}

              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
                ]}
              >
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={[styles.cardMeta, { color: colors.inkSecondary }]}>
                      Balance Due
                    </Text>
                    <Text style={[styles.heroAmount, TABULAR_NUMS, { color: colors.inkPrimary }]}>
                      {formatCents(totals.balanceDueCents)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      Alert.alert("Share Link Ready", `tally.app/b/${job.config.id.slice(0, 8)}`)
                    }
                    style={[styles.shareBtn, { backgroundColor: colors.accentPrimary }]}
                  >
                    <Text style={[styles.shareBtnText, { color: colors.onAccent }]}>
                      Share Bill
                    </Text>
                  </Pressable>
                </View>

                <View style={[styles.summaryLines, { borderTopColor: colors.borderHairline }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.summaryLabel, { color: colors.inkSecondary }]}>Labor</Text>
                    <Text style={[styles.summaryVal, TABULAR_NUMS, { color: colors.inkPrimary }]}>
                      {formatCents(totals.laborSubtotalCents)}
                    </Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.summaryLabel, { color: colors.inkSecondary }]}>
                      Materials (Receipt Cost)
                    </Text>
                    <Text style={[styles.summaryVal, TABULAR_NUMS, { color: colors.inkPrimary }]}>
                      {formatCents(totals.materialsSubtotalCents)}
                    </Text>
                  </View>
                  {totals.materialsMarkupFeeCents > 0 ? (
                    <View style={styles.rowBetween}>
                      <Text style={[styles.summaryLabel, { color: colors.accentPrimary, fontWeight: "700" }]}>
                        Materials Markup Fee ({totals.effectiveMarkupPct}%)
                      </Text>
                      <Text
                        style={[
                          styles.summaryVal,
                          TABULAR_NUMS,
                          { color: colors.accentPrimary }
                        ]}
                      >
                        {formatCents(totals.materialsMarkupFeeCents)}
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.rowBetween}>
                    <Text style={[styles.summaryLabel, { color: colors.inkSecondary }]}>Tax</Text>
                    <Text style={[styles.summaryVal, TABULAR_NUMS, { color: colors.inkPrimary }]}>
                      {formatCents(totals.taxCents)}
                    </Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.summaryLabel, { color: colors.inkSecondary }]}>
                      Deposits Paid
                    </Text>
                    <Text style={[styles.summaryVal, TABULAR_NUMS, { color: colors.statusProfit }]}>
                      -{formatCents(totals.paidCents)}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.disclaimer, { color: colors.inkSecondary }]}>
                  Payment link disclaimer: Tally links to your external accounts and does not
                  process or verify payments; verification stays between buyer and seller.
                </Text>
              </View>
            </View>
          ) : null}
        </ScrollView>

        {/* Multimodal Agent Chat Bar (Camera + Mic + Text) */}
        {activeTab === "agent" ? (
          <View
            style={[
              styles.composerWrap,
              { backgroundColor: colors.bgSurface, borderTopColor: colors.borderHairline }
            ]}
          >
            {showAttachTray ? (
              <View style={[styles.tray, { borderBottomColor: colors.borderHairline }]}>
                <Pressable
                  onPress={() => {
                    setShowAttachTray(false);
                    sendAgentMessage(
                      jobId,
                      "Add this Lowe's wood sealant receipt",
                      "Receipt Photo · Lowe's"
                    );
                  }}
                  style={[styles.trayBtn, { backgroundColor: colors.accentPrimary }]}
                >
                  <Text style={[styles.trayBtnText, { color: colors.onAccent }]}>
                    Snap Receipt
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setShowAttachTray(false);
                    sendAgentMessage(
                      jobId,
                      "Attach completed deck photo for Sarah",
                      "Work Photo · After"
                    );
                  }}
                  style={[styles.trayBtn, { backgroundColor: colors.accentTint }]}
                >
                  <Text style={[styles.trayBtnText, { color: colors.accentPrimary }]}>
                    Work Photo
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {voiceListening ? (
              <View style={[styles.voiceStrip, { backgroundColor: colors.statusWarningBg }]}>
                <Text style={[styles.voiceLabel, { color: colors.statusWarningInk }]}>
                  Listening to voice note…
                </Text>
                <Pressable
                  onPress={() => {
                    setVoiceListening(false);
                    sendAgentMessage(
                      jobId,
                      "Jake helped 2 hours on cleanup at 45 an hour",
                      "Voice Note · 0:05"
                    );
                  }}
                  style={[styles.sendVoiceBtn, { backgroundColor: colors.statusDanger }]}
                >
                  <Text style={styles.sendVoiceText}>Send Voice</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.composerRow}>
              <Pressable
                onPress={() => {
                  setVoiceListening(false);
                  setShowAttachTray((v) => !v);
                }}
                style={[styles.mediaBtn, { backgroundColor: colors.accentTint }]}
              >
                <Text style={[styles.mediaBtnText, { color: colors.accentPrimary }]}>Cam</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setShowAttachTray(false);
                  setVoiceListening((v) => !v);
                }}
                style={[styles.mediaBtn, { backgroundColor: colors.accentTint }]}
              >
                <Text style={[styles.mediaBtnText, { color: colors.accentPrimary }]}>Mic</Text>
              </Pressable>

              <TextInput
                value={chatInput}
                onChangeText={setChatInput}
                onSubmitEditing={handleSendChat}
                placeholder="Type, snap, or speak…"
                placeholderTextColor={colors.inkSecondary}
                style={[
                  styles.chatInput,
                  {
                    backgroundColor: colors.bgCanvas,
                    borderColor: colors.borderHairline,
                    color: colors.inkPrimary
                  }
                ]}
              />

              <Pressable
                onPress={handleSendChat}
                style={[styles.sendBtn, { backgroundColor: colors.accentPrimary }]}
              >
                <Text style={[styles.sendBtnText, { color: colors.onAccent }]}>Send</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  emptyWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: SPACING.md },
  header: { padding: SPACING.lg, borderBottomWidth: 1, gap: SPACING.sm + 2 },
  headerTopRow: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm },
  backLink: { fontSize: 13, fontWeight: "700" },
  jobTitle: { fontSize: 19, fontWeight: "800", marginTop: 2 },
  jobSub: { fontSize: 12, marginTop: 2 },
  timerPill: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  timerText: { fontSize: 12, fontWeight: "800" },
  logTimerBar: {
    borderRadius: RADIUS.md,
    paddingVertical: 8,
    paddingHorizontal: SPACING.md,
    alignItems: "center"
  },
  logTimerText: { fontSize: 12, fontWeight: "800" },
  segmentBar: {
    flexDirection: "row",
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 4
  },
  segmentBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center"
  },
  segmentLabel: { fontSize: 12, fontWeight: "800" },
  bodyContent: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  sectionGap: { gap: SPACING.md },
  card: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg, gap: SPACING.md },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontSize: 16, fontWeight: "800" },
  cardMeta: { fontSize: 12, marginTop: 2 },
  smallTintBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.md },
  smallTintText: { fontSize: 12, fontWeight: "800" },
  markupSection: { gap: SPACING.sm },
  markupLabel: { fontSize: 12, fontWeight: "700" },
  markupFeePreview: { fontSize: 13, fontWeight: "800" },
  pctPresetRow: { flexDirection: "row", gap: SPACING.sm },
  pctPresetBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  pctPresetText: { fontSize: 12, fontWeight: "800" },
  pctStepperRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  pctStepBtn: {
    width: TOUCH_MIN_HEIGHT - 4,
    height: TOUCH_MIN_HEIGHT - 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  pctStepSym: { fontSize: 18, fontWeight: "700" },
  pctInputShell: {
    flex: 1,
    height: TOUCH_MIN_HEIGHT - 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    flexDirection: "row",
    alignItems: "center"
  },
  pctInput: { flex: 1, fontSize: 15, fontWeight: "800", paddingVertical: 0 },
  pctSuffix: { fontSize: 12, fontWeight: "600" },
  privacyRow: { flexDirection: "row", gap: SPACING.sm },
  modeBtn: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT - 2,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6
  },
  modeBtnText: { fontSize: 12, fontWeight: "800", textAlign: "center" },
  lockBanner: { borderRadius: RADIUS.md, padding: SPACING.sm + 2 },
  lockBannerText: { fontSize: 12, fontWeight: "600", lineHeight: 17 },
  triageList: { marginTop: 4 },
  triageRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: SPACING.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: SPACING.sm
  },
  triageDesc: { fontSize: 13, fontWeight: "700" },
  rawSku: { fontSize: 11, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace", marginTop: 2 },
  triageStatus: { fontSize: 12, fontWeight: "800" },
  quickChipRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1
  },
  quickChipText: { fontSize: 12, fontWeight: "700" },
  bubble: { maxWidth: "90%", borderRadius: RADIUS.lg, padding: SPACING.md, gap: 6 },
  userBubble: { alignSelf: "flex-end", borderBottomRightRadius: 4 },
  agentBubble: { alignSelf: "flex-start", borderWidth: 1, borderBottomLeftRadius: 4 },
  mediaTag: { fontSize: 11, fontWeight: "800" },
  bubbleText: { fontSize: 13, lineHeight: 19 },
  actionChip: { borderRadius: RADIUS.sm, paddingHorizontal: 10, paddingVertical: 6 },
  actionChipText: { fontSize: 12, fontWeight: "700" },
  viewToggleRow: { flexDirection: "row", gap: SPACING.sm },
  smallModeBtn: {
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  smallModeText: { fontSize: 12, fontWeight: "800" },
  profitBox: { borderRadius: RADIUS.lg, padding: SPACING.lg, gap: 6 },
  profitLabel: { fontSize: 12, fontWeight: "700" },
  profitPct: { fontSize: 12, fontWeight: "800" },
  profitMeta: { fontSize: 13, fontWeight: "600" },
  profitTotalRow: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.22)",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  profitTotalLabel: { fontSize: 15, fontWeight: "800" },
  profitTotalVal: { fontSize: 16, fontWeight: "900" },
  heroAmount: { fontSize: 28, fontWeight: "900", marginTop: 2 },
  shareBtn: {
    minHeight: TOUCH_MIN_HEIGHT,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  shareBtnText: { fontSize: 13, fontWeight: "800" },
  summaryLines: {
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8
  },
  summaryLabel: { fontSize: 13 },
  summaryVal: { fontSize: 13, fontWeight: "700" },
  disclaimer: { fontSize: 11, lineHeight: 16, marginTop: 4 },
  composerWrap: { borderTopWidth: 1 },
  tray: {
    flexDirection: "row",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  trayBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.md },
  trayBtnText: { fontSize: 12, fontWeight: "800" },
  voiceStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm
  },
  voiceLabel: { fontSize: 12, fontWeight: "800" },
  sendVoiceBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.md },
  sendVoiceText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  composerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: SPACING.sm + 2
  },
  mediaBtn: {
    width: TOUCH_MIN_HEIGHT,
    height: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  mediaBtnText: { fontSize: 12, fontWeight: "800" },
  chatInput: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    fontSize: 13
  },
  sendBtn: {
    minHeight: TOUCH_MIN_HEIGHT,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  sendBtnText: { fontSize: 13, fontWeight: "800" }
});

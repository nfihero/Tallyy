import {
  formatCents,
  type ComputedLineItem,
  type LineItem,
  type Payment
} from "@tally/ledger";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppIcon } from "../../src/components/AppIcon";
import { useAppStore } from "../../src/state/AppStore";
import { RADIUS, SPACING, TABULAR_NUMS, TOUCH_MIN_HEIGHT } from "../../src/theme/tokens";
import { useTheme } from "../../src/theme/useTheme";

type WorkspaceTab = "stream" | "agent" | "bill";

const SECTIONS: Array<{ id: LineItem["section"]; label: string }> = [
  { id: "labor", label: "Labor" },
  { id: "materials", label: "Materials" },
  { id: "other", label: "Other" }
];

const UNITS: Array<{ id: LineItem["unit"]; label: string }> = [
  { id: "hr", label: "hr" },
  { id: "ea", label: "ea" },
  { id: "flat", label: "flat" },
  { id: "mi", label: "mi" }
];

const PAYMENT_METHODS: Array<{ id: Payment["method"]; label: string }> = [
  { id: "venmo", label: "Venmo" },
  { id: "zelle", label: "Zelle" },
  { id: "cash_app", label: "Cash App" },
  { id: "paypal", label: "PayPal" },
  { id: "check", label: "Check" },
  { id: "cash", label: "Cash" }
];

const PAYMENT_TYPES: Array<{ id: Payment["paymentType"]; label: string }> = [
  { id: "deposit", label: "Deposit" },
  { id: "partial", label: "Partial" },
  { id: "full", label: "Full" }
];

function formatTimer(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatMethodLabel(method: Payment["method"]): string {
  const found = PAYMENT_METHODS.find((m) => m.id === method);
  return found ? found.label : method;
}

export default function JobWorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const {
    jobs,
    profile,
    isProActive,
    chatByJobId,
    getJobTotals,
    setReceiptMarkup,
    setReceiptTransparentProof,
    toggleLineItemExcluded,
    addLaborEntry,
    upsertLineItem,
    deleteLineItem,
    recordPayment,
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

  // Line Item Add / Edit modal state
  const [showLineModal, setShowLineModal] = useState(false);
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [lineSection, setLineSection] = useState<LineItem["section"]>("labor");
  const [lineDesc, setLineDesc] = useState("");
  const [lineQty, setLineQty] = useState("1");
  const [lineUnit, setLineUnit] = useState<LineItem["unit"]>("hr");
  const [linePriceDollars, setLinePriceDollars] = useState("");
  const [lineTaxable, setLineTaxable] = useState(true);

  // Record Payment modal state
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmountDollars, setPayAmountDollars] = useState("");
  const [payMethod, setPayMethod] = useState<Payment["method"]>("venmo");
  const [payType, setPayType] = useState<Payment["paymentType"]>("full");
  const [payNote, setPayNote] = useState("");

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
          <Pressable onPress={() => router.replace("/(tabs)")} style={styles.backHit}>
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

  const groupedLines = (
    [
      {
        section: "labor" as const,
        title: "Labor",
        items: totals.lines.filter((l) => l.item.section === "labor")
      },
      {
        section: "materials" as const,
        title: "Materials (Receipt Cost)",
        items: totals.lines.filter((l) => l.item.section === "materials")
      },
      {
        section: "other" as const,
        title: "Other",
        items: totals.lines.filter((l) => l.item.section === "other")
      }
    ] satisfies Array<{
      section: LineItem["section"];
      title: string;
      items: ComputedLineItem[];
    }>
  ).filter((g) => g.items.length > 0);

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

  const openAddLineModal = () => {
    setEditingLineId(null);
    setLineSection("labor");
    setLineDesc("");
    setLineQty("1");
    setLineUnit("hr");
    setLinePriceDollars(String(profile.hourlyDollars));
    setLineTaxable(true);
    setShowLineModal(true);
  };

  const openEditLineModal = (item: LineItem) => {
    setEditingLineId(item.id);
    setLineSection(item.section);
    setLineDesc(item.description);
    setLineQty(String(item.quantity));
    setLineUnit(item.unit);
    setLinePriceDollars((item.costCents / 100).toFixed(2));
    setLineTaxable(item.taxable);
    setShowLineModal(true);
  };

  const handleSaveLineItem = () => {
    const trimmed = lineDesc.trim();
    const qty = Number(lineQty.replace(/[^0-9.]/g, ""));
    const unitDollars = Number(linePriceDollars.replace(/[^0-9.]/g, ""));

    if (!trimmed) {
      Alert.alert("Description Required", "Enter a short description for this line item.");
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      Alert.alert("Invalid Quantity", "Enter a quantity greater than 0.");
      return;
    }
    if (!Number.isFinite(unitDollars) || unitDollars < 0) {
      Alert.alert("Invalid Price", "Enter a valid unit price.");
      return;
    }

    upsertLineItem(jobId, {
      id: editingLineId ?? undefined,
      section: lineSection,
      description: trimmed,
      quantity: qty,
      unit: lineUnit,
      costCents: Math.round(unitDollars * 100),
      taxable: lineTaxable
    });
    setShowLineModal(false);
  };

  const handleConfirmDeleteLine = () => {
    if (!editingLineId) return;
    Alert.alert("Delete Line Item", "Remove this item from the bill?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteLineItem(jobId, editingLineId);
          setShowLineModal(false);
        }
      }
    ]);
  };

  const openRecordPaymentModal = () => {
    const remaining = totals.balanceDueCents;
    setPayAmountDollars(remaining > 0 ? (remaining / 100).toFixed(2) : "");
    setPayMethod("venmo");
    setPayType(remaining > 0 ? "full" : "partial");
    setPayNote("");
    setShowPayModal(true);
  };

  const handleSavePayment = () => {
    const amountDollars = Number(payAmountDollars.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(amountDollars) || amountDollars <= 0) {
      Alert.alert("Invalid Amount", "Enter a payment amount greater than $0.00.");
      return;
    }
    const amountCents = Math.round(amountDollars * 100);
    recordPayment(jobId, {
      amountCents,
      method: payMethod,
      paymentType: payType,
      note: payNote.trim() || undefined
    });
    setShowPayModal(false);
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
              <AppIcon
                name="clock"
                size={14}
                color={timerRunning ? "#FFFFFF" : colors.inkPrimary}
              />
              <Text
                style={[
                  styles.timerText,
                  TABULAR_NUMS,
                  { color: timerRunning ? "#FFFFFF" : colors.inkPrimary }
                ]}
              >
                {timerRunning ? "Pause " : ""}
                {formatTimer(timerSeconds)}
              </Text>
            </Pressable>
          </View>

          {timerSeconds > 0 ? (
            <Pressable
              onPress={handleLogTimer}
              style={[styles.logTimerBar, { backgroundColor: colors.accentTint }]}
            >
              <Text style={[styles.logTimerText, TABULAR_NUMS, { color: colors.accentDeep }]}>
                Tap to log {formatTimer(timerSeconds)} to Labor
              </Text>
            </Pressable>
          ) : null}

          {/* 3-Tab Segmented Control: Stream | Agent | Live Bill */}
          <View style={[styles.segmentBar, { backgroundColor: colors.bgSubtle }]}>
            {(
              [
                { id: "stream", label: `Stream (${job.evidence.length})`, icon: "receipt" },
                { id: "agent", label: "Agent", icon: "chat" },
                { id: "bill", label: "Live Bill", icon: "dollar" }
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              const tint = active
                ? tab.id === "agent"
                  ? colors.onAccent
                  : colors.inkPrimary
                : colors.inkSecondary;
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
                  <AppIcon name={tab.icon} size={13} color={tint} />
                  <Text style={[styles.segmentLabel, { color: tint }]}>{tab.label}</Text>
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
                    <View style={styles.flex}>
                      <Text style={[styles.cardTitle, { color: colors.inkPrimary }]}>
                        {primaryReceipt.vendor ?? "Store Receipt"}
                      </Text>
                      <Text style={[styles.cardMeta, TABULAR_NUMS, { color: colors.inkSecondary }]}>
                        Printed Total: {formatCents(primaryReceipt.printedTotalCents ?? 0)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setActiveTab("agent")}
                      style={[styles.smallTintBtn, { backgroundColor: colors.accentTint }]}
                    >
                      <AppIcon name="spark" size={13} color={colors.accentPrimary} />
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
                        accessibilityLabel="Decrease markup by 1 percent"
                        style={[
                          styles.pctStepBtn,
                          { backgroundColor: colors.bgCanvas, borderColor: colors.borderHairline }
                        ]}
                      >
                        <AppIcon name="minus" size={16} color={colors.inkPrimary} />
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
                        accessibilityLabel="Increase markup by 1 percent"
                        style={[
                          styles.pctStepBtn,
                          { backgroundColor: colors.bgCanvas, borderColor: colors.borderHairline }
                        ]}
                      >
                        <AppIcon name="plus" size={16} color={colors.inkPrimary} />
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
                        <View style={styles.inlineRow}>
                          <AppIcon
                            name="lock"
                            size={13}
                            color={
                              primaryReceipt.privacyLocked ? colors.onAccent : colors.inkPrimary
                            }
                          />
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
                        </View>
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
                    Switch to Agent to snap a receipt or record a voice note, or add items manually
                    under Live Bill.
                  </Text>
                  <View style={styles.emptyActionRow}>
                    <Pressable
                      onPress={() => setActiveTab("agent")}
                      style={[styles.emptyPrimaryBtn, { backgroundColor: colors.accentPrimary }]}
                    >
                      <AppIcon name="camera" size={15} color={colors.onAccent} />
                      <Text style={[styles.emptyPrimaryText, { color: colors.onAccent }]}>
                        Open Agent
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setActiveTab("bill");
                        openAddLineModal();
                      }}
                      style={[
                        styles.emptySecondaryBtn,
                        { backgroundColor: colors.accentTint }
                      ]}
                    >
                      <AppIcon name="plus" size={15} color={colors.accentPrimary} />
                      <Text style={[styles.emptySecondaryText, { color: colors.accentPrimary }]}>
                        Add Line Item
                      </Text>
                    </Pressable>
                  </View>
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
              {/* View Toggle + Add Line */}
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

                <Pressable
                  onPress={openAddLineModal}
                  style={[styles.addLineBtn, { backgroundColor: colors.accentTint }]}
                >
                  <AppIcon name="plus" size={14} color={colors.accentPrimary} />
                  <Text style={[styles.addLineText, { color: colors.accentPrimary }]}>Add Line</Text>
                </Pressable>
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

              {/* Hero Balance Card + Actions */}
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
                  <View
                    style={[
                      styles.statusPill,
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
                        styles.statusPillText,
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

                <View style={styles.billActionRow}>
                  <Pressable
                    onPress={openRecordPaymentModal}
                    style={[
                      styles.recordPayBtn,
                      { backgroundColor: colors.accentTint, borderColor: colors.borderHairline }
                    ]}
                  >
                    <AppIcon name="dollar" size={15} color={colors.accentPrimary} />
                    <Text style={[styles.recordPayText, { color: colors.accentPrimary }]}>
                      Record Payment
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      Alert.alert("Share Link Ready", `tally.app/b/${job.config.id.slice(0, 8)}`)
                    }
                    style={[styles.shareBtn, { backgroundColor: colors.accentPrimary }]}
                  >
                    <AppIcon name="send" size={14} color={colors.onAccent} />
                    <Text style={[styles.shareBtnText, { color: colors.onAccent }]}>
                      Share Bill
                    </Text>
                  </Pressable>
                </View>

                {/* Editable Itemized Lines */}
                <View style={[styles.linesBlock, { borderTopColor: colors.borderHairline }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.blockHeading, { color: colors.inkPrimary }]}>
                      Itemized Lines
                    </Text>
                    <Text style={[styles.tapHint, { color: colors.inkSecondary }]}>
                      Tap any line to edit
                    </Text>
                  </View>

                  {groupedLines.length === 0 ? (
                    <Text style={[styles.emptyLinesText, { color: colors.inkSecondary }]}>
                      No billable items yet. Tap &ldquo;Add Line&rdquo; to add labor or materials.
                    </Text>
                  ) : (
                    groupedLines.map((group) => (
                      <View key={group.section} style={styles.sectionBlock}>
                        <Text style={[styles.sectionEyebrow, { color: colors.inkSecondary }]}>
                          {group.title}
                        </Text>
                        {group.items.map((computed) => (
                          <Pressable
                            key={computed.item.id}
                            onPress={() => openEditLineModal(computed.item)}
                            style={({ pressed }) => [
                              styles.lineRow,
                              {
                                borderTopColor: colors.borderHairline,
                                opacity: pressed ? 0.72 : 1
                              }
                            ]}
                          >
                            <View style={styles.flex}>
                              <Text style={[styles.lineDesc, { color: colors.inkPrimary }]}>
                                {computed.item.description}
                              </Text>
                              <Text
                                style={[
                                  styles.lineMeta,
                                  TABULAR_NUMS,
                                  { color: colors.inkSecondary }
                                ]}
                              >
                                {computed.item.quantity} {computed.item.unit} ×{" "}
                                {formatCents(computed.billableUnitCents)}
                                {computed.isTaxed ? " · Taxable" : ""}
                              </Text>
                            </View>
                            <View style={styles.lineRight}>
                              <Text
                                style={[
                                  styles.lineAmount,
                                  TABULAR_NUMS,
                                  { color: colors.inkPrimary }
                                ]}
                              >
                                {formatCents(computed.lineBillableCents)}
                              </Text>
                              <AppIcon name="edit" size={13} color={colors.inkSecondary} />
                            </View>
                          </Pressable>
                        ))}
                      </View>
                    ))
                  )}
                </View>

                {/* Deterministic Summary Totals */}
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
                  {totals.otherSubtotalCents > 0 ? (
                    <View style={styles.rowBetween}>
                      <Text style={[styles.summaryLabel, { color: colors.inkSecondary }]}>
                        Other
                      </Text>
                      <Text style={[styles.summaryVal, TABULAR_NUMS, { color: colors.inkPrimary }]}>
                        {formatCents(totals.otherSubtotalCents)}
                      </Text>
                    </View>
                  ) : null}
                  {totals.materialsMarkupFeeCents > 0 ? (
                    <View style={styles.rowBetween}>
                      <Text
                        style={[
                          styles.summaryLabel,
                          { color: colors.accentPrimary, fontWeight: "700" }
                        ]}
                      >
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
                      Payments &amp; Deposits
                    </Text>
                    <Text
                      style={[
                        styles.summaryVal,
                        TABULAR_NUMS,
                        { color: colors.statusProfit }
                      ]}
                    >
                      -{formatCents(totals.paidCents)}
                    </Text>
                  </View>
                </View>

                {/* Recorded Payments Ledger */}
                {job.payments.length > 0 ? (
                  <View style={[styles.paymentsBlock, { borderTopColor: colors.borderHairline }]}>
                    <Text style={[styles.sectionEyebrow, { color: colors.inkSecondary }]}>
                      Recorded Payments
                    </Text>
                    {job.payments.map((p) => (
                      <View key={p.id} style={styles.rowBetween}>
                        <View style={styles.flex}>
                          <Text style={[styles.paymentMethodText, { color: colors.inkPrimary }]}>
                            {formatMethodLabel(p.method)} · {p.paymentType}
                          </Text>
                          {p.note ? (
                            <Text style={[styles.paymentNoteText, { color: colors.inkSecondary }]}>
                              {p.note}
                            </Text>
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.summaryVal,
                            TABULAR_NUMS,
                            { color: colors.statusProfit }
                          ]}
                        >
                          -{formatCents(p.amountCents)}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <Text style={[styles.disclaimer, { color: colors.inkSecondary }]}>
                  Payment link disclaimer: Tally only links to the contractor&apos;s external
                  payment accounts and does not process or verify payments. Confirming account
                  details and payment receipt remains solely between buyer and seller.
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
                  <AppIcon name="camera" size={14} color={colors.onAccent} />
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
                  <AppIcon name="photo" size={14} color={colors.accentPrimary} />
                  <Text style={[styles.trayBtnText, { color: colors.accentPrimary }]}>
                    Work Photo
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {voiceListening ? (
              <View style={[styles.voiceStrip, { backgroundColor: colors.statusWarningBg }]}>
                <View style={styles.inlineRow}>
                  <AppIcon name="mic" size={14} color={colors.statusWarningInk} />
                  <Text style={[styles.voiceLabel, { color: colors.statusWarningInk }]}>
                    Listening to voice note…
                  </Text>
                </View>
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
                accessibilityLabel="Attach receipt or work photo"
                style={[styles.mediaBtn, { backgroundColor: colors.accentTint }]}
              >
                <AppIcon name="camera" size={18} color={colors.accentPrimary} />
              </Pressable>

              <Pressable
                onPress={() => {
                  setShowAttachTray(false);
                  setVoiceListening((v) => !v);
                }}
                accessibilityLabel="Record voice note"
                style={[
                  styles.mediaBtn,
                  {
                    backgroundColor: voiceListening ? colors.statusDanger : colors.accentTint
                  }
                ]}
              >
                <AppIcon
                  name="mic"
                  size={18}
                  color={voiceListening ? "#FFFFFF" : colors.accentPrimary}
                />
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
                accessibilityLabel="Send message to agent"
                style={[styles.sendBtn, { backgroundColor: colors.accentPrimary }]}
              >
                <AppIcon name="send" size={16} color={colors.onAccent} />
              </Pressable>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>

      {/* Add / Edit Line Item Modal Sheet */}
      <Modal
        visible={showLineModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowLineModal(false)}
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
            <Pressable onPress={() => setShowLineModal(false)} hitSlop={8}>
              <Text style={[styles.modalCancel, { color: colors.inkSecondary }]}>Cancel</Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.inkPrimary }]}>
              {editingLineId ? "Edit Line Item" : "Add Line Item"}
            </Text>
            <Pressable onPress={handleSaveLineItem} hitSlop={8}>
              <Text style={[styles.modalSave, { color: colors.accentPrimary }]}>Save</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>Section</Text>
              <View style={styles.chipRow}>
                {SECTIONS.map((sec) => {
                  const active = lineSection === sec.id;
                  return (
                    <Pressable
                      key={sec.id}
                      onPress={() => {
                        setLineSection(sec.id);
                        if (!editingLineId && sec.id === "materials" && lineUnit === "hr") {
                          setLineUnit("ea");
                        }
                      }}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: active ? colors.accentPrimary : colors.bgSurface,
                          borderColor: active ? colors.accentPrimary : colors.borderHairline
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          { color: active ? colors.onAccent : colors.inkPrimary }
                        ]}
                      >
                        {sec.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>Description</Text>
              <TextInput
                value={lineDesc}
                onChangeText={setLineDesc}
                placeholder="e.g. Copper pipe fitting & soldering"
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

            <View style={styles.twoColRow}>
              <View style={[styles.fieldGroup, styles.flex]}>
                <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>Quantity</Text>
                <TextInput
                  keyboardType="decimal-pad"
                  value={lineQty}
                  onChangeText={setLineQty}
                  placeholder="1"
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
              <View style={[styles.fieldGroup, styles.flex]}>
                <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                  Unit Price ($)
                </Text>
                <TextInput
                  keyboardType="decimal-pad"
                  value={linePriceDollars}
                  onChangeText={setLinePriceDollars}
                  placeholder="55.00"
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
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>Unit</Text>
              <View style={styles.chipRow}>
                {UNITS.map((u) => {
                  const active = lineUnit === u.id;
                  return (
                    <Pressable
                      key={u.id}
                      onPress={() => setLineUnit(u.id)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: active ? colors.accentPrimary : colors.bgSurface,
                          borderColor: active ? colors.accentPrimary : colors.borderHairline
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          { color: active ? colors.onAccent : colors.inkPrimary }
                        ]}
                      >
                        {u.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View
              style={[
                styles.switchRow,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
              ]}
            >
              <View style={styles.flex}>
                <Text style={[styles.switchLabel, { color: colors.inkPrimary }]}>Taxable</Text>
                <Text style={[styles.switchSub, { color: colors.inkSecondary }]}>
                  Applies job tax rules ({job.config.taxMode.replaceAll("_", " ")})
                </Text>
              </View>
              <Switch
                value={lineTaxable}
                onValueChange={setLineTaxable}
                trackColor={{ false: colors.borderHairline, true: colors.accentPrimary }}
              />
            </View>

            <Pressable
              onPress={handleSaveLineItem}
              style={[styles.modalSubmitBtn, { backgroundColor: colors.accentPrimary }]}
            >
              <Text style={[styles.modalSubmitText, { color: colors.onAccent }]}>
                {editingLineId ? "Save Changes" : "Add to Bill"}
              </Text>
            </Pressable>

            {editingLineId ? (
              <Pressable
                onPress={handleConfirmDeleteLine}
                style={[styles.deleteBtn, { borderColor: colors.statusDanger }]}
              >
                <AppIcon name="trash" size={15} color={colors.statusDanger} />
                <Text style={[styles.deleteBtnText, { color: colors.statusDanger }]}>
                  Delete Line Item
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Record Payment / Deposit Modal Sheet */}
      <Modal
        visible={showPayModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPayModal(false)}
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
            <Pressable onPress={() => setShowPayModal(false)} hitSlop={8}>
              <Text style={[styles.modalCancel, { color: colors.inkSecondary }]}>Cancel</Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.inkPrimary }]}>Record Payment</Text>
            <Pressable onPress={handleSavePayment} hitSlop={8}>
              <Text style={[styles.modalSave, { color: colors.accentPrimary }]}>Save</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                Amount Received ($)
              </Text>
              <TextInput
                keyboardType="decimal-pad"
                value={payAmountDollars}
                onChangeText={setPayAmountDollars}
                placeholder="150.00"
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

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>Payment Type</Text>
              <View style={styles.chipRow}>
                {PAYMENT_TYPES.map((t) => {
                  const active = payType === t.id;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => setPayType(t.id)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: active ? colors.accentPrimary : colors.bgSurface,
                          borderColor: active ? colors.accentPrimary : colors.borderHairline
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          { color: active ? colors.onAccent : colors.inkPrimary }
                        ]}
                      >
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>Method</Text>
              <View style={styles.chipRow}>
                {PAYMENT_METHODS.map((m) => {
                  const active = payMethod === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => setPayMethod(m.id)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: active ? colors.accentPrimary : colors.bgSurface,
                          borderColor: active ? colors.accentPrimary : colors.borderHairline
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          { color: active ? colors.onAccent : colors.inkPrimary }
                        ]}
                      >
                        {m.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                Note (Optional)
              </Text>
              <TextInput
                value={payNote}
                onChangeText={setPayNote}
                placeholder="e.g. Verified in Venmo app"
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

            <Pressable
              onPress={handleSavePayment}
              style={[styles.modalSubmitBtn, { backgroundColor: colors.accentPrimary }]}
            >
              <Text style={[styles.modalSubmitText, { color: colors.onAccent }]}>
                Record Payment on Ledger
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  inlineRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  emptyWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: SPACING.md },
  backHit: { minHeight: TOUCH_MIN_HEIGHT, justifyContent: "center" },
  header: { padding: SPACING.lg, borderBottomWidth: 1, gap: SPACING.sm + 2 },
  headerTopRow: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm },
  backLink: { fontSize: 13, fontWeight: "700" },
  jobTitle: { fontSize: 19, fontWeight: "800", marginTop: 2 },
  jobSub: { fontSize: 12, marginTop: 2 },
  timerPill: {
    flexDirection: "row",
    gap: 6,
    minHeight: TOUCH_MIN_HEIGHT - 4,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  timerText: { fontSize: 12, fontWeight: "800" },
  logTimerBar: {
    borderRadius: RADIUS.md,
    paddingVertical: 10,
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
    minHeight: 38,
    borderRadius: RADIUS.sm,
    flexDirection: "row",
    gap: 5,
    alignItems: "center",
    justifyContent: "center"
  },
  segmentLabel: { fontSize: 12, fontWeight: "800" },
  bodyContent: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  sectionGap: { gap: SPACING.md },
  card: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg, gap: SPACING.md },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: "800" },
  cardMeta: { fontSize: 12, marginTop: 2 },
  smallTintBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md
  },
  smallTintText: { fontSize: 12, fontWeight: "800" },
  emptyActionRow: { flexDirection: "row", gap: SPACING.sm, marginTop: 4 },
  emptyPrimaryBtn: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  emptyPrimaryText: { fontSize: 13, fontWeight: "800" },
  emptySecondaryBtn: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  emptySecondaryText: { fontSize: 13, fontWeight: "800" },
  markupSection: { gap: SPACING.sm },
  markupLabel: { fontSize: 12, fontWeight: "700" },
  markupFeePreview: { fontSize: 13, fontWeight: "800" },
  pctPresetRow: { flexDirection: "row", gap: SPACING.sm },
  pctPresetBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  pctPresetText: { fontSize: 12, fontWeight: "800" },
  pctStepperRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  pctStepBtn: {
    width: TOUCH_MIN_HEIGHT,
    height: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  pctInputShell: {
    flex: 1,
    height: TOUCH_MIN_HEIGHT,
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
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8
  },
  modeBtnText: { fontSize: 12, fontWeight: "800", textAlign: "center" },
  lockBanner: { borderRadius: RADIUS.md, padding: SPACING.sm + 2 },
  lockBannerText: { fontSize: 12, fontWeight: "600", lineHeight: 17 },
  triageList: { marginTop: 4 },
  triageRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: TOUCH_MIN_HEIGHT,
    paddingVertical: SPACING.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: SPACING.sm
  },
  triageDesc: { fontSize: 13, fontWeight: "700" },
  rawSku: {
    fontSize: 11,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    marginTop: 2
  },
  triageStatus: { fontSize: 12, fontWeight: "800" },
  quickChipRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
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
    minHeight: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  smallModeText: { fontSize: 12, fontWeight: "800" },
  addLineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md
  },
  addLineText: { fontSize: 12, fontWeight: "800" },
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
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  statusPillText: { fontSize: 12, fontWeight: "700" },
  billActionRow: { flexDirection: "row", gap: SPACING.sm },
  recordPayBtn: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  recordPayText: { fontSize: 13, fontWeight: "800" },
  shareBtn: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  shareBtnText: { fontSize: 13, fontWeight: "800" },
  linesBlock: {
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: SPACING.sm
  },
  blockHeading: { fontSize: 14, fontWeight: "800" },
  tapHint: { fontSize: 11, fontWeight: "600" },
  emptyLinesText: { fontSize: 13, paddingVertical: SPACING.sm },
  sectionBlock: { gap: 2, marginTop: 4 },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 4
  },
  lineRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: TOUCH_MIN_HEIGHT,
    paddingVertical: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: SPACING.sm
  },
  lineDesc: { fontSize: 13, fontWeight: "700" },
  lineMeta: { fontSize: 12, marginTop: 2 },
  lineRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  lineAmount: { fontSize: 13, fontWeight: "800" },
  summaryLines: {
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8
  },
  summaryLabel: { fontSize: 13 },
  summaryVal: { fontSize: 13, fontWeight: "700" },
  paymentsBlock: {
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8
  },
  paymentMethodText: { fontSize: 13, fontWeight: "700", textTransform: "capitalize" },
  paymentNoteText: { fontSize: 11, marginTop: 1 },
  disclaimer: { fontSize: 11, lineHeight: 16, marginTop: 4 },
  composerWrap: { borderTopWidth: 1 },
  tray: {
    flexDirection: "row",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  trayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md
  },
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
  chatInput: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    fontSize: 13
  },
  sendBtn: {
    width: TOUCH_MIN_HEIGHT,
    height: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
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
  twoColRow: { flexDirection: "row", gap: SPACING.md },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  choiceChip: {
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  choiceChipText: { fontSize: 13, fontWeight: "700" },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: SPACING.md
  },
  switchLabel: { fontSize: 14, fontWeight: "700" },
  switchSub: { fontSize: 12, marginTop: 2 },
  modalSubmitBtn: {
    minHeight: TOUCH_MIN_HEIGHT + 4,
    borderRadius: RADIUS.lg,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.xs
  },
  modalSubmitText: { fontSize: 15, fontWeight: "800" },
  deleteBtn: {
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  deleteBtnText: { fontSize: 14, fontWeight: "800" }
});

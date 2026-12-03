import type { TaxMode } from "@tally/ledger";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { HourlyRatePicker } from "../../src/components/HourlyRatePicker";
import { LicenseTokenInput } from "../../src/components/LicenseTokenInput";
import { isSupabaseConfigured, supabase } from "../../src/lib/supabase";
import { useAppStore } from "../../src/state/AppStore";
import { RADIUS, SPACING, TABULAR_NUMS, TOUCH_MIN_HEIGHT } from "../../src/theme/tokens";
import { useTheme } from "../../src/theme/useTheme";

type AuthStep =
  | "signin"
  | "phone_entry"
  | "phone_otp"
  | "email_entry"
  | "email_otp"
  | "setup_profile"
  | "setup_payments";

const TRADES = [
  "Handyman",
  "Plumber",
  "Electrician",
  "Landscaper",
  "Painter",
  "Contractor",
  "Other"
] as const;

export default function AuthAndOnboardingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    profile,
    signIn,
    completeOnboarding,
    updateProfile,
    setHourlyRate,
    addLicense,
    removeLicense
  } = useAppStore();

  const [step, setStep] = useState<AuthStep>("signin");
  const [phoneInput, setPhoneInput] = useState(profile.phone);
  const [emailInput, setEmailInput] = useState(profile.zelle.includes("@") ? profile.zelle : "");
  const [otpCode, setOtpCode] = useState("");
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [authBanner, setAuthBanner] = useState<string | null>(null);

  const handleFinish = () => {
    completeOnboarding();
    router.replace("/(tabs)");
  };

  const handleOAuthSignIn = async (provider: "apple" | "google") => {
    setBusyProvider(provider);
    setAuthBanner(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signInWithOAuth({ provider });
        if (error) {
          Alert.alert("Sign-In Error", error.message);
          return;
        }
      }
      signIn(provider, phoneInput);
      setStep("setup_profile");
    } finally {
      setBusyProvider(null);
    }
  };

  const handleSendPhoneCode = async () => {
    const cleaned = phoneInput.trim();
    if (!cleaned) {
      Alert.alert("Phone Required", "Enter your mobile number to receive a 6-digit code.");
      return;
    }
    setBusyProvider("phone");
    setAuthBanner(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const digits = cleaned.replace(/\D/g, "");
        const e164 = digits.startsWith("1") ? `+${digits}` : `+1${digits}`;
        const { error } = await supabase.auth.signInWithOtp({ phone: e164 });
        if (error) {
          Alert.alert("SMS Error", error.message);
          return;
        }
      } else {
        setAuthBanner("Local Preview Mode: use code 482910 (connect Supabase in .env for real SMS).");
      }
      setOtpCode("");
      setStep("phone_otp");
    } finally {
      setBusyProvider(null);
    }
  };

  const handleVerifyPhoneOtp = async () => {
    setBusyProvider("phone_verify");
    try {
      if (isSupabaseConfigured && supabase) {
        const digits = phoneInput.replace(/\D/g, "");
        const e164 = digits.startsWith("1") ? `+${digits}` : `+1${digits}`;
        const { error } = await supabase.auth.verifyOtp({
          phone: e164,
          token: otpCode.trim(),
          type: "sms"
        });
        if (error) {
          Alert.alert("Invalid Code", error.message);
          return;
        }
      }
      signIn("phone", phoneInput);
      setStep("setup_profile");
    } finally {
      setBusyProvider(null);
    }
  };

  const handleSendEmailCode = async () => {
    const cleaned = emailInput.trim();
    if (!cleaned.includes("@")) {
      Alert.alert("Valid Email Required", "Enter an email address to receive your sign-in code.");
      return;
    }
    setBusyProvider("email");
    setAuthBanner(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signInWithOtp({ email: cleaned });
        if (error) {
          Alert.alert("Email Error", error.message);
          return;
        }
      } else {
        setAuthBanner("Local Preview Mode: use code 482910 (connect Supabase in .env for real email).");
      }
      setOtpCode("");
      setStep("email_otp");
    } finally {
      setBusyProvider(null);
    }
  };

  const handleVerifyEmailOtp = async () => {
    setBusyProvider("email_verify");
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.verifyOtp({
          email: emailInput.trim(),
          token: otpCode.trim(),
          type: "email"
        });
        if (error) {
          Alert.alert("Invalid Code", error.message);
          return;
        }
      }
      updateProfile({ zelle: emailInput.trim() || profile.zelle });
      signIn("email");
      setStep("setup_profile");
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgCanvas }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {step === "signin" ? (
            <View style={styles.signinWrap}>
              <View style={styles.brandSection}>
                <View style={styles.brandRow}>
                  <View style={[styles.monogram, { backgroundColor: colors.accentDeep }]}>
                    <Text style={[styles.monogramText, { color: colors.onAccent }]}>T</Text>
                  </View>
                  <View>
                    <Text style={[styles.brandName, { color: colors.inkPrimary }]}>Tally</Text>
                    <Text style={[styles.brandSub, { color: colors.inkSecondary }]}>
                      Field Billing &amp; Receipts
                    </Text>
                  </View>
                </View>

                <Text style={[styles.heroHeading, { color: colors.inkPrimary }]}>
                  Snap receipts.{"\n"}Send bills clients trust.
                </Text>
                <Text style={[styles.heroCopy, { color: colors.inkSecondary }]}>
                  Built for independent tradespeople. Capture crumpled store slips, voice hours, and
                  job photos—even offline in a basement.
                </Text>

                <View style={styles.pillRow}>
                  {["Scan Slips", "Voice Hours", "Hide Markups"].map((pill) => (
                    <View
                      key={pill}
                      style={[styles.valuePill, { backgroundColor: colors.accentTint }]}
                    >
                      <Text style={[styles.valuePillText, { color: colors.accentPrimary }]}>
                        {pill}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.authButtons}>
                {!isSupabaseConfigured ? (
                  <View
                    style={[
                      styles.devNote,
                      {
                        backgroundColor: colors.statusWarningBg,
                        borderColor: colors.borderHairline
                      }
                    ]}
                  >
                    <Text style={[styles.devNoteText, { color: colors.statusWarningInk }]}>
                      Preview Auth Mode — tap any option below to step through sign-in &amp;
                      onboarding. Add Supabase keys in .env to enable live OAuth/SMS.
                    </Text>
                  </View>
                ) : null}

                <Pressable
                  disabled={busyProvider !== null}
                  onPress={() => handleOAuthSignIn("apple")}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    { backgroundColor: colors.appleButtonBg, opacity: pressed ? 0.8 : 1 }
                  ]}
                >
                  {busyProvider === "apple" ? (
                    <ActivityIndicator color={colors.appleButtonFg} />
                  ) : (
                    <Text style={[styles.primaryBtnText, { color: colors.appleButtonFg }]}>
                      Continue with Apple
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  disabled={busyProvider !== null}
                  onPress={() => handleOAuthSignIn("google")}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    {
                      backgroundColor: colors.bgSurface,
                      borderColor: colors.borderHairline,
                      borderWidth: 1,
                      opacity: pressed ? 0.8 : 1
                    }
                  ]}
                >
                  {busyProvider === "google" ? (
                    <ActivityIndicator color={colors.accentPrimary} />
                  ) : (
                    <Text style={[styles.primaryBtnText, { color: colors.inkPrimary }]}>
                      Continue with Google
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  disabled={busyProvider !== null}
                  onPress={() => setStep("phone_entry")}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    { backgroundColor: colors.accentPrimary, opacity: pressed ? 0.85 : 1 }
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: colors.onAccent }]}>
                    Continue with Phone Number
                  </Text>
                </Pressable>

                <Pressable
                  disabled={busyProvider !== null}
                  onPress={() => setStep("email_entry")}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    {
                      backgroundColor: colors.accentTint,
                      opacity: pressed ? 0.8 : 1
                    }
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: colors.accentPrimary }]}>
                    Continue with Email
                  </Text>
                </Pressable>

                <View
                  style={[
                    styles.trialNotice,
                    {
                      backgroundColor: colors.bgSurface,
                      borderColor: colors.borderHairline
                    }
                  ]}
                >
                  <Text style={[styles.trialNoticeText, { color: colors.accentDeep }]}>
                    5 days of Pro free for every new account — no credit card required.
                  </Text>
                </View>

                <Text style={[styles.footnote, { color: colors.inkSecondary }]}>
                  Automatically reverts to Free (never locks your jobs) · Zero payment fees
                </Text>
              </View>
            </View>
          ) : null}

          {step === "phone_entry" ? (
            <View style={styles.stepWrap}>
              <Pressable onPress={() => setStep("signin")} hitSlop={8}>
                <Text style={[styles.backLink, { color: colors.accentPrimary }]}>← Back</Text>
              </Pressable>
              <Text style={[styles.stepTitle, { color: colors.inkPrimary }]}>
                Enter your mobile number
              </Text>
              <Text style={[styles.stepSub, { color: colors.inkSecondary }]}>
                We&apos;ll text a 6-digit login code. No passwords to forget on a job site.
              </Text>

              <View style={styles.phoneRow}>
                <View
                  style={[
                    styles.countryCode,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
                  ]}
                >
                  <Text style={[styles.countryText, { color: colors.inkPrimary }]}>+1</Text>
                </View>
                <TextInput
                  keyboardType="phone-pad"
                  value={phoneInput}
                  onChangeText={setPhoneInput}
                  placeholder="(415) 555-0194"
                  placeholderTextColor={colors.inkSecondary}
                  style={[
                    styles.textInput,
                    styles.flex,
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
                disabled={busyProvider !== null}
                onPress={handleSendPhoneCode}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.accentPrimary, opacity: pressed ? 0.85 : 1 }
                ]}
              >
                {busyProvider === "phone" ? (
                  <ActivityIndicator color={colors.onAccent} />
                ) : (
                  <Text style={[styles.primaryBtnText, { color: colors.onAccent }]}>
                    Send Verification Code
                  </Text>
                )}
              </Pressable>
            </View>
          ) : null}

          {step === "phone_otp" ? (
            <View style={styles.stepWrap}>
              <Pressable onPress={() => setStep("phone_entry")} hitSlop={8}>
                <Text style={[styles.backLink, { color: colors.accentPrimary }]}>
                  ← Change Number
                </Text>
              </Pressable>
              <Text style={[styles.stepTitle, { color: colors.inkPrimary }]}>
                Enter 6-digit code
              </Text>
              <Text style={[styles.stepSub, { color: colors.inkSecondary }]}>
                Sent via SMS to +1 {phoneInput}
              </Text>

              {authBanner ? (
                <View style={[styles.devNote, { backgroundColor: colors.accentTint }]}>
                  <Text style={[styles.devNoteText, { color: colors.accentDeep }]}>
                    {authBanner}
                  </Text>
                </View>
              ) : null}

              <TextInput
                keyboardType="number-pad"
                maxLength={6}
                value={otpCode}
                onChangeText={setOtpCode}
                placeholder="482910"
                placeholderTextColor={colors.inkSecondary}
                style={[
                  styles.otpInput,
                  TABULAR_NUMS,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderHairline,
                    color: colors.inkPrimary
                  }
                ]}
              />

              {!isSupabaseConfigured ? (
                <Pressable
                  onPress={() => setOtpCode("482910")}
                  style={[styles.softBtn, { backgroundColor: colors.accentTint }]}
                >
                  <Text style={[styles.softBtnText, { color: colors.accentPrimary }]}>
                    Autofill Preview Code (482910)
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                disabled={busyProvider !== null}
                onPress={handleVerifyPhoneOtp}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.accentPrimary, opacity: pressed ? 0.85 : 1 }
                ]}
              >
                <Text style={[styles.primaryBtnText, { color: colors.onAccent }]}>
                  Verify &amp; Continue
                </Text>
              </Pressable>
            </View>
          ) : null}

          {step === "email_entry" ? (
            <View style={styles.stepWrap}>
              <Pressable onPress={() => setStep("signin")} hitSlop={8}>
                <Text style={[styles.backLink, { color: colors.accentPrimary }]}>← Back</Text>
              </Pressable>
              <Text style={[styles.stepTitle, { color: colors.inkPrimary }]}>
                Sign in with Email
              </Text>
              <Text style={[styles.stepSub, { color: colors.inkSecondary }]}>
                We&apos;ll send a quick 6-digit code to your inbox—no password needed.
              </Text>

              <TextInput
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={emailInput}
                onChangeText={setEmailInput}
                placeholder="mike@craftrepair.com"
                placeholderTextColor={colors.inkSecondary}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderHairline,
                    color: colors.inkPrimary
                  }
                ]}
              />

              <Pressable
                disabled={busyProvider !== null}
                onPress={handleSendEmailCode}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.accentPrimary, opacity: pressed ? 0.85 : 1 }
                ]}
              >
                {busyProvider === "email" ? (
                  <ActivityIndicator color={colors.onAccent} />
                ) : (
                  <Text style={[styles.primaryBtnText, { color: colors.onAccent }]}>
                    Send Email Code
                  </Text>
                )}
              </Pressable>
            </View>
          ) : null}

          {step === "email_otp" ? (
            <View style={styles.stepWrap}>
              <Pressable onPress={() => setStep("email_entry")} hitSlop={8}>
                <Text style={[styles.backLink, { color: colors.accentPrimary }]}>
                  ← Change Email
                </Text>
              </Pressable>
              <Text style={[styles.stepTitle, { color: colors.inkPrimary }]}>
                Check your inbox
              </Text>
              <Text style={[styles.stepSub, { color: colors.inkSecondary }]}>
                Sent 6-digit code to {emailInput}
              </Text>

              {authBanner ? (
                <View style={[styles.devNote, { backgroundColor: colors.accentTint }]}>
                  <Text style={[styles.devNoteText, { color: colors.accentDeep }]}>
                    {authBanner}
                  </Text>
                </View>
              ) : null}

              <TextInput
                keyboardType="number-pad"
                maxLength={6}
                value={otpCode}
                onChangeText={setOtpCode}
                placeholder="482910"
                placeholderTextColor={colors.inkSecondary}
                style={[
                  styles.otpInput,
                  TABULAR_NUMS,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderHairline,
                    color: colors.inkPrimary
                  }
                ]}
              />

              {!isSupabaseConfigured ? (
                <Pressable
                  onPress={() => setOtpCode("482910")}
                  style={[styles.softBtn, { backgroundColor: colors.accentTint }]}
                >
                  <Text style={[styles.softBtnText, { color: colors.accentPrimary }]}>
                    Autofill Preview Code (482910)
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                disabled={busyProvider !== null}
                onPress={handleVerifyEmailOtp}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.accentPrimary, opacity: pressed ? 0.85 : 1 }
                ]}
              >
                <Text style={[styles.primaryBtnText, { color: colors.onAccent }]}>
                  Verify &amp; Continue
                </Text>
              </Pressable>
            </View>
          ) : null}

          {step === "setup_profile" ? (
            <View style={styles.stepWrap}>
              <View style={styles.progressRow}>
                <View style={styles.progressDots}>
                  <View style={[styles.dotActive, { backgroundColor: colors.accentPrimary }]} />
                  <View style={[styles.dotIdle, { backgroundColor: colors.borderHairline }]} />
                  <Text style={[styles.progressText, { color: colors.inkSecondary }]}>
                    Step 1 of 2
                  </Text>
                </View>
                <Pressable onPress={handleFinish} hitSlop={8}>
                  <Text style={[styles.skipText, { color: colors.inkSecondary }]}>Skip</Text>
                </Pressable>
              </View>

              <Text style={[styles.stepTitle, { color: colors.inkPrimary }]}>
                Quick starter profile
              </Text>
              <Text style={[styles.stepSub, { color: colors.inkSecondary }]}>
                You can update any of these anytime under Account → Business Settings.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                  Business or Your Name
                </Text>
                <TextInput
                  value={profile.businessName}
                  onChangeText={(txt) => updateProfile({ businessName: txt })}
                  style={[
                    styles.textInput,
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
                  Primary Trade
                </Text>
                <View style={styles.chipGrid}>
                  {TRADES.map((tradeName) => {
                    const active = profile.trade === tradeName;
                    return (
                      <Pressable
                        key={tradeName}
                        onPress={() => updateProfile({ trade: tradeName })}
                        style={[
                          styles.tradeChip,
                          {
                            backgroundColor: active ? colors.accentPrimary : colors.bgSurface,
                            borderColor: active ? colors.accentPrimary : colors.borderHairline
                          }
                        ]}
                      >
                        <Text
                          style={[
                            styles.tradeChipText,
                            { color: active ? colors.onAccent : colors.inkPrimary }
                          ]}
                        >
                          {tradeName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {profile.trade === "Other" ? (
                  <TextInput
                    value={profile.customTrade}
                    onChangeText={(txt) => updateProfile({ customTrade: txt })}
                    placeholder="Enter your trade (e.g. Tile, Welder, Mobile Auto)…"
                    placeholderTextColor={colors.inkSecondary}
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: colors.bgSurface,
                        borderColor: colors.borderHairline,
                        color: colors.inkPrimary
                      }
                    ]}
                  />
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                  Default Hourly Rate ($/hr)
                </Text>
                <HourlyRatePicker value={profile.hourlyDollars} onChange={setHourlyRate} />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                  Licenses / Certs (Optional — tap + or Return to add bubbles)
                </Text>
                <LicenseTokenInput
                  licenses={profile.licenses}
                  onAdd={addLicense}
                  onRemove={removeLicense}
                />
              </View>

              <Pressable
                onPress={() => setStep("setup_payments")}
                style={[styles.primaryBtn, { backgroundColor: colors.accentPrimary }]}
              >
                <Text style={[styles.primaryBtnText, { color: colors.onAccent }]}>
                  Next: How Clients Pay You
                </Text>
              </Pressable>
            </View>
          ) : null}

          {step === "setup_payments" ? (
            <View style={styles.stepWrap}>
              <View style={styles.progressRow}>
                <View style={styles.progressDots}>
                  <View style={[styles.dotActive, { backgroundColor: colors.accentPrimary }]} />
                  <View style={[styles.dotActive, { backgroundColor: colors.accentPrimary }]} />
                  <Text style={[styles.progressText, { color: colors.inkSecondary }]}>
                    Step 2 of 2
                  </Text>
                </View>
                <Pressable onPress={handleFinish} hitSlop={8}>
                  <Text style={[styles.skipText, { color: colors.inkSecondary }]}>Skip</Text>
                </Pressable>
              </View>

              <Text style={[styles.stepTitle, { color: colors.inkPrimary }]}>
                Get paid with zero fees
              </Text>
              <Text style={[styles.stepSub, { color: colors.inkSecondary }]}>
                Tally simply links to your existing accounts—payment verification remains between
                buyer and seller.
              </Text>

              <View style={styles.fieldGroup}>
                {(
                  [
                    { key: "venmo", label: "Venmo", placeholder: "@yourhandle" },
                    { key: "zelle", label: "Zelle", placeholder: "email or phone" },
                    { key: "cashApp", label: "Cash App", placeholder: "$cashtag" }
                  ] as const
                ).map((item) => (
                  <View
                    key={item.key}
                    style={[
                      styles.paymentRow,
                      { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
                    ]}
                  >
                    <Text style={[styles.paymentLabel, { color: colors.accentPrimary }]}>
                      {item.label}
                    </Text>
                    <TextInput
                      value={profile[item.key]}
                      onChangeText={(txt) => updateProfile({ [item.key]: txt })}
                      placeholder={item.placeholder}
                      placeholderTextColor={colors.inkSecondary}
                      autoCapitalize="none"
                      style={[styles.paymentInput, { color: colors.inkPrimary }]}
                    />
                  </View>
                ))}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                  Default Sales Tax Rule (editable per job)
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
                            backgroundColor: active ? colors.accentPrimary : colors.bgSurface,
                            borderColor: active ? colors.accentPrimary : colors.borderHairline
                          }
                        ]}
                      >
                        <Text
                          style={[
                            styles.taxBtnText,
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

              <View style={styles.footerActionRow}>
                <Pressable
                  onPress={() => setStep("setup_profile")}
                  style={[
                    styles.secondaryBtn,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
                  ]}
                >
                  <Text style={[styles.secondaryBtnText, { color: colors.inkPrimary }]}>Back</Text>
                </Pressable>
                <Pressable
                  onPress={handleFinish}
                  style={[styles.primaryBtn, styles.flex, { backgroundColor: colors.accentPrimary }]}
                >
                  <Text style={[styles.primaryBtnText, { color: colors.onAccent }]}>
                    Start 5-Day Free Pro
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: SPACING.xl },
  signinWrap: { flex: 1, justifyContent: "space-between", gap: SPACING.xl, paddingVertical: SPACING.sm },
  brandSection: { gap: SPACING.md, paddingTop: SPACING.sm },
  brandRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  monogram: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.lg,
    alignItems: "center",
    justifyContent: "center"
  },
  monogramText: { fontSize: 22, fontWeight: "900" },
  brandName: { fontSize: 22, fontWeight: "900", letterSpacing: -0.4 },
  brandSub: { fontSize: 13, fontWeight: "500" },
  heroHeading: { fontSize: 28, fontWeight: "900", letterSpacing: -0.6, lineHeight: 34 },
  heroCopy: { fontSize: 14, lineHeight: 20 },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  valuePill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill },
  valuePillText: { fontSize: 12, fontWeight: "700" },
  authButtons: { gap: SPACING.sm + 2 },
  devNote: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm
  },
  devNoteText: { fontSize: 12, fontWeight: "600", lineHeight: 17 },
  primaryBtn: {
    minHeight: TOUCH_MIN_HEIGHT + 4,
    borderRadius: RADIUS.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg
  },
  primaryBtnText: { fontSize: 15, fontWeight: "800" },
  secondaryBtn: {
    minHeight: TOUCH_MIN_HEIGHT + 4,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg
  },
  secondaryBtnText: { fontSize: 14, fontWeight: "700" },
  softBtn: {
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center"
  },
  softBtnText: { fontSize: 13, fontWeight: "700" },
  trialNotice: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginTop: SPACING.xs
  },
  trialNoticeText: { fontSize: 12, fontWeight: "700", textAlign: "center" },
  footnote: { fontSize: 12, textAlign: "center", lineHeight: 18 },
  stepWrap: { gap: SPACING.lg },
  backLink: { fontSize: 14, fontWeight: "700" },
  stepTitle: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  stepSub: { fontSize: 13, lineHeight: 19, marginTop: -8 },
  phoneRow: { flexDirection: "row", gap: SPACING.sm },
  countryCode: {
    height: TOUCH_MIN_HEIGHT + 4,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  countryText: { fontSize: 15, fontWeight: "700" },
  textInput: {
    minHeight: TOUCH_MIN_HEIGHT + 2,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    fontSize: 15,
    fontWeight: "600"
  },
  otpInput: {
    minHeight: TOUCH_MIN_HEIGHT + 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 10
  },
  progressRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  progressDots: { flexDirection: "row", alignItems: "center", gap: 6 },
  dotActive: { width: 24, height: 6, borderRadius: RADIUS.pill },
  dotIdle: { width: 24, height: 6, borderRadius: RADIUS.pill },
  progressText: { fontSize: 12, fontWeight: "600", marginLeft: 4 },
  skipText: { fontSize: 13, fontWeight: "700", textDecorationLine: "underline" },
  fieldGroup: { gap: SPACING.sm },
  fieldLabel: { fontSize: 12, fontWeight: "700" },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  tradeChip: {
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  tradeChipText: { fontSize: 13, fontWeight: "700" },
  paymentRow: {
    minHeight: TOUCH_MIN_HEIGHT + 2,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm
  },
  paymentLabel: { width: 72, fontSize: 13, fontWeight: "800" },
  paymentInput: { flex: 1, fontSize: 14, fontWeight: "600" },
  taxRow: { flexDirection: "row", gap: SPACING.sm },
  taxBtn: {
    flex: 1,
    minHeight: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6
  },
  taxBtnText: { fontSize: 12, fontWeight: "700", textAlign: "center" },
  footerActionRow: { flexDirection: "row", gap: SPACING.sm, marginTop: SPACING.xs }
});

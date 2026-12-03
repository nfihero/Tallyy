import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { RADIUS, SPACING, TOUCH_MIN_HEIGHT } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";

interface LicenseTokenInputProps {
  licenses: string[];
  onAdd: (value: string) => void;
  onRemove: (index: number) => void;
}

/**
 * Multi-bubble License / Cert input modeled after iOS Messages recipient pills.
 * Press Return, type a comma, or tap "+" to convert the draft into a Forest bubble.
 */
export function LicenseTokenInput({
  licenses,
  onAdd,
  onRemove
}: LicenseTokenInputProps) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState("");

  const commitDraft = () => {
    const trimmed = draft.replace(/,+$/, "").trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setDraft("");
  };

  return (
    <View
      style={[
        styles.shell,
        { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
      ]}
    >
      {licenses.map((lic, idx) => (
        <View
          key={`${lic}-${idx}`}
          style={[styles.bubble, { backgroundColor: colors.accentTint }]}
        >
          <Text style={[styles.bubbleText, { color: colors.accentPrimary }]}>{lic}</Text>
          <Pressable
            onPress={() => onRemove(idx)}
            hitSlop={8}
            accessibilityLabel={`Remove license ${lic}`}
            style={styles.removeBtn}
          >
            <Text style={[styles.removeText, { color: colors.accentPrimary }]}>×</Text>
          </Pressable>
        </View>
      ))}

      <View style={styles.inputRow}>
        <TextInput
          value={draft}
          onChangeText={(txt) => {
            if (txt.endsWith(",")) {
              const cleaned = txt.slice(0, -1).trim();
              if (cleaned) onAdd(cleaned);
              setDraft("");
            } else {
              setDraft(txt);
            }
          }}
          onSubmitEditing={commitDraft}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === "Backspace" && !draft && licenses.length > 0) {
              onRemove(licenses.length - 1);
            }
          }}
          returnKeyType="done"
          autoCapitalize="characters"
          placeholder={licenses.length > 0 ? "Add another…" : "e.g. CA-904812"}
          placeholderTextColor={colors.inkSecondary}
          style={[styles.input, { color: colors.inkPrimary }]}
        />
        <Pressable
          onPress={commitDraft}
          accessibilityLabel="Add license bubble"
          style={[styles.addBtn, { backgroundColor: colors.accentPrimary }]}
        >
          <Text style={[styles.addText, { color: colors.onAccent }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    minHeight: TOUCH_MIN_HEIGHT + 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.sm,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6
  },
  bubble: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: RADIUS.pill,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 5,
    gap: 4
  },
  bubbleText: { fontSize: 12, fontWeight: "700" },
  removeBtn: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center"
  },
  removeText: { fontSize: 15, fontWeight: "800", lineHeight: 17 },
  inputRow: {
    flex: 1,
    minWidth: 120,
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  input: { flex: 1, fontSize: 13, fontWeight: "600", paddingVertical: 4 },
  addBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center"
  },
  addText: { fontSize: 16, fontWeight: "800", lineHeight: 18 }
});

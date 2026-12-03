import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { RADIUS, SPACING, TABULAR_NUMS, TOUCH_MIN_HEIGHT } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";

const RATE_PRESETS = [15, 25, 55, 100] as const;

interface HourlyRatePickerProps {
  value: number;
  onChange: (nextDollars: number) => void;
  showPresets?: boolean;
}

export function HourlyRatePicker({
  value,
  onChange,
  showPresets = true
}: HourlyRatePickerProps) {
  const { colors } = useTheme();

  const stepBy = (delta: number) => {
    onChange(Math.max(0, value + delta));
  };

  return (
    <View style={styles.container}>
      {showPresets ? (
        <View style={styles.presetRow}>
          {RATE_PRESETS.map((preset) => {
            const active = value === preset;
            return (
              <Pressable
                key={preset}
                onPress={() => onChange(preset)}
                style={[
                  styles.presetBtn,
                  {
                    backgroundColor: active ? colors.accentPrimary : colors.bgSurface,
                    borderColor: active ? colors.accentPrimary : colors.borderHairline
                  }
                ]}
              >
                <Text
                  style={[
                    styles.presetLabel,
                    TABULAR_NUMS,
                    { color: active ? colors.onAccent : colors.inkPrimary }
                  ]}
                >
                  ${preset}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={styles.stepperRow}>
        <Pressable
          onPress={() => stepBy(-5)}
          accessibilityLabel="Decrease hourly rate by 5 dollars"
          style={[
            styles.stepBtn,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
          ]}
        >
          <Text style={[styles.stepSymbol, { color: colors.inkPrimary }]}>−</Text>
        </Pressable>

        <View
          style={[
            styles.inputShell,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
          ]}
        >
          <Text style={[styles.prefix, { color: colors.inkSecondary }]}>$</Text>
          <TextInput
            keyboardType="number-pad"
            value={String(value)}
            onChangeText={(txt) => {
              const digits = txt.replace(/[^0-9]/g, "");
              onChange(digits ? Number(digits) : 0);
            }}
            placeholder="0"
            placeholderTextColor={colors.inkSecondary}
            style={[styles.input, TABULAR_NUMS, { color: colors.inkPrimary }]}
          />
          <Text style={[styles.suffix, { color: colors.inkSecondary }]}>/hr</Text>
        </View>

        <Pressable
          onPress={() => stepBy(5)}
          accessibilityLabel="Increase hourly rate by 5 dollars"
          style={[
            styles.stepBtn,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline }
          ]}
        >
          <Text style={[styles.stepSymbol, { color: colors.inkPrimary }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.sm },
  presetRow: { flexDirection: "row", gap: SPACING.sm },
  presetBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  presetLabel: { fontSize: 13, fontWeight: "800" },
  stepperRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  stepBtn: {
    width: TOUCH_MIN_HEIGHT,
    height: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  stepSymbol: { fontSize: 20, fontWeight: "700" },
  inputShell: {
    flex: 1,
    height: TOUCH_MIN_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    flexDirection: "row",
    alignItems: "center"
  },
  prefix: { fontSize: 15, fontWeight: "700", marginRight: 4 },
  input: { flex: 1, fontSize: 16, fontWeight: "800", paddingVertical: 0 },
  suffix: { fontSize: 13, fontWeight: "600", marginLeft: 4 }
});

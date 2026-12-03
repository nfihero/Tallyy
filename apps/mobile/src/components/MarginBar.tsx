import { formatCents } from "@tally/ledger";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { RADIUS, SPACING, TABULAR_NUMS } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";

interface MarginBarProps {
  netCents: number;
  costCents: number;
  marginPct: number;
}

export function MarginBar({ netCents, costCents, marginPct }: MarginBarProps) {
  const { colors } = useTheme();
  const clamped = Math.min(100, Math.max(0, marginPct));

  return (
    <View style={[styles.wrapper, { borderTopColor: colors.borderHairline }]}>
      <View style={styles.row}>
        <Text style={[styles.netText, TABULAR_NUMS, { color: colors.statusProfit }]}>
          Net {formatCents(netCents)}{" "}
          <Text style={[styles.costText, { color: colors.inkSecondary }]}>
            · Cost {formatCents(costCents)}
          </Text>
        </Text>
        <Text style={[styles.pctText, TABULAR_NUMS, { color: colors.accentPrimary }]}>
          {clamped}% margin
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.bgSubtle }]}>
        <View
          style={[
            styles.fill,
            { backgroundColor: colors.accentPrimary, width: `${clamped}%` }
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 6
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  netText: { fontSize: 12, fontWeight: "700" },
  costText: { fontSize: 12, fontWeight: "500" },
  pctText: { fontSize: 12, fontWeight: "800" },
  track: {
    height: 5,
    borderRadius: RADIUS.pill,
    overflow: "hidden"
  },
  fill: {
    height: "100%",
    borderRadius: RADIUS.pill
  }
});

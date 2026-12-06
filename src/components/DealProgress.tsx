import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { dealProgressLabel, dealStages } from "../lib/deal-stages";
import type { Offer } from "../lib/offers";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";
import { type Colors, typography } from "../theme";
import { Text } from "./Typography";

type DealLike = Pick<
  Offer,
  "status" | "buyer_paid_at" | "buyer_received_at" | "seller_delivered_at" | "seller_payment_received_at"
>;

export { dealProgressLabel, dealStages };

/**
 * Deal progress. "compact" is four short bars for rows; "full" adds a dot and label per
 * stage for the offer page. Green is done by both people; amber is checked off by one
 * and waiting on the other; the next stage is outlined.
 */
export default function DealProgress({ offer, variant = "compact" }: { offer: DealLike; variant?: "compact" | "full" }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const stages = dealStages(offer);
  const nextIndex = stages.findIndex((s) => s.state === "todo");

  if (variant === "compact") {
    return (
      <View accessibilityLabel={dealProgressLabel(offer)} accessible style={styles.bars}>
        {stages.map((s, i) => (
          <View
            key={s.key}
            style={[styles.bar, s.state === "done" && styles.barDone, s.state === "pending" && styles.barPending, i === nextIndex && styles.barNext]}
          />
        ))}
      </View>
    );
  }

  return (
    <View accessibilityLabel={dealProgressLabel(offer)} accessible style={styles.full}>
      {stages.map((s, i) => (
        <View key={s.key} style={styles.stage}>
          <View style={styles.track}>
            <View style={[styles.line, i === 0 && styles.hidden, s.state === "done" && styles.lineDone]} />
            <View
              style={[styles.dot, s.state === "done" && styles.dotDone, s.state === "pending" && styles.dotPending, i === nextIndex && styles.dotNext]}
            >
              {s.state === "done" ? <Ionicons color={colors.onFill} name="checkmark" size={14} /> : null}
              {s.state === "pending" ? <Ionicons color={colors.warning} name="time" size={14} /> : null}
            </View>
            <View style={[styles.line, i === stages.length - 1 && styles.hidden, stages[i + 1]?.state === "done" && styles.lineDone]} />
          </View>
          <Text numberOfLines={1} style={[styles.label, s.state !== "todo" || i === nextIndex ? styles.labelStrong : null]}>
            {s.label}
          </Text>
          {s.state === "pending" ? (
            <Text numberOfLines={2} style={styles.waiting}>
              {`Waiting on\n${s.waitingOn}`}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const DOT = 24;

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    bars: { flexDirection: "row", gap: 3, width: 76 },
    bar: { backgroundColor: colors.surfaceStrong, borderRadius: 2, flex: 1, height: 4 },
    barDone: { backgroundColor: colors.success },
    barNext: { backgroundColor: colors.borderStrong },
    barPending: { backgroundColor: "#D99A1E" },
    full: { flexDirection: "row" },
    stage: { alignItems: "center", flex: 1, gap: 6 },
    track: { alignItems: "center", alignSelf: "stretch", flexDirection: "row" },
    line: { backgroundColor: colors.surfaceStrong, flex: 1, height: 2 },
    lineDone: { backgroundColor: colors.success },
    hidden: { opacity: 0 },
    dot: {
      alignItems: "center",
      backgroundColor: colors.background,
      borderColor: colors.surfaceStrong,
      borderRadius: DOT / 2,
      borderWidth: 2,
      height: DOT,
      justifyContent: "center",
      width: DOT,
    },
    dotDone: { backgroundColor: colors.successFill, borderColor: colors.successFill },
    dotNext: { borderColor: colors.text },
    dotPending: { backgroundColor: colors.warningSurface, borderColor: "#D99A1E" },
    label: { ...typography.label, color: colors.textSecondary, fontWeight: "500" },
    labelStrong: { color: colors.text, fontWeight: "600" },
    waiting: { alignSelf: "stretch", color: colors.warning, fontSize: 11, fontWeight: "600", lineHeight: 14, marginTop: -4, paddingHorizontal: 2, textAlign: "center" },
  });

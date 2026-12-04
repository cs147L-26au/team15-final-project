import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { isStepDone, type Offer } from "../lib/offers";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";
import { type Colors, typography } from "../theme";
import { Text } from "./Typography";

type DealLike = Pick<
  Offer,
  "status" | "buyer_paid_at" | "buyer_received_at" | "seller_delivered_at" | "seller_payment_received_at"
>;

/**
 * The four moments of a deal, in the order they usually happen. A stage is done when
 * either side has checked off its part of it.
 */
export function dealStages(offer: DealLike) {
  const done = offer.status === "completed";
  return [
    { key: "accepted", label: "Accepted", done: offer.status === "accepted" || done },
    { key: "paid", label: "Paid", done: done || isStepDone(offer, "paid") || isStepDone(offer, "payment_received") },
    { key: "handoff", label: "Handed off", done: done || isStepDone(offer, "delivered") || isStepDone(offer, "received") },
    { key: "done", label: "Done", done },
  ] as const;
}

/** How far along a deal is, as a sentence for screen readers. */
export function dealProgressLabel(offer: DealLike) {
  const stages = dealStages(offer);
  const doneCount = stages.filter((s) => s.done).length;
  const next = stages.find((s) => !s.done);
  return next ? `${doneCount} of 4 steps done. Next: ${next.label.toLowerCase()}.` : "All 4 steps done.";
}

/**
 * Deal progress. "compact" is four short bars for rows; "full" adds a dot and label per
 * stage for the offer page. Green shows what's done; the next stage is outlined.
 */
export default function DealProgress({ offer, variant = "compact" }: { offer: DealLike; variant?: "compact" | "full" }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const stages = dealStages(offer);
  const nextIndex = stages.findIndex((s) => !s.done);

  if (variant === "compact") {
    return (
      <View accessibilityLabel={dealProgressLabel(offer)} accessible style={styles.bars}>
        {stages.map((s, i) => (
          <View key={s.key} style={[styles.bar, s.done && styles.barDone, i === nextIndex && styles.barNext]} />
        ))}
      </View>
    );
  }

  return (
    <View accessibilityLabel={dealProgressLabel(offer)} accessible style={styles.full}>
      {stages.map((s, i) => (
        <View key={s.key} style={styles.stage}>
          <View style={styles.track}>
            <View style={[styles.line, i === 0 && styles.hidden, stages[i].done && styles.lineDone]} />
            <View style={[styles.dot, s.done && styles.dotDone, i === nextIndex && styles.dotNext]}>
              {s.done ? <Ionicons color={colors.onFill} name="checkmark" size={14} /> : null}
            </View>
            <View style={[styles.line, i === stages.length - 1 && styles.hidden, stages[i + 1]?.done && styles.lineDone]} />
          </View>
          <Text numberOfLines={1} style={[styles.label, (s.done || i === nextIndex) && styles.labelStrong]}>
            {s.label}
          </Text>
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
    label: { ...typography.label, color: colors.textSecondary, fontWeight: "500" },
    labelStrong: { color: colors.text, fontWeight: "600" },
  });

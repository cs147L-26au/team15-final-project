import { type ReactNode, useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  CONDITION_OPTIONS,
  DEFAULT_FILTERS,
  type ListingFilters,
  PRICE_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  toggleValue,
} from "../lib/listing-filters";
import { useSheetAnimation } from "../providers/AccessibilityProvider";

type Props = {
  visible: boolean;
  filters: ListingFilters;
  /** How many listings a set of filters would show, for the apply button. */
  countFor: (filters: ListingFilters) => number;
  onApply: (filters: ListingFilters) => void;
  onClose: () => void;
};

/** Bottom sheet for sort, price, condition, and availability. Changes apply on "Show". */
export default function ListingFiltersSheet({ visible, filters, countFor, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(filters);
  const sheetAnimation = useSheetAnimation();

  useEffect(() => {
    if (visible) setDraft(filters);
  }, [visible, filters]);

  const count = countFor(draft);

  return (
    <Modal animationType={sheetAnimation} onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close filters" onPress={onClose} style={StyleSheet.absoluteFill} />
        <SafeAreaView accessibilityViewIsModal edges={["bottom"]} style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>Filters</Text>
            <TouchableOpacity
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setDraft({ ...DEFAULT_FILTERS, tag: draft.tag })}
              style={styles.resetBtn}
            >
              <Text style={styles.resetText}>Reset</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} style={styles.scroll}>
            <Section title="Sort by">
              {SORT_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  onPress={() => setDraft({ ...draft, sort: option.value })}
                  role="radio"
                  selected={draft.sort === option.value}
                />
              ))}
            </Section>

            <Section title="Price">
              {PRICE_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  onPress={() => setDraft({ ...draft, price: option.value })}
                  role="radio"
                  selected={draft.price === option.value}
                />
              ))}
            </Section>

            <Section hint="Pick any" title="Condition">
              {CONDITION_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  onPress={() => setDraft({ ...draft, conditions: toggleValue(draft.conditions, option.value) })}
                  role="checkbox"
                  selected={draft.conditions.includes(option.value)}
                />
              ))}
            </Section>

            <Section hint="Pick any" title="Availability">
              {STATUS_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  onPress={() => setDraft({ ...draft, statuses: toggleValue(draft.statuses, option.value) })}
                  role="checkbox"
                  selected={draft.statuses.includes(option.value)}
                />
              ))}
            </Section>
          </ScrollView>

          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => onApply(draft)}
            style={styles.applyBtn}
          >
            <Text style={styles.applyText}>
              {count === 0 ? "No matching items" : `Show ${count} ${count === 1 ? "item" : "items"}`}
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
        {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
      </View>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

function Chip({
  label,
  selected,
  role,
  onPress,
}: {
  label: string;
  selected: boolean;
  role: "radio" | "checkbox";
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      accessibilityRole={role}
      accessibilityState={role === "radio" ? { selected } : { checked: selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: "rgba(0,0,0,0.35)", flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "85%",
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  handle: { alignSelf: "center", backgroundColor: "#DDDDDD", borderRadius: 3, height: 5, marginBottom: 8, width: 40 },
  header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  title: { color: "#111111", fontSize: 18, fontWeight: "700" },
  resetBtn: { justifyContent: "center", minHeight: 44, paddingLeft: 12 },
  resetText: { color: "#111111", fontSize: 15, textDecorationLine: "underline" },
  scroll: { flexGrow: 0 },
  body: { gap: 20, paddingBottom: 16, paddingTop: 4 },
  section: { gap: 10 },
  sectionHeader: { alignItems: "baseline", flexDirection: "row", justifyContent: "space-between" },
  sectionTitle: { color: "#111111", fontSize: 17, fontWeight: "600" },
  sectionHint: { color: "#767676", fontSize: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    alignItems: "center",
    borderColor: "#CFCFCF",
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 14,
  },
  chipSelected: { backgroundColor: "#111111", borderColor: "#111111" },
  chipText: { color: "#111111", fontSize: 14 },
  chipTextSelected: { color: "#FFFFFF", fontWeight: "600" },
  applyBtn: {
    alignItems: "center",
    backgroundColor: "#111111",
    borderRadius: 12,
    minHeight: 50,
    justifyContent: "center",
    marginBottom: 8,
    marginTop: 4,
  },
  applyText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
});

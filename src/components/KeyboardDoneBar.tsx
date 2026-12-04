import { InputAccessoryView, Keyboard, Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";

import { type Colors } from "../theme";
import { useThemedStyles } from "../providers/ThemeProvider";

/**
 * A "Done" bar above the iOS keyboard. Several iOS keyboards (the number pad,
 * multiline text, email and search) have no key that simply closes them, so
 * every text field links to one of these with `inputAccessoryViewID`.
 *
 * Render one per screen or modal that has text fields, with its own id, so the
 * bar is found inside modals as well as screens. Android has its own back key,
 * so nothing renders there.
 */
export function KeyboardDoneBar({ nativeID }: { nativeID: string }) {
  const styles = useThemedStyles(makeStyles);
  if (Platform.OS !== "ios") return null;

  return (
    <InputAccessoryView nativeID={nativeID}>
      <View style={styles.bar}>
        <TouchableOpacity
          accessibilityLabel="Done, hide keyboard"
          accessibilityRole="button"
          onPress={() => Keyboard.dismiss()}
          style={styles.done}
        >
          <Text style={styles.doneText}>Done</Text>
        </TouchableOpacity>
      </View>
    </InputAccessoryView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  bar: {
    alignItems: "flex-end",
    backgroundColor: colors.surfaceMuted,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    paddingHorizontal: 8,
  },
  done: { alignItems: "center", justifyContent: "center", minHeight: 44, minWidth: 64 },
  doneText: { color: colors.text, fontSize: 16, fontWeight: "600" },
});

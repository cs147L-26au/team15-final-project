import { type ComponentRef, useEffect, useRef, useState } from "react";
import { Keyboard, type KeyboardEvent, Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";

import { type Colors } from "../theme";
import { useThemedStyles } from "../providers/ThemeProvider";

type Props = {
  /** Kept so existing fields can still link to it; the bar no longer depends on it. */
  nativeID?: string;
  /**
   * "inline": render as the last child inside a KeyboardAvoidingView. The view already
   * lifts its content above the keyboard, so the bar takes the space right on top of it
   * and covers nothing.
   * "overlay": float at the keyboard's top edge, for screens and dialogs without a
   * KeyboardAvoidingView. Place it as the last child of the screen or modal.
   */
  placement?: "inline" | "overlay";
};

/**
 * A "Done" bar above the iOS keyboard. Several iOS keyboards (the number pad,
 * multiline text, email and search) have no key that simply closes them, so every
 * screen and sheet with text fields renders one of these.
 *
 * It follows the keyboard's own show and hide events instead of iOS's
 * InputAccessoryView, which does not appear reliably inside modals (sheets and
 * dialogs). Android has a system back key that closes the keyboard, so nothing
 * renders there.
 */
export function KeyboardDoneBar({ placement = "overlay" }: Props) {
  const styles = useThemedStyles(makeStyles);
  const [keyboardTop, setKeyboardTop] = useState<number | null>(null);
  const [offset, setOffset] = useState<number | null>(null);
  const layer = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (Platform.OS !== "ios") return;
    const show = (e: KeyboardEvent) => setKeyboardTop(e.endCoordinates.screenY);
    const subs = [
      Keyboard.addListener("keyboardWillShow", show),
      Keyboard.addListener("keyboardWillChangeFrame", show),
      // Measure again once the keyboard and any lifted sheet have settled.
      Keyboard.addListener("keyboardDidShow", (e) => {
        show(e);
        measure(e.endCoordinates.screenY);
      }),
      Keyboard.addListener("keyboardWillHide", () => {
        setKeyboardTop(null);
        setOffset(null);
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);

  /** Distance from the bottom of this screen or modal up to the keyboard's top edge. */
  function measure(top = keyboardTop) {
    if (top == null) return;
    layer.current?.measureInWindow((_x, y, _w, height) => setOffset(Math.max(0, y + height - top)));
  }

  if (Platform.OS !== "ios" || keyboardTop == null) return null;

  const bar = (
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
  );

  if (placement === "inline") return bar;

  return (
    <View onLayout={() => measure()} pointerEvents="box-none" ref={layer} style={StyleSheet.absoluteFill}>
      {offset != null ? <View style={[styles.floating, { bottom: offset }]}>{bar}</View> : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  bar: {
    alignItems: "flex-end",
    backgroundColor: colors.surfaceMuted,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
  },
  floating: { left: 0, position: "absolute", right: 0 },
  done: { alignItems: "center", justifyContent: "center", minHeight: 44, minWidth: 64 },
  doneText: { color: colors.text, fontSize: 16, fontWeight: "600" },
});

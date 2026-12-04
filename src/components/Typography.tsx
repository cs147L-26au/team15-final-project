import type { ComponentProps, ComponentRef } from "react";
import {
  StyleSheet,
  Text as RNText,
  type TextProps,
  TextInput as RNTextInput,
  type TextStyle,
} from "react-native";

import { fonts } from "../theme";

// Plus Jakarta Sans ships as one file per weight, and Android ignores fontWeight
// for custom fonts. These drop-in Text and TextInput components read the style's
// fontWeight and pick the matching file, so screens keep writing ordinary styles.

const FAMILY_BY_WEIGHT: Record<string, string> = {
  "100": fonts.regular,
  "200": fonts.regular,
  "300": fonts.regular,
  "400": fonts.regular,
  normal: fonts.regular,
  "500": fonts.medium,
  "600": fonts.semibold,
  "700": fonts.bold,
  bold: fonts.bold,
  "800": fonts.extrabold,
  "900": fonts.extrabold,
};

/** The style with Plus Jakarta Sans at the right weight, unless it names another font. */
export function withBrandFont(style: TextProps["style"]): TextStyle {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  if (flat.fontFamily) return flat;
  const { fontWeight, ...rest } = flat;
  return { ...rest, fontFamily: FAMILY_BY_WEIGHT[String(fontWeight ?? "400")] ?? fonts.regular };
}

// React 19 passes `ref` as an ordinary prop, so it reaches the native component as-is.
export function Text({ style, ...props }: ComponentProps<typeof RNText>) {
  return <RNText {...props} style={withBrandFont(style)} />;
}
export type Text = ComponentRef<typeof RNText>;

export function TextInput({ style, ...props }: ComponentProps<typeof RNTextInput>) {
  return <RNTextInput {...props} style={withBrandFont(style)} />;
}
export type TextInput = ComponentRef<typeof RNTextInput>;

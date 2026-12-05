import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, Text as SvgText } from "react-native-svg";

import { authColors, fonts } from "../theme";
import { Text } from "./Typography";
import Wordmark from "./Wordmark";

// The approved composition is drawn on a 200 × 120 grid: the wordmark at 72 with its
// baseline at y 77, a small price tag centered near (167, 26) and turned 16°, and the
// label below at y 102. Everything here scales from that grid to the given width.
const GRID_W = 200;
const WORD_SIZE = 72;
const TAG = { cx: 167, cy: 26, w: 38, h: 22 };

type Props = {
  /** Width the composition fills, usually the screen width minus the hero padding. */
  width: number;
  /** "WELCOME BACK." on sign-in, "LET'S GET YOU STARTED." on registration. */
  label: string;
  /** The page ground, used for the tag's dollar sign. */
  ground: string;
};

/**
 * Sign-in and registration hero: an oversized ivory "selli." with a small tilted
 * price tag at its upper right, and a spaced uppercase label below. Nothing else.
 */
export default function AuthHero({ width, label, ground }: Props) {
  const k = width / GRID_W;
  const wordSize = WORD_SIZE * k;
  const tagW = TAG.w * k;
  const tagH = TAG.h * k;
  return (
    <View style={{ width }}>
      <View style={{ height: 84 * k }}>
        {/* The wordmark's text box starts above its baseline; this lines the baseline up with y 77. */}
        <View style={{ left: 11 * k - wordSize * 0.03, position: "absolute", top: 77 * k - wordSize * 0.98 }}>
          <Wordmark color={authColors.text} dotColor={authColors.dot} size={wordSize} tracking={-5 / WORD_SIZE} />
        </View>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            height: tagH,
            left: (TAG.cx - TAG.w / 2) * k,
            position: "absolute",
            top: (TAG.cy - TAG.h / 2) * k,
            transform: [{ rotate: "16deg" }],
            width: tagW,
          }}
        >
          <Svg height={tagH} viewBox={`0 0 ${TAG.w} ${TAG.h}`} width={tagW}>
            {/* A flat tag: rounded body, pointed right end, a string hole. */}
            <Path d="M4 0 H28 L38 11 L28 22 H4 A4 4 0 0 1 0 18 V4 A4 4 0 0 1 4 0 Z" fill={authColors.text} />
            <Circle cx={29.5} cy={11} fill={ground} r={2.4} />
            <SvgText fill={ground} fontFamily={fonts.extrabold} fontSize={15} textAnchor="middle" x={14} y={16.5}>
              $
            </SvgText>
          </Svg>
        </View>
      </View>
      <Text style={[styles.label, { marginLeft: 15 * k - 1, marginTop: 4 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: authColors.soft, fontSize: 13, fontWeight: "700", letterSpacing: 2.2, textTransform: "uppercase" },
});

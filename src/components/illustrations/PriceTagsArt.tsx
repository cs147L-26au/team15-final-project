import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";

import { fonts } from "../../theme";
import { STROKE, useIllustrationPalette } from "./palette";

/** Empty Offers: two price tags on a string, with a sparkle. Decorative. */
export default function PriceTagsArt({ width = 168 }: { width?: number }) {
  const p = useIllustrationPalette();
  const line = { stroke: p.stroke, strokeWidth: STROKE * 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <Svg
      accessibilityElementsHidden
      height={width * (120 / 168)}
      importantForAccessibility="no-hide-descendants"
      viewBox="0 0 168 120"
      width={width}
    >
      {/* soft ground */}
      <Circle cx={86} cy={64} fill={p.accentSoft} r={46} />
      {/* string */}
      <Path d="M36 24 C52 18 60 30 66 44" fill="none" {...line} strokeWidth={STROKE * 1.2} />
      {/* back tag */}
      <G rotation={-16} origin="72, 58">
        <Path d="M44 40 H88 L104 58 L88 76 H44 A6 6 0 0 1 38 70 V46 A6 6 0 0 1 44 40 Z" fill={p.fill} {...line} />
        <Circle cx={91} cy={58} fill="none" r={4} {...line} strokeWidth={STROKE * 1.2} />
        <Path d="M50 52 H74 M50 63 H66" {...line} strokeWidth={STROKE * 1.2} />
      </G>
      {/* front tag */}
      <G rotation={12} origin="96, 74">
        <Path d="M66 56 H110 L126 74 L110 92 H66 A6 6 0 0 1 60 86 V62 A6 6 0 0 1 66 56 Z" fill={p.accent} {...line} />
        <Circle cx={113} cy={74} fill={p.fill} r={4} {...line} strokeWidth={STROKE * 1.2} />
        <SvgText fill={p.fill} fontFamily={fonts.extrabold} fontSize={24} textAnchor="middle" x={86} y={83}>
          $
        </SvgText>
      </G>
      {/* sparkles */}
      <Path d="M140 18 Q142 28 152 30 Q142 32 140 42 Q138 32 128 30 Q138 28 140 18 Z" fill={p.accent} />
      <Path d="M28 74 V86 M22 80 H34" {...line} stroke={p.green} strokeWidth={STROKE * 1.4} />
      <Circle cx={148} cy={92} fill={p.stroke} r={2.4} />
    </Svg>
  );
}

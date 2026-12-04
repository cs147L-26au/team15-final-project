import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import { expressive, fonts } from "../../theme";

// Expressive: two tilted listing cards with price tags, on a Cardinal ground.
// Drawn for the inverted onboarding page, so its colors are fixed rather than themed.
const INK = "#2A1A18";
const IVORY = expressive.ivory;

/** Welcome screen art: two listing cards, a lamp and a chair, with sparkles. Decorative. */
export default function WelcomeArt({ width = 300 }: { width?: number }) {
  const line = { stroke: INK, strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <Svg
      accessibilityElementsHidden
      height={width * (290 / 320)}
      importantForAccessibility="no-hide-descendants"
      viewBox="0 0 320 290"
      width={width}
    >
      <Circle cx={172} cy={146} fill="#A32A2A" r={118} />

      {/* Lamp card */}
      <G rotation={-11} origin="118, 146">
        <Rect fill={IVORY} height={176} rx={16} width={136} x={50} y={58} {...line} />
        <Rect fill="#E2B9B2" height={108} rx={8} width={108} x={64} y={72} />
        <Path d="M90 132 C90 108 104 96 118 96 C132 96 146 108 146 132 Z" fill="#B65C52" {...line} strokeWidth={3.5} />
        <Line x1={118} x2={118} y1={132} y2={160} {...line} strokeWidth={3.5} />
        <Rect fill="#7A3E2E" height={7} rx={3.5} width={40} x={98} y={159} {...line} strokeWidth={3} />
        <SvgText fill={expressive.cardinal} fontFamily={fonts.extrabold} fontSize={26} x={66} y={214}>
          $23
        </SvgText>
      </G>

      {/* Chair card */}
      <G rotation={9} origin="214, 170">
        <Rect fill={IVORY} height={176} rx={16} width={136} x={146} y={86} {...line} />
        <Rect fill="#C5D3C6" height={108} rx={8} width={108} x={160} y={100} />
        <Rect fill="#A87A55" height={34} rx={3} width={44} x={192} y={116} {...line} strokeWidth={3.5} />
        <Rect fill="#8C6143" height={10} rx={3} width={56} x={186} y={150} {...line} strokeWidth={3.5} />
        <Line x1={192} x2={189} y1={160} y2={192} {...line} strokeWidth={3.5} />
        <Line x1={236} x2={239} y1={160} y2={192} {...line} strokeWidth={3.5} />
        <SvgText fill={expressive.cardinal} fontFamily={fonts.extrabold} fontSize={26} x={162} y={242}>
          $30
        </SvgText>
      </G>

      {/* Sparkles */}
      <Path d="M276 34 V70 M258 52 H294" stroke={expressive.glow} strokeLinecap="round" strokeWidth={6} />
      <Path d="M44 236 V264 M30 250 H58" stroke={expressive.glow} strokeLinecap="round" strokeWidth={5} />
      <Circle cx={292} cy={232} fill={expressive.glow} r={5} />
    </Svg>
  );
}

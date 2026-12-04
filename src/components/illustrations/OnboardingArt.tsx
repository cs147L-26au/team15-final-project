import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import { expressive, fonts } from "../../theme";

// Expressive onboarding drawings, one per page, in the same hand as WelcomeArt:
// thick ink outlines, ivory cards tilted a few degrees, a lighter disc of the page's
// ground behind them, and warm "glow" sparkles. Colors are fixed because the grounds
// are the same in light and dark mode.

const INK = "#2A1A18";
const IVORY = expressive.ivory;
const GLOW = expressive.glow;

type ArtProps = { width?: number };

function frame(width: number) {
  return {
    accessibilityElementsHidden: true,
    height: width * (290 / 320),
    importantForAccessibility: "no-hide-descendants" as const,
    viewBox: "0 0 320 290",
    width,
  };
}

const line = { stroke: INK, strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** How it works (green): a folded campus map with a walking path to a pin, and a listing card handed over. */
export function HandoffArt({ width = 300 }: ArtProps) {
  return (
    <Svg {...frame(width)}>
      <Circle cx={160} cy={146} fill="#1F7064" r={118} />

      {/* Folded map */}
      <G rotation={-8} origin="150, 160">
        <Path d="M48 112 L104 92 L160 112 L216 92 V214 L160 234 L104 214 L48 234 Z" fill={IVORY} {...line} />
        <Path d="M104 92 V214 M160 112 V234" {...line} strokeWidth={3} />
        <Path d="M60 150 C80 146 92 160 104 166 M160 140 C176 130 196 136 208 126" stroke="#CFDFD6" strokeLinecap="round" strokeWidth={10} fill="none" />
        <Path d="M70 206 C92 196 104 206 124 188 C142 172 154 184 172 166 C184 154 192 156 198 146" fill="none" stroke={expressive.green} strokeDasharray="2 12" strokeLinecap="round" strokeWidth={6} />
      </G>

      {/* Pin */}
      <Path d="M206 146 C190 130 186 120 186 108 C186 92 196 80 210 80 C224 80 234 92 234 108 C234 120 230 130 214 146 Z" fill={expressive.cardinal} {...line} />
      <Circle cx={210} cy={108} fill={IVORY} r={9} {...line} strokeWidth={3} />

      {/* Listing card */}
      <G rotation={10} origin="250, 206">
        <Rect fill={IVORY} height={92} rx={12} width={74} x={214} y={160} {...line} />
        <Rect fill="#E2B9B2" height={44} rx={6} width={58} x={222} y={168} />
        <Rect fill="#B65C52" height={20} rx={3} width={26} x={238} y={178} {...line} strokeWidth={3} />
        <Line x1={240} x2={238} y1={198} y2={208} {...line} strokeWidth={3} />
        <Line x1={262} x2={264} y1={198} y2={208} {...line} strokeWidth={3} />
        <SvgText fill={expressive.cardinal} fontFamily={fonts.extrabold} fontSize={20} x={224} y={240}>
          $18
        </SvgText>
      </G>

      <Path d="M262 34 V66 M246 50 H278" stroke={GLOW} strokeLinecap="round" strokeWidth={6} />
      <Path d="M36 64 V88 M24 76 H48" stroke={GLOW} strokeLinecap="round" strokeWidth={5} />
      <Circle cx={56} cy={262} fill={GLOW} r={5} />
    </Svg>
  );
}

/** Item alerts (burgundy): a big ringing bell, and a new-listing notification card sliding in. */
export function AlertsHeroArt({ width = 300 }: ArtProps) {
  return (
    <Svg {...frame(width)}>
      <Circle cx={160} cy={146} fill="#7B3843" r={118} />

      <G rotation={-12} origin="138, 132">
        <Path d="M78 186 C88 172 90 158 90 132 C90 98 110 76 138 76 C166 76 186 98 186 132 C186 158 188 172 198 186 Z" fill={IVORY} {...line} />
        <Path d="M116 196 C120 212 156 212 160 196" fill={IVORY} {...line} />
        <Circle cx={138} cy={68} fill={IVORY} r={9} {...line} />
        <Path d="M108 134 C108 112 120 100 134 98" fill="none" stroke="#E2B9B2" strokeLinecap="round" strokeWidth={8} />
        <Rect fill={expressive.cardinal} height={10} rx={5} width={128} x={74} y={182} {...line} strokeWidth={3.5} />
      </G>

      {/* ringing */}
      <Path d="M54 104 C44 118 44 138 52 152 M226 70 C240 82 246 100 242 118" fill="none" stroke={GLOW} strokeLinecap="round" strokeWidth={6} />

      {/* notification card */}
      <G rotation={6} origin="224, 226">
        <Rect fill={IVORY} height={58} rx={14} width={136} x={156} y={196} {...line} />
        <Rect fill="#C5D3C6" height={38} rx={8} width={38} x={166} y={206} />
        <Path d="M176 236 V214 H194 V236" fill="none" {...line} strokeWidth={3} />
        <Path d="M172 222 H198" {...line} strokeWidth={3} />
        <Path d="M214 214 H272 M214 230 H248" {...line} strokeWidth={4} />
        <Circle cx={284} cy={200} fill={expressive.cardinal} r={9} {...line} strokeWidth={3} />
      </G>

      <Path d="M270 28 V58 M255 43 H285" stroke={GLOW} strokeLinecap="round" strokeWidth={6} />
      <Circle cx={40} cy={232} fill={GLOW} r={5} />
    </Svg>
  );
}

/** Community norms (charcoal): a seal with a green check and two ribbons. */
export function NormsArt({ width = 300 }: ArtProps) {
  return (
    <Svg {...frame(width)}>
      <Circle cx={160} cy={146} fill="#3B3633" r={118} />

      {/* Badge */}
      <Path
        d="M160 52 L176 66 L198 62 L204 84 L224 94 L216 114 L226 134 L206 146 L204 168 L182 168 L168 184 L152 170 L130 174 L124 152 L104 142 L112 122 L102 102 L122 90 L124 68 L146 70 Z"
        fill={IVORY}
        {...line}
      />
      <Circle cx={164} cy={118} fill={expressive.green} r={40} {...line} />
      <Path d="M146 118 L159 131 L184 104" fill="none" stroke={IVORY} strokeLinecap="round" strokeLinejoin="round" strokeWidth={9} />

      {/* Ribbons */}
      <Path d="M132 166 L116 236 L136 226 L146 246 L158 178" fill={expressive.cardinal} {...line} />
      <Path d="M188 166 L206 234 L186 226 L178 246 L168 180" fill={expressive.burgundy} {...line} />

      <Path d="M262 60 V92 M246 76 H278" stroke={GLOW} strokeLinecap="round" strokeWidth={6} />
      <Path d="M52 196 V220 M40 208 H64" stroke={GLOW} strokeLinecap="round" strokeWidth={5} />
      <Circle cx={258} cy={226} fill={GLOW} r={5} />
      <Circle cx={60} cy={92} fill={GLOW} r={4} />
    </Svg>
  );
}

import type { ReactNode } from "react";
import Svg, { Circle, G, Line, Path, Rect } from "react-native-svg";

import { STROKE, useIllustrationPalette, type IllustrationPalette } from "./palette";

// Empty-state drawings. One family with PriceTagsArt: a soft round ground, one object
// tilted a few degrees, one accent, a sparkle and a dot. Each object says what the empty
// screen is for: a bell for alerts, saved cards for collections, a bag for purchases.

type ArtProps = { width?: number };

function Frame({ width = 168, ground, children }: ArtProps & { ground: string; children: ReactNode }) {
  return (
    <Svg
      accessibilityElementsHidden
      height={width * (120 / 168)}
      importantForAccessibility="no-hide-descendants"
      viewBox="0 0 168 120"
      width={width}
    >
      <Circle cx={86} cy={64} fill={ground} r={46} />
      {children}
    </Svg>
  );
}

const lineOf = (p: IllustrationPalette, weight = 1.6) => ({
  stroke: p.stroke,
  strokeWidth: STROKE * weight,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

function Sparkle({ x, y, color }: { x: number; y: number; color: string }) {
  return <Path d={`M${x} ${y - 12} Q${x + 2} ${y - 2} ${x + 12} ${y} Q${x + 2} ${y + 2} ${x} ${y + 12} Q${x - 2} ${y + 2} ${x - 12} ${y} Q${x - 2} ${y - 2} ${x} ${y - 12} Z`} fill={color} />;
}

/** Item alerts: a ringing bell with a small price tag. */
export function AlertsArt({ width }: ArtProps) {
  const p = useIllustrationPalette();
  const line = lineOf(p);
  return (
    <Frame ground={p.accentSoft} width={width}>
      <G rotation={-12} origin="84, 64">
        <Path d="M60 82 C64 76 64 70 64 58 C64 44 72 34 84 34 C96 34 104 44 104 58 C104 70 104 76 108 82 Z" fill={p.fill} {...line} />
        <Path d="M76 88 C78 94 90 94 92 88" fill="none" {...line} />
        <Circle cx={84} cy={30} fill={p.fill} r={4} {...line} strokeWidth={STROKE * 1.2} />
        <Path d="M70 62 C70 52 76 46 82 45" fill="none" stroke={p.accent} strokeLinecap="round" strokeWidth={STROKE * 1.6} />
      </G>
      {/* ringing */}
      <Path d="M44 46 C40 52 40 60 43 66 M120 38 C126 44 128 52 126 60" fill="none" {...line} strokeWidth={STROKE * 1.3} />
      {/* tag */}
      <G rotation={14} origin="122, 84">
        <Path d="M108 74 H128 L136 84 L128 94 H108 A4 4 0 0 1 104 90 V78 A4 4 0 0 1 108 74 Z" fill={p.accent} {...line} strokeWidth={STROKE * 1.3} />
        <Circle cx={129} cy={84} fill={p.fill} r={2.6} />
      </G>
      <Sparkle color={p.accent} x={140} y={28} />
      <Circle cx={30} cy={92} fill={p.stroke} r={2.4} />
    </Frame>
  );
}

/** Collections and saved items: three fanned listing cards, the front one bookmarked. */
export function CollectionsArt({ width }: ArtProps) {
  const p = useIllustrationPalette();
  const line = lineOf(p);
  return (
    <Frame ground={p.accentSoft} width={width}>
      <G rotation={-16} origin="70, 70">
        <Rect fill={p.greenSoft} height={58} rx={7} width={44} x={48} y={38} {...line} />
      </G>
      <G rotation={14} origin="104, 70">
        <Rect fill={p.fill} height={58} rx={7} width={44} x={82} y={38} {...line} />
      </G>
      <G rotation={-2} origin="86, 66">
        <Rect fill={p.fill} height={62} rx={7} width={48} x={62} y={34} {...line} />
        <Rect fill={p.accentSoft} height={30} rx={4} width={36} x={68} y={40} />
        <Path d="M74 78 H96 M74 86 H88" {...line} strokeWidth={STROKE * 1.2} />
        <Path d="M96 30 V48 L101 44 L106 48 V30 Z" fill={p.accent} {...line} strokeWidth={STROKE * 1.2} />
      </G>
      <Sparkle color={p.accent} x={140} y={26} />
      <Path d="M28 74 V86 M22 80 H34" {...line} stroke={p.green} strokeWidth={STROKE * 1.4} />
      <Circle cx={148} cy={94} fill={p.stroke} r={2.4} />
    </Frame>
  );
}

/** Purchases: a paper shopping bag with a green check. */
export function PurchasesArt({ width }: ArtProps) {
  const p = useIllustrationPalette();
  const line = lineOf(p);
  return (
    <Frame ground={p.greenSoft} width={width}>
      <G rotation={-6} origin="84, 66">
        <Path d="M60 44 H108 L112 98 H56 Z" fill={p.fill} {...line} />
        <Path d="M72 52 V42 C72 32 78 26 84 26 C90 26 96 32 96 42 V52" fill="none" {...line} />
        <Path d="M60 56 H108" stroke={p.accent} strokeLinecap="round" strokeWidth={STROKE * 1.6} />
      </G>
      <Circle cx={112} cy={88} fill={p.green} r={14} {...line} strokeWidth={STROKE * 1.3} />
      <Path d="M105 88 L110 93 L119 83" fill="none" stroke={p.fill} strokeLinecap="round" strokeLinejoin="round" strokeWidth={STROKE * 1.7} />
      <Sparkle color={p.green} x={36} y={34} />
      <Circle cx={146} cy={40} fill={p.stroke} r={2.4} />
    </Frame>
  );
}

/** No search results: a magnifying glass over an empty, dashed listing card. */
export function SearchArt({ width }: ArtProps) {
  const p = useIllustrationPalette();
  const line = lineOf(p);
  return (
    <Frame ground={p.accentSoft} width={width}>
      <G rotation={-8} origin="76, 64">
        <Rect fill={p.fill} height={62} rx={8} width={50} x={50} y={32} {...line} strokeDasharray="5 6" />
      </G>
      <G rotation={8} origin="104, 74">
        <Circle cx={98} cy={66} fill={p.fill} fillOpacity={0.85} r={20} {...line} />
        <Line x1={112} x2={128} y1={80} y2={96} {...line} strokeWidth={STROKE * 2.6} />
        <Path d="M88 60 C90 54 96 51 101 52" fill="none" stroke={p.accent} strokeLinecap="round" strokeWidth={STROKE * 1.5} />
      </G>
      <Sparkle color={p.accent} x={138} y={30} />
      <Circle cx={32} cy={90} fill={p.stroke} r={2.4} />
    </Frame>
  );
}

/** Nothing listed yet: a phone camera framing a price tag. */
export function ListingsArt({ width }: ArtProps) {
  const p = useIllustrationPalette();
  const line = lineOf(p);
  return (
    <Frame ground={p.accentSoft} width={width}>
      <G rotation={-8} origin="84, 66">
        <Rect fill={p.fill} height={50} rx={10} width={72} x={48} y={42} {...line} />
        <Path d="M68 42 L72 34 H90 L94 42" fill={p.fill} {...line} />
        <Circle cx={84} cy={67} fill={p.accentSoft} r={15} {...line} />
        <Circle cx={84} cy={67} fill={p.accent} r={6} />
        <Circle cx={110} cy={52} fill={p.stroke} r={2.2} />
      </G>
      <Sparkle color={p.accent} x={136} y={28} />
      <Path d="M30 70 V82 M24 76 H36" {...line} stroke={p.green} strokeWidth={STROKE * 1.4} />
      <Circle cx={142} cy={96} fill={p.stroke} r={2.4} />
    </Frame>
  );
}

/** Pickup spots: a pin on a folded campus map with a walking path. */
export function PickupArt({ width }: ArtProps) {
  const p = useIllustrationPalette();
  const line = lineOf(p);
  return (
    <Frame ground={p.greenSoft} width={width}>
      <G rotation={-6} origin="84, 72">
        <Path d="M46 56 L70 48 L96 56 L122 48 V94 L96 102 L70 94 L46 102 Z" fill={p.fill} {...line} />
        <Path d="M70 48 V94 M96 56 V102" {...line} strokeWidth={STROKE * 1.1} />
        <Path d="M56 90 C66 80 74 86 84 76 C92 68 100 74 108 66" fill="none" stroke={p.green} strokeDasharray="1 7" strokeLinecap="round" strokeWidth={STROKE * 2} />
      </G>
      <Path d="M108 64 C100 56 98 50 98 44 C98 36 104 30 110 30 C116 30 122 36 122 44 C122 50 120 56 112 64 Z" fill={p.accent} {...line} />
      <Circle cx={110} cy={44} fill={p.fill} r={4.5} />
      <Sparkle color={p.accent} x={36} y={36} />
      <Circle cx={146} cy={92} fill={p.stroke} r={2.4} />
    </Frame>
  );
}

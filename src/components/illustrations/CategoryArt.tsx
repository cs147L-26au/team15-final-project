import Svg, { Circle, G, Line, Path, Rect } from "react-native-svg";

import type { CategoryArtKey } from "../../lib/categories";
import { STROKE, useIllustrationPalette, type IllustrationPalette } from "./palette";

// Small object drawings for categories and for listings without photos.
// One 32×32 grid, one outline weight, one accent each, tilted a few degrees.


function shapes(key: CategoryArtKey, p: IllustrationPalette) {
  const line = { stroke: p.stroke, strokeWidth: STROKE, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (key) {
    case "all":
      return (
        <G>
          <Rect {...line} fill={p.fill} height={8} rx={2.2} width={8} x={7} y={7} />
          <Rect {...line} fill={p.accent} height={8} rx={2.2} width={8} x={17} y={7} />
          <Rect {...line} fill={p.fill} height={8} rx={2.2} width={8} x={7} y={17} />
          <Rect {...line} fill={p.fill} height={8} rx={2.2} width={8} x={17} y={17} />
        </G>
      );
    case "furniture":
      return (
        <G rotation={-6} origin="16, 16">
          <Rect {...line} fill={p.fill} height={10} rx={1.6} width={11} x={10.5} y={5} />
          <Rect {...line} fill={p.accent} height={4} rx={1.2} width={15} x={8.5} y={15} />
          <Line {...line} x1={10.5} x2={9.5} y1={19} y2={27} />
          <Line {...line} x1={21.5} x2={22.5} y1={19} y2={27} />
          <Line {...line} x1={10.2} x2={21.8} y1={23} y2={23} />
        </G>
      );
    case "clothing":
      return (
        <G rotation={5} origin="16, 16">
          <Path
            {...line}
            d="M12 6 L6.5 9 L8.5 14 L10.5 13 V26 H21.5 V13 L23.5 14 L25.5 9 L20 6 C19 8 17.6 9 16 9 C14.4 9 13 8 12 6 Z"
            fill={p.fill}
          />
          <Path d="M13.5 17 H18.5" stroke={p.accent} strokeLinecap="round" strokeWidth={STROKE} />
        </G>
      );
    case "electronics":
      return (
        <G rotation={-5} origin="16, 16">
          <Path {...line} d="M7.5 19 V16 A8.5 8.5 0 0 1 24.5 16 V19" fill="none" />
          <Rect {...line} fill={p.accent} height={8.5} rx={2.4} width={5} x={5.5} y={17.5} />
          <Rect {...line} fill={p.fill} height={8.5} rx={2.4} width={5} x={21.5} y={17.5} />
        </G>
      );
    case "appliances":
      return (
        <G rotation={4} origin="16, 16">
          <Rect {...line} fill={p.fill} height={21} rx={2.4} width={13} x={9.5} y={5.5} />
          <Line {...line} x1={9.5} x2={22.5} y1={13} y2={13} />
          <Line stroke={p.accent} strokeLinecap="round" strokeWidth={STROKE + 0.4} x1={19.5} x2={19.5} y1={8} y2={10.5} />
          <Line stroke={p.accent} strokeLinecap="round" strokeWidth={STROKE + 0.4} x1={19.5} x2={19.5} y1={15.5} y2={19.5} />
        </G>
      );
    case "decor":
      return (
        <G rotation={-4} origin="16, 16">
          <Path {...line} d="M8 15 C8 9.5 11.6 6 16 6 C20.4 6 24 9.5 24 15 Z" fill={p.accentSoft} />
          <Line {...line} x1={16} x2={16} y1={15} y2={24} />
          <Rect {...line} fill={p.fill} height={3} rx={1.5} width={11} x={10.5} y={24} />
        </G>
      );
    case "books":
      return (
        <G rotation={-3} origin="16, 16">
          <Rect {...line} fill={p.fill} height={5} rx={1} width={18} x={7} y={21} />
          <Rect {...line} fill={p.accent} height={5} rx={1} width={15} x={9} y={15.5} />
          <G rotation={-9} origin="15, 12">
            <Rect {...line} fill={p.fill} height={5} rx={1} width={13} x={8.5} y={9.5} />
          </G>
        </G>
      );
    case "kitchenware":
      return (
        <G rotation={-5} origin="16, 16">
          <Rect {...line} fill={p.fill} height={14} rx={2.4} width={13} x={7.5} y={11} />
          <Path {...line} d="M20.5 14 H22.5 A3.2 3.2 0 0 1 22.5 20.4 H20.5" fill="none" />
          <Path d="M12 5.5 C11 7 13 8 12 9.5 M16 5.5 C15 7 17 8 16 9.5" fill="none" stroke={p.accent} strokeLinecap="round" strokeWidth={STROKE - 0.2} />
        </G>
      );
    case "free":
      return (
        <G rotation={-6} origin="16, 16">
          <Rect {...line} fill={p.greenSoft} height={11} rx={1.4} width={17} x={7.5} y={14.5} />
          <Rect {...line} fill={p.fill} height={4.5} rx={1.2} width={19} x={6.5} y={10} />
          <Line stroke={p.green} strokeWidth={STROKE + 0.4} x1={16} x2={16} y1={10} y2={25.5} />
          <Path {...line} d="M16 10 C13 6 10 7.5 12 10 M16 10 C19 6 22 7.5 20 10" fill="none" />
        </G>
      );
    case "moving":
      return (
        <G rotation={-4} origin="16, 16">
          <Path {...line} d="M6 11 L16 6.5 L26 11 L16 15.5 Z" fill={p.fill} />
          <Path {...line} d="M6 11 V21.5 L16 26 V15.5 M26 11 V21.5 L16 26" fill="none" />
          <Line stroke={p.accent} strokeLinecap="round" strokeWidth={STROKE + 0.4} x1={11} x2={21} y1={8.8} y2={13.3} />
        </G>
      );
    case "services":
      return (
        <G rotation={-8} origin="16, 16">
          <Path
            {...line}
            d="M21.5 6.2 A5.2 5.2 0 0 0 16.4 13.5 L7.6 22.3 A2.1 2.1 0 0 0 10.6 25.3 L19.4 16.5 A5.2 5.2 0 0 0 26.7 11.4 L23.6 14.4 L20.6 13.3 L19.5 10.3 Z"
            fill={p.fill}
          />
          <Circle cx={9.1} cy={23.8} fill={p.accent} r={1.1} />
        </G>
      );
    default:
      return (
        <G rotation={-10} origin="16, 16">
          <Path {...line} d="M6 16 L15 7 H25 V17 L16 26 Z" fill={p.accentSoft} />
          <Circle cx={20.5} cy={11.5} fill={p.fill} r={1.6} stroke={p.stroke} strokeWidth={STROKE - 0.4} />
        </G>
      );
  }
}

/** A category drawing at the given size (points). Decorative: label it with text beside it. */
export default function CategoryArt({ art, size = 30 }: { art: CategoryArtKey; size?: number }) {
  const palette = useIllustrationPalette();
  return (
    <Svg accessibilityElementsHidden height={size} importantForAccessibility="no-hide-descendants" viewBox="0 0 32 32" width={size}>
      {shapes(art, palette)}
    </Svg>
  );
}

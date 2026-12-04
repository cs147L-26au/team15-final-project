import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";

import { useThemedStyles } from "../providers/ThemeProvider";
import { type Colors, radius } from "../theme";

type Props = {
  /** Up to four photo URLs, most recent first. */
  uris: readonly string[];
  size: number;
  /** Shown when there are no photos at all. */
  fallback: ReactNode;
};

/**
 * A collection cover: one photo fills the square, two split it, three or four make a grid.
 * Hairline gaps in the background color keep the photos reading as one tile.
 */
export default function PhotoCollage({ uris, size, fallback }: Props) {
  const styles = useThemedStyles(makeStyles);
  const photos = uris.slice(0, 4);
  const box = { height: size, width: size };
  if (photos.length === 0) return <View style={[styles.frame, styles.center, box]}>{fallback}</View>;
  if (photos.length === 1) return <Image source={{ uri: photos[0] }} style={[styles.frame, box]} />;

  const gap = 2;
  const half = (size - gap) / 2;
  if (photos.length === 2) {
    return (
      <View style={[styles.frame, styles.row, box, { gap }]}>
        {photos.map((uri) => (
          <Image key={uri} source={{ uri }} style={[styles.photo, { height: size, width: half }]} />
        ))}
      </View>
    );
  }
  // Three photos: one tall on the left, two stacked on the right.
  if (photos.length === 3) {
    return (
      <View style={[styles.frame, styles.row, box, { gap }]}>
        <Image source={{ uri: photos[0] }} style={[styles.photo, { height: size, width: half }]} />
        <View style={{ gap }}>
          <Image source={{ uri: photos[1] }} style={[styles.photo, { height: half, width: half }]} />
          <Image source={{ uri: photos[2] }} style={[styles.photo, { height: half, width: half }]} />
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.frame, styles.row, styles.wrap, box, { gap }]}>
      {photos.map((uri) => (
        <Image key={uri} source={{ uri }} style={[styles.photo, { height: half, width: half }]} />
      ))}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    frame: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, overflow: "hidden" },
    center: { alignItems: "center", justifyContent: "center" },
    row: { backgroundColor: colors.background, flexDirection: "row" },
    wrap: { flexWrap: "wrap" },
    photo: { backgroundColor: colors.placeholder },
  });

import { Ionicons } from "@expo/vector-icons";
import { type ComponentProps, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { Text } from "./Typography";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccessibility } from "../providers/AccessibilityProvider";
import { categoryTints, type Colors, typography } from "../theme";
import { listingVisual } from "../lib/categories";
import CategoryArt from "./illustrations/CategoryArt";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type IconName = ComponentProps<typeof Ionicons>["name"];

type Props = {
  urls: string[];
  /** The item's name, so screen readers say what each photo shows. */
  title?: string;
  /** Category icon shown when there are no photos. */
  iconName: string;
  /** Under the "No photos yet" title, e.g. what the viewer can do about it. */
  emptyHint: string;
  /** The listing's tags, to pick the drawing shown when there are no photos. */
  tags?: string[];
  emptyAction?: { label: string; onPress: () => void };
};

/** Swipeable listing photos that open full screen, or a clear "no photos" state. */
export default function ListingPhotoGallery({ urls, title, iconName, emptyHint, emptyAction, tags = [] }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { width, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState(0);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const { scheme } = useTheme();
  const visual = listingVisual(tags);
  // Near-square, like the photos people take of items, but never most of the screen.
  const photoHeight = Math.round(Math.min(width * 0.95, screenHeight * 0.52));

  if (urls.length === 0) {
    return (
      <View style={[styles.empty, { paddingTop: insets.top + 56, backgroundColor: categoryTints[scheme][visual.tint] }]}>
        {/* The category's own drawing stands in for the photo. */}
        <View accessibilityLabel={`No photos of ${title} yet`} style={styles.emptyArt}>
          <CategoryArt art={visual.art} size={84} />
        </View>
        <Text style={styles.emptyTitle}>No photos yet</Text>
        <Text style={styles.emptyHint}>{emptyHint}</Text>
        {emptyAction ? (
          <TouchableOpacity accessibilityRole="button" onPress={emptyAction.onPress} style={styles.emptyAction}>
            <Ionicons color={colors.text} name="camera-outline" size={16} />
            <Text style={styles.emptyActionText}>{emptyAction.label}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }

  return (
    <View style={{ height: photoHeight }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setActive(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {urls.map((url, i) => (
          <Pressable
            key={url}
            accessibilityHint="Opens the photo full screen"
            accessibilityLabel={`${title ? `${title}, photo` : "Photo"} ${i + 1} of ${urls.length}`}
            accessibilityRole="imagebutton"
            onPress={() => setViewerIndex(i)}
          >
            <Image resizeMode="cover" source={{ uri: url }} style={{ width, height: photoHeight }} />
          </Pressable>
        ))}
      </ScrollView>

      {urls.length > 1 ? (
        <View importantForAccessibility="no-hide-descendants" pointerEvents="none" style={styles.dotRow}>
          {urls.map((url, i) => (
            <View key={url} style={[styles.dot, i === active && styles.dotActive]} />
          ))}
        </View>
      ) : null}
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden pointerEvents="none" style={styles.counter}>
        <Ionicons color={colors.onPrimary} name="expand-outline" size={12} />
        {urls.length > 1 ? <Text style={styles.counterText}>{active + 1} / {urls.length}</Text> : null}
      </View>

      <PhotoViewer
        title={title}
        index={viewerIndex}
        onClose={() => setViewerIndex(null)}
        urls={urls}
      />
    </View>
  );
}

function PhotoViewer({
  urls,
  title,
  index,
  onClose,
}: {
  urls: string[];
  title?: string;
  index: number | null;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { width, height } = useWindowDimensions();
  const { reduceMotion } = useAccessibility();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(0);

  return (
    <Modal
      animationType={reduceMotion ? "none" : "fade"}
      onRequestClose={onClose}
      onShow={() => setCurrent(index ?? 0)}
      statusBarTranslucent
      visible={index !== null}
    >
      <View style={styles.viewer}>
        <ScrollView
          contentOffset={{ x: (index ?? 0) * width, y: 0 }}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {urls.map((url, i) => (
            <Image
              key={url}
              accessibilityLabel={`${title ? `${title}, photo` : "Photo"} ${i + 1} of ${urls.length}`}
              accessible
              resizeMode="contain"
              source={{ uri: url }}
              style={{ width, height }}
            />
          ))}
        </ScrollView>
        <View style={[styles.viewerBar, { top: insets.top + 8 }]}>
          <Text style={styles.viewerCount}>{urls.length > 1 ? `${current + 1} / ${urls.length}` : ""}</Text>
          <TouchableOpacity
            accessibilityLabel="Close photo"
            accessibilityRole="button"
            hitSlop={10}
            onPress={onClose}
            style={styles.viewerClose}
          >
            <Ionicons color={colors.onPrimary} name="close" size={24} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  empty: {
    alignItems: "center",
    backgroundColor: colors.placeholder,
    paddingBottom: 28,
    paddingHorizontal: 32,
  },
  emptyArt: { marginBottom: 14 },
  emptyTitle: { ...typography.bodyStrong, color: colors.text },
  emptyHint: { ...typography.caption, color: colors.textSecondary, marginTop: 4, textAlign: "center" },
  emptyAction: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderColor: colors.borderStrong,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    marginTop: 14,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  emptyActionText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  dotRow: {
    alignSelf: "center",
    bottom: 12,
    flexDirection: "row",
    gap: 6,
    position: "absolute",
  },
  dot: { backgroundColor: "rgba(255,255,255,0.55)", borderRadius: 4, height: 7, width: 7 },
  dotActive: { backgroundColor: colors.background },
  counter: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 999,
    bottom: 10,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    position: "absolute",
    right: 12,
  },
  counterText: { color: colors.onPrimary, fontSize: 12, fontWeight: "600" },
  viewer: { backgroundColor: "#000000", flex: 1 },
  viewerBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    left: 16,
    position: "absolute",
    right: 16,
  },
  viewerCount: { color: colors.onPrimary, fontSize: 15, fontWeight: "600" },
  viewerClose: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
});

import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { goBack } from "../lib/navigation";
import { type ComponentRef, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { markOnboardingComplete } from "../lib/onboarding";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useAuth } from "../providers/AuthProvider";
import { useProfile } from "../providers/ProfileProvider";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Point = { icon: keyof typeof Ionicons.glyphMap; title: string; text: string };
type Slide = {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  accent: string;
  /** The same tone for dark mode: a deep tint and a light accent. */
  darkTint: string;
  darkAccent: string;
  eyebrow: string;
  title: string;
  body: string;
  points: Point[];
};

const SLIDES: Slide[] = [
  {
    key: "welcome",
    icon: "storefront",
    tint: "#F3EDE3",
    accent: "#8A6A3B",
    darkTint: "#2E2618",
    darkAccent: "#E3B97A",
    eyebrow: "WELCOME TO SELLI",
    title: "Campus resale,\nmade simple",
    body: "Buy and sell with other Stanford students: furniture, books, dorm gear, and more.",
    points: [
      { icon: "school-outline", title: "Made for Stanford", text: "Built for students buying and selling around campus." },
      { icon: "walk-outline", title: "Meet on campus", text: "No shipping. Pick up at a spot near you." },
    ],
  },
  {
    key: "how",
    icon: "swap-horizontal",
    tint: "#E3EEE7",
    accent: "#2F6B47",
    darkTint: "#16291D",
    darkAccent: "#7FD39B",
    eyebrow: "HOW IT WORKS",
    title: "Browse, meet,\nhand off",
    body: "Moving out? List your items in minutes and pick a pickup spot buyers can find on the map.",
    points: [
      { icon: "search-outline", title: "Find it", text: "Browse listings and pickup spots near campus." },
      { icon: "location-outline", title: "Pick it up", text: "Meet at the seller's public pickup spot." },
      { icon: "camera-outline", title: "Sell yours", text: "Snap a photo, set a price, and post." },
    ],
  },
  {
    key: "alerts",
    icon: "notifications",
    tint: "#FCEFE3",
    accent: "#8A4B12",
    darkTint: "#33210F",
    darkAccent: "#F2A65A",
    eyebrow: "ITEM ALERTS",
    title: "Get first dibs\non what you need",
    body: "Looking for something nobody's selling yet? Set an alert and we'll notify you the moment it's listed.",
    points: [
      { icon: "search-outline", title: "Search and tap Alert me", text: "Or tap the bell at the top of Browse and add words like “desk” or “mini fridge”." },
      { icon: "flash-outline", title: "Hear about it first", text: "Good deals go fast, especially at move-out." },
    ],
  },
  {
    key: "norms",
    icon: "heart",
    tint: "#EAF1FD",
    accent: "#1F5FBF",
    darkTint: "#16233D",
    darkAccent: "#6EA0F5",
    eyebrow: "COMMUNITY NORMS",
    title: "Keep Selli\nfriendly and safe",
    body: "A few ground rules everyone agrees to.",
    points: [
      { icon: "people-outline", title: "Meet in public", text: "Use lobbies, libraries, and busy campus spots." },
      { icon: "eye-outline", title: "Be honest", text: "Describe condition accurately and use real photos." },
      { icon: "time-outline", title: "Show up or speak up", text: "Reply promptly and cancel early if plans change." },
      { icon: "ban-outline", title: "No illegal items", text: "No weapons, alcohol, drugs, or anything unsafe." },
      { icon: "card-outline", title: "Pay at handoff", text: "Inspect the item first, then pay in person." },
    ],
  },
];

export default function OnboardingScreen() {
  const { colors, scheme } = useTheme();
  const dark = scheme === "dark";
  const styles = useThemedStyles(makeStyles);
  const { review } = useLocalSearchParams<{ review?: string }>();
  const isReview = review === "1";
  const { isGuest, user } = useAuth();
  const { profile } = useProfile();
  const { width } = useWindowDimensions();
  const scrollX = useRef(new Animated.Value(0)).current;
  const { reduceMotion } = useAccessibility();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const [agreed, setAgreed] = useState(false);

  // Guests can replay the tour from Me; first-run onboarding needs an account.
  if (!user && !(isGuest && isReview)) return <Redirect href="/sign-in" />;

  const isLast = index === SLIDES.length - 1;
  const firstName = profile?.display_name?.split(" ")[0];

  function goTo(next: number) {
    scrollRef.current?.scrollTo({ x: next * width, animated: !reduceMotion });
    setIndex(next);
    AccessibilityInfo.announceForAccessibility(
      `Step ${next + 1} of ${SLIDES.length}: ${SLIDES[next].eyebrow.toLowerCase()}`,
    );
  }

  function onMomentumEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  }

  async function finish() {
    if (isReview) {
      goBack("/(tabs)/profile");
      return;
    }
    if (!user || !agreed) return;
    await markOnboardingComplete(user.id);
    router.replace("/(tabs)");
  }

  function skipToNorms() {
    goTo(SLIDES.length - 1);
  }

  const primaryLabel = isLast ? (isReview ? "Done" : "Start using Selli") : "Next";
  const primaryDisabled = isLast && !isReview && !agreed;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <Text style={styles.brand}>Selli</Text>
        {isReview ? (
          <TouchableOpacity accessibilityLabel="Close" accessibilityRole="button" hitSlop={8} onPress={() => goBack("/(tabs)/profile")} style={styles.topAction}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        ) : !isLast ? (
          <TouchableOpacity
            accessibilityHint="Jumps to the community norms"
            accessibilityRole="button"
            onPress={skipToNorms}
            style={styles.topAction}
          >
            <Text style={styles.skip}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.topAction} />
        )}
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false })}
        scrollEventThrottle={16}
      >
        {SLIDES.map((slide, slideIndex) => {
          const inputRange = [(slideIndex - 1) * width, slideIndex * width, (slideIndex + 1) * width];
          const iconScale = scrollX.interpolate({ inputRange, outputRange: [0.6, 1, 0.6], extrapolate: "clamp" });
          const contentShift = scrollX.interpolate({ inputRange, outputRange: [40, 0, -40], extrapolate: "clamp" });
          const greeting = slideIndex === 0 && firstName && !isReview ? `Hi ${firstName}! ` : "";

          return (
            <ScrollView
              key={slide.key}
              accessibilityElementsHidden={slideIndex !== index}
              contentContainerStyle={styles.slideContent}
              importantForAccessibility={slideIndex === index ? "auto" : "no-hide-descendants"}
              showsVerticalScrollIndicator={false}
              style={{ width }}
            >
              <Animated.View
                style={[styles.hero, { backgroundColor: dark ? slide.darkTint : slide.tint }, !reduceMotion && { transform: [{ scale: iconScale }] }]}
              >
                <Ionicons name={slide.icon} size={56} color={dark ? slide.darkAccent : slide.accent} />
              </Animated.View>

              <Animated.View style={[styles.textBlock, !reduceMotion && { transform: [{ translateX: contentShift }] }]}>
                <Text style={[styles.eyebrow, { color: dark ? slide.darkAccent : slide.accent }]}>{slide.eyebrow}</Text>
                <Text accessibilityRole="header" style={styles.title}>{slide.title}</Text>
                <Text style={styles.body}>{greeting}{slide.body}</Text>

                <View style={styles.points}>
                  {slide.points.map((point) => (
                    <View accessible key={point.title} style={styles.point}>
                      <View style={[styles.pointIcon, { backgroundColor: dark ? slide.darkTint : slide.tint }]}>
                        <Ionicons name={point.icon} size={18} color={dark ? slide.darkAccent : slide.accent} />
                      </View>
                      <View style={styles.pointText}>
                        <Text style={styles.pointTitle}>{point.title}</Text>
                        <Text style={styles.pointBody}>{point.text}</Text>
                      </View>
                    </View>
                  ))}
                </View>

                {slide.key === "norms" && !isReview ? (
                  <TouchableOpacity
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: agreed }}
                    activeOpacity={0.8}
                    onPress={() => setAgreed((value) => !value)}
                    style={[styles.agree, agreed && styles.agreeActive]}
                  >
                    <Ionicons
                      name={agreed ? "checkbox" : "square-outline"}
                      size={22}
                      color={agreed ? colors.onPrimary : colors.ink}
                    />
                    <Text style={[styles.agreeText, agreed && styles.agreeTextActive]}>
                      I agree to follow Selli's community norms
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </Animated.View>
            </ScrollView>
          );
        })}
      </Animated.ScrollView>

      <View style={styles.footer}>
        <View
          accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`}
          accessible
          style={styles.dots}
        >
          {SLIDES.map((slide, dotIndex) => {
            const inputRange = [(dotIndex - 1) * width, dotIndex * width, (dotIndex + 1) * width];
            const dotWidth = scrollX.interpolate({ inputRange, outputRange: [8, 24, 8], extrapolate: "clamp" });
            const opacity = scrollX.interpolate({ inputRange, outputRange: [0.25, 1, 0.25], extrapolate: "clamp" });
            return <Animated.View key={slide.key} style={[styles.dot, { opacity, width: dotWidth }]} />;
          })}
        </View>

        <View style={styles.buttons}>
          {index > 0 ? (
            <TouchableOpacity
              accessibilityLabel="Previous step"
              accessibilityRole="button"
              onPress={() => goTo(index - 1)}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            accessibilityHint={primaryDisabled ? "Check the agreement box first" : undefined}
            accessibilityRole="button"
            accessibilityState={{ disabled: primaryDisabled }}
            disabled={primaryDisabled}
            onPress={() => (isLast ? void finish() : goTo(index + 1))}
            style={[styles.primary, primaryDisabled && styles.primaryDisabled]}
          >
            <Text style={styles.primaryText}>{primaryLabel}</Text>
            {!isLast ? <Ionicons name="arrow-forward" size={18} color={colors.onInk} /> : null}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { backgroundColor: colors.background, flex: 1 },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 52,
    paddingHorizontal: 20,
  },
  brand: {
    color: colors.text,
    fontSize: 28,
    ...Platform.select({
      ios: { fontFamily: "Snell Roundhand" },
      default: { fontFamily: "serif", fontStyle: "italic" as const },
    }),
  },
  topAction: { alignItems: "flex-end", justifyContent: "center", minHeight: 44, minWidth: 52 },
  skip: { color: colors.textSecondary, fontSize: 15, fontWeight: "500" },
  slideContent: { alignItems: "center", flexGrow: 1, paddingBottom: 24, paddingHorizontal: 24, paddingTop: 12 },
  hero: {
    alignItems: "center",
    borderRadius: 40,
    height: 128,
    justifyContent: "center",
    marginBottom: 28,
    marginTop: 8,
    width: 128,
  },
  textBlock: { alignSelf: "stretch", gap: 10 },
  eyebrow: { fontSize: 12, fontWeight: "800", letterSpacing: 1.4 },
  title: { color: colors.text, fontSize: 28, fontWeight: "700", lineHeight: 34 },
  body: { color: colors.textSecondary, fontSize: 15, lineHeight: 22 },
  points: { gap: 14, marginTop: 10 },
  point: { alignItems: "center", flexDirection: "row", gap: 12 },
  pointIcon: { alignItems: "center", borderRadius: 12, height: 40, justifyContent: "center", width: 40 },
  pointText: { flex: 1 },
  pointTitle: { color: colors.text, fontSize: 15, fontWeight: "600" },
  pointBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, marginTop: 1 },
  agree: {
    alignItems: "center",
    borderColor: colors.ink,
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  agreeActive: { backgroundColor: colors.primary },
  agreeText: { color: colors.text, flex: 1, fontSize: 14, fontWeight: "600" },
  agreeTextActive: { color: colors.onPrimary },
  footer: { gap: 18, paddingBottom: 8, paddingHorizontal: 20, paddingTop: 8 },
  dots: { alignSelf: "center", flexDirection: "row", gap: 6 },
  dot: { backgroundColor: colors.ink, borderRadius: 4, height: 8 },
  buttons: { flexDirection: "row", gap: 10 },
  backButton: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    height: 50,
    justifyContent: "center",
    width: 50,
  },
  primary: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: 12,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 50,
    justifyContent: "center",
  },
  primaryDisabled: { backgroundColor: colors.borderStrong },
  primaryText: { color: colors.onInk, fontSize: 16, fontWeight: "600" },
});

import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { goBack } from "../lib/navigation";
import { type ComponentRef, type ReactNode, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Text } from "../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import { AlertsHeroArt, HandoffArt, NormsArt } from "../components/illustrations/OnboardingArt";
import WelcomeArt from "../components/illustrations/WelcomeArt";
import Wordmark from "../components/Wordmark";
import { markOnboardingComplete } from "../lib/onboarding";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useAuth } from "../providers/AuthProvider";
import { useProfile } from "../providers/ProfileProvider";
import { expressive, radius, space, typography } from "../theme";

type IconName = keyof typeof Ionicons.glyphMap;
type Point = { icon: IconName; title: string; text: string };
type Slide = {
  key: string;
  /** Full-bleed Expressive ground. Pages blend from one to the next as you swipe. */
  ground: string;
  art: (width: number) => ReactNode;
  /** Share of the screen height the drawing may take. */
  artScale: number;
  eyebrow: string;
  title: string;
  body: string;
  /** "steps" lays points out side by side with numbers; "list" stacks them. */
  layout: "list" | "steps";
  points: Point[];
};

// Same content as before the redesign; every safety norm is kept word for word.
const SLIDES: Slide[] = [
  {
    key: "welcome",
    ground: expressive.cardinal,
    art: (w) => <WelcomeArt width={w} />,
    artScale: 0.36,
    eyebrow: "Welcome to Selli",
    title: "Good finds.\nRight on campus.",
    body: "Buy and sell with other Stanford students: furniture, books, dorm gear and more.",
    layout: "list",
    points: [
      { icon: "school-outline", title: "Made for Stanford", text: "Students buying and selling around campus." },
      { icon: "walk-outline", title: "Meet on campus", text: "No shipping. Pick up at a spot near you." },
    ],
  },
  {
    key: "how",
    ground: expressive.green,
    art: (w) => <HandoffArt width={w} />,
    artScale: 0.34,
    eyebrow: "How it works",
    title: "Browse, meet,\nhand off.",
    body: "Moving out? List in minutes and pick a pickup spot buyers can find on the map.",
    layout: "steps",
    points: [
      { icon: "search-outline", title: "Find it", text: "Listings and pickup spots near you" },
      { icon: "location-outline", title: "Pick it up", text: "At the seller's public spot" },
      { icon: "camera-outline", title: "Sell yours", text: "Photo, price, post" },
    ],
  },
  {
    key: "alerts",
    ground: expressive.burgundy,
    art: (w) => <AlertsHeroArt width={w} />,
    artScale: 0.36,
    eyebrow: "Item alerts",
    title: "First dibs on\nwhat you need.",
    body: "Set an alert and we'll tell you the moment someone lists it. Good deals go fast, especially at move-out.",
    layout: "list",
    points: [
      { icon: "notifications-outline", title: "Search, then tap Alert me", text: "Or add words like “desk” or “mini fridge” from the bell on Browse." },
    ],
  },
  {
    key: "norms",
    ground: expressive.charcoal,
    art: (w) => <NormsArt width={w} />,
    artScale: 0.2,
    eyebrow: "Community norms",
    title: "Keep Selli friendly\nand safe.",
    body: "A few ground rules everyone agrees to.",
    layout: "list",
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
  const { review } = useLocalSearchParams<{ review?: string }>();
  const isReview = review === "1";
  const { isGuest, user } = useAuth();
  const { profile } = useProfile();
  const { width, height } = useWindowDimensions();
  const scrollX = useRef(new Animated.Value(0)).current;
  const { reduceMotion } = useAccessibility();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const [agreed, setAgreed] = useState(false);

  // Guests can replay the tour from Me; first-run onboarding needs an account.
  if (!user && !(isGuest && isReview)) return <Redirect href="/sign-in" />;

  const isLast = index === SLIDES.length - 1;
  const firstName = profile?.display_name?.split(" ")[0];
  const ground = SLIDES[index].ground;

  // The ground blends between pages while swiping. With Reduce Motion it switches at once.
  const background = reduceMotion
    ? ground
    : scrollX.interpolate({
        inputRange: SLIDES.map((_, i) => i * width),
        outputRange: SLIDES.map((slide) => slide.ground),
        extrapolate: "clamp",
      });

  function goTo(next: number) {
    scrollRef.current?.scrollTo({ x: next * width, animated: !reduceMotion });
    setIndex(next);
    AccessibilityInfo.announceForAccessibility(`Step ${next + 1} of ${SLIDES.length}: ${SLIDES[next].eyebrow.toLowerCase()}`);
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

  const primaryLabel = isLast ? (isReview ? "Done" : "Start using Selli") : "Next";
  const primaryDisabled = isLast && !isReview && !agreed;

  return (
    <Animated.View style={[styles.flex, { backgroundColor: background }]}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <View style={styles.topBar}>
          <Wordmark size={22} tone="inverse" />
          {isReview ? (
            <TouchableOpacity accessibilityLabel="Close" accessibilityRole="button" hitSlop={8} onPress={() => goBack("/(tabs)/profile")} style={styles.topAction}>
              <Ionicons color={expressive.onGround} name="close" size={24} />
            </TouchableOpacity>
          ) : !isLast ? (
            <TouchableOpacity
              accessibilityHint="Jumps to the community norms"
              accessibilityRole="button"
              onPress={() => goTo(SLIDES.length - 1)}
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
          bounces={false}
          horizontal
          onMomentumScrollEnd={onMomentumEnd}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false })}
          pagingEnabled
          scrollEventThrottle={16}
          showsHorizontalScrollIndicator={false}
        >
          {SLIDES.map((slide, slideIndex) => {
            const inputRange = [(slideIndex - 1) * width, slideIndex * width, (slideIndex + 1) * width];
            const artScale = scrollX.interpolate({ inputRange, outputRange: [0.85, 1, 0.85], extrapolate: "clamp" });
            const artShift = scrollX.interpolate({ inputRange, outputRange: [60, 0, -60], extrapolate: "clamp" });
            const greeting = slideIndex === 0 && firstName && !isReview ? `Hi ${firstName}! ` : "";
            const artWidth = Math.min(width - 48, height * slide.artScale * (320 / 290));
            const active = slideIndex === index;

            return (
              <ScrollView
                accessibilityElementsHidden={!active}
                contentContainerStyle={styles.slideContent}
                importantForAccessibility={active ? "auto" : "no-hide-descendants"}
                key={slide.key}
                showsVerticalScrollIndicator={false}
                style={{ width }}
              >
                <Animated.View
                  style={[styles.art, !reduceMotion && { transform: [{ translateX: artShift }, { scale: artScale }] }]}
                >
                  {slide.art(artWidth)}
                </Animated.View>

                <View style={styles.copy}>
                  <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
                  <Text accessibilityRole="header" style={styles.title}>{slide.title}</Text>
                  <Text style={styles.body}>{greeting}{slide.body}</Text>
                </View>

                {slide.layout === "steps" ? (
                  <View style={styles.steps}>
                    {slide.points.map((point, i) => (
                      <View accessibilityLabel={`${i + 1}. ${point.title}. ${point.text}`} accessible key={point.title} style={styles.step}>
                        <View style={styles.stepIcon}>
                          <Ionicons color={expressive.onGround} name={point.icon} size={20} />
                        </View>
                        <Text style={styles.stepTitle}>{point.title}</Text>
                        <Text style={styles.stepText}>{point.text}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.points}>
                    {slide.points.map((point) => (
                      <View accessible key={point.title} style={styles.point}>
                        <Ionicons color={expressive.onGround} name={point.icon} size={20} style={styles.pointIcon} />
                        <View style={styles.flex}>
                          <Text style={styles.pointTitle}>{point.title}</Text>
                          <Text style={styles.pointText}>{point.text}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {slide.key === "norms" && !isReview ? (
                  <TouchableOpacity
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: agreed }}
                    activeOpacity={0.85}
                    onPress={() => setAgreed((value) => !value)}
                    style={[styles.agree, agreed && styles.agreeActive]}
                  >
                    <Ionicons color={agreed ? slide.ground : expressive.onGround} name={agreed ? "checkbox" : "square-outline"} size={22} />
                    <Text style={[styles.agreeText, agreed && { color: slide.ground }]}>I agree to follow Selli's community norms</Text>
                  </TouchableOpacity>
                ) : null}
              </ScrollView>
            );
          })}
        </Animated.ScrollView>

        <View style={styles.footer}>
          <View accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`} accessible style={styles.dots}>
            {SLIDES.map((slide, dotIndex) => {
              const inputRange = [(dotIndex - 1) * width, dotIndex * width, (dotIndex + 1) * width];
              const dotWidth = scrollX.interpolate({ inputRange, outputRange: [6, 20, 6], extrapolate: "clamp" });
              const opacity = scrollX.interpolate({ inputRange, outputRange: [0.4, 1, 0.4], extrapolate: "clamp" });
              return <Animated.View key={slide.key} style={[styles.dot, { opacity, width: dotWidth }]} />;
            })}
          </View>

          <View style={styles.buttons}>
            {index > 0 ? (
              <TouchableOpacity accessibilityLabel="Previous step" accessibilityRole="button" onPress={() => goTo(index - 1)} style={styles.backButton}>
                <Ionicons color={expressive.onGround} name="arrow-back" size={20} />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              accessibilityHint={primaryDisabled ? "Check the agreement box first" : undefined}
              accessibilityRole="button"
              accessibilityState={{ disabled: primaryDisabled }}
              activeOpacity={0.88}
              disabled={primaryDisabled}
              onPress={() => (isLast ? void finish() : goTo(index + 1))}
              style={[styles.primary, primaryDisabled && styles.primaryDisabled]}
            >
              <Text style={[styles.primaryText, { color: ground }]}>{primaryLabel}</Text>
              {!isLast ? <Ionicons color={ground} name="arrow-forward" size={18} /> : null}
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

// Expressive colors are the same in light and dark mode, so these styles don't need the theme.
const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48,
    paddingHorizontal: space.xl,
  },
  topAction: { alignItems: "flex-end", justifyContent: "center", minHeight: 44, minWidth: 52 },
  skip: { color: expressive.onGround, fontSize: 15, fontWeight: "600" },
  slideContent: { flexGrow: 1, paddingBottom: space.lg, paddingHorizontal: space.xl },
  art: { alignItems: "center", justifyContent: "center", paddingVertical: space.xs },
  copy: { gap: 10, marginTop: space.xs },
  eyebrow: { ...typography.eyebrow, color: expressive.glow },
  title: { ...typography.display, color: expressive.onGround },
  body: { ...typography.body, color: expressive.onGroundSoft, fontSize: 16, lineHeight: 23 },
  points: { gap: 14, marginTop: space.lg },
  point: { alignItems: "flex-start", flexDirection: "row", gap: 14 },
  pointIcon: { marginTop: 1 },
  pointTitle: { color: expressive.onGround, fontSize: 15, fontWeight: "700", lineHeight: 20 },
  pointText: { color: expressive.onGroundSoft, fontSize: 14, lineHeight: 19 },
  steps: { flexDirection: "row", gap: space.sm, marginTop: space.lg },
  step: { flex: 1, gap: 6 },
  stepIcon: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  stepTitle: { color: expressive.onGround, fontSize: 15, fontWeight: "700" },
  stepText: { color: expressive.onGroundSoft, fontSize: 13, lineHeight: 18 },
  agree: {
    alignItems: "center",
    borderColor: expressive.onGround,
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: 10,
    marginTop: space.xl,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  agreeActive: { backgroundColor: expressive.onGround },
  agreeText: { color: expressive.onGround, flex: 1, fontSize: 15, fontWeight: "700" },
  footer: { gap: space.md, paddingBottom: space.xs, paddingHorizontal: space.xl, paddingTop: space.xs },
  dots: { alignSelf: "center", flexDirection: "row", gap: 6 },
  dot: { backgroundColor: expressive.onGround, borderRadius: 3, height: 6 },
  buttons: { flexDirection: "row", gap: 10 },
  backButton: {
    alignItems: "center",
    borderColor: "rgba(255,255,255,0.6)",
    borderRadius: radius.md,
    borderWidth: 1.5,
    height: 54,
    justifyContent: "center",
    width: 54,
  },
  primary: {
    alignItems: "center",
    backgroundColor: expressive.onGround,
    borderRadius: radius.md,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 54,
  },
  primaryDisabled: { opacity: 0.45 },
  primaryText: { fontSize: 17, fontWeight: "800", letterSpacing: -0.2 },
});

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { ActivityIndicator, Linking, StyleSheet, TouchableOpacity, TurboModuleRegistry, View } from "react-native";
import { Text } from "./Typography";
import { WebView } from "react-native-webview";
import { campusMapHtml, MAP_USER_AGENT, scriptJson, type MapViewCommand } from "../lib/campus-map";
import { MOTION_DURATION_MS } from "../lib/accessibility";
import type { SpotPin } from "../lib/pickup-spots";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

export type CampusMapProps = {
  pins: SpotPin[];
  selectedId: string | null;
  command: MapViewCommand;
  onSelect: (spotId: string) => void;
  onReady?: () => void;
  onError?: () => void;
};

// Do not evaluate the native package in Expo Go or an older development client.
const NativeMap: ComponentType<CampusMapProps & { apiKey: string }> | null =
  // TurboModuleRegistry is missing on web, where only the web preview runs.
  typeof TurboModuleRegistry?.get === "function" && TurboModuleRegistry.get("MLRNTransformRequestModule")
    ? require("./NativeCampusMap").default : null;

export default function CampusMap({ command: requested, ...rest }: CampusMapProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { reduceMotion } = useAccessibility();
  const command = useMemo(
    () => ({ ...requested, duration: reduceMotion ? 0 : MOTION_DURATION_MS }),
    [requested, reduceMotion],
  );
  const props: CampusMapProps = { ...rest, command };
  const key = process.env.EXPO_PUBLIC_MAPTILER_MAPS_API_KEY?.trim() || process.env.EXPO_PUBLIC_MAPTILER_API_KEY?.trim();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const onReady = useCallback(() => { setReady(true); setFailed(false); }, []);
  const onError = useCallback(() => { setFailed(true); }, []);
  useEffect(() => {
    setReady(false);
    setFailed(false);
  }, [attempt, key]);
  useEffect(() => {
    if (ready) return;
    const timeout = setTimeout(() => setFailed(true), 20000);
    return () => clearTimeout(timeout);
  }, [ready, attempt, key]);

  if (!key) return <View style={styles.status}><Text style={styles.message}>The campus map is not configured yet. You can still browse pickup spots below.</Text></View>;
  return (
    <View style={styles.container}>
      {NativeMap ? <NativeMap key={attempt} {...props} apiKey={key} onReady={onReady} onError={onError} />
        : <WebCampusMap key={attempt} {...props} apiKey={key} onReady={onReady} onError={onError} />}
      {!ready && !failed ? <View pointerEvents="none" style={styles.loading}><ActivityIndicator color={colors.text} /><Text style={styles.message}>Loading campus map…</Text></View> : null}
      {failed ? <View style={styles.failure}><Text style={styles.message}>Map unavailable. Check your connection and try again. Pickup spots and walking directions are still available below.</Text><TouchableOpacity accessibilityRole="button" style={styles.retry} onPress={() => setAttempt((n) => n + 1)}><Text style={styles.retryText}>Retry map</Text></TouchableOpacity></View> : null}
    </View>
  );
}

function WebCampusMap({ pins, selectedId, command, onSelect, onReady, onError, apiKey }: CampusMapProps & { apiKey: string }) {
  const styles = useThemedStyles(makeStyles);
  const webview = useRef<WebView<object>>(null);
  const [ready, setReady] = useState(false);
  const { scheme } = useTheme();
  const source = useMemo(() => ({ html: campusMapHtml(apiKey, scheme), baseUrl: "https://selli.local/" }), [apiKey, scheme]);
  useEffect(() => {
    if (ready) webview.current?.injectJavaScript(`window.selliMapUpdate&&window.selliMapUpdate(${scriptJson({ pins, selectedId, command })});true;`);
  }, [pins, selectedId, command, ready]);
  return <WebView<object>
    ref={webview}
    source={source}
    userAgent={MAP_USER_AGENT}
    originWhitelist={["*"]}
    style={styles.container}
    javaScriptEnabled
    scrollEnabled={false}
    allowsInlineMediaPlayback={false}
    setSupportMultipleWindows={false}
    onError={onError}
    onHttpError={onError}
    onShouldStartLoadWithRequest={({ url }) => {
      if (url === "about:blank" || url === "https://selli.local/") return true;
      try {
        const parsed = new URL(url);
        if (parsed.protocol === "https:" && ["www.maptiler.com", "www.openstreetmap.org", "maplibre.org"].includes(parsed.hostname)) void Linking.openURL(url).catch(() => {});
      } catch { /* Ignore untrusted/custom navigation URLs. */ }
      return false;
    }}
    onMessage={(event) => {
      try {
        const message = JSON.parse(event.nativeEvent.data);
        if (message.type === "ready") { setReady(true); onReady?.(); }
        else if (message.type === "error") onError?.();
        else if (message.type === "select" && typeof message.id === "string" && pins.some((p) => p.spotIds.includes(message.id))) onSelect(message.id);
      } catch { /* Invalid messages never trigger navigation. */ }
    }}
  />;
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.mapBackground },
  status: { flex: 1, padding: 24, justifyContent: "center", backgroundColor: colors.mapBackground },
  message: { fontSize: 13, color: colors.textBody, lineHeight: 19 },
  loading: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.mapBackground },
  failure: { position: "absolute", top: 64, left: 12, right: 12, backgroundColor: colors.overlay, padding: 12, borderRadius: 12 },
  retry: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  retryText: { fontSize: 14, color: colors.text, fontWeight: "600" },
});

import { Camera, Map as MapView, Marker, TransformRequestManager, type CameraRef } from "@maplibre/maplibre-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { Linking, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";
import { SvgUri } from "react-native-svg";
import { CAMPUS_ZOOM, MAP_USER_AGENT, mapStyleUrl, STANFORD_CENTER } from "../lib/campus-map";
import type { CampusMapProps } from "./CampusMap";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

// Configure all style, tile, sprite and glyph requests before mounting the map.
TransformRequestManager.addHeader({
  id: "selli-maptiler-user-agent",
  match: "^https://api\\.maptiler\\.com/",
  name: "User-Agent",
  value: MAP_USER_AGENT,
});

export default function NativeCampusMap({ pins, selectedId, command, onSelect, onReady, onError, apiKey }: CampusMapProps & { apiKey: string }) {
  const styles = useThemedStyles(makeStyles);
  const camera = useRef<CameraRef>(null);
  const [ready, setReady] = useState(false);
  const lastCommand = useRef(-1);
  const { scheme } = useTheme();
  const style = useMemo(() => mapStyleUrl(apiKey, scheme), [apiKey, scheme]);
  useEffect(() => {
    if (!ready || command.sequence === lastCommand.current) return;
    lastCommand.current = command.sequence;
    const duration = command.duration ?? 400;
    if (command.kind === "campus") {
      camera.current?.easeTo({ center: STANFORD_CENTER, zoom: CAMPUS_ZOOM, duration });
    } else if (command.kind === "spot") {
      const pin = pins.find((p) => p.spotIds.includes(command.spotId ?? ""));
      if (pin) camera.current?.easeTo({ center: [pin.longitude, pin.latitude], zoom: 16, duration });
    } else if (pins.length === 1) {
      camera.current?.easeTo({ center: [pins[0].longitude, pins[0].latitude], zoom: 15, duration });
    } else if (pins.length > 1) {
      camera.current?.fitBounds([
        Math.min(...pins.map((p) => p.longitude)), Math.min(...pins.map((p) => p.latitude)),
        Math.max(...pins.map((p) => p.longitude)), Math.max(...pins.map((p) => p.latitude)),
      ], { padding: { top: 55, right: 55, bottom: 55, left: 55 }, duration });
    }
  }, [pins, command, ready]);

  return <View style={styles.container}>
    <MapView
      style={styles.container}
      mapStyle={style}
      logo={false}
      attribution
      compass
      scaleBar
      onDidFinishLoadingMap={() => { setReady(true); onReady?.(); }}
      onDidFailLoadingMap={onError}
    >
      <Camera ref={camera} initialViewState={{ center: STANFORD_CENTER, zoom: CAMPUS_ZOOM }} />
      {pins.map((pin) => <Marker
        key={pin.id}
        id={pin.id}
        lngLat={[pin.longitude, pin.latitude]}
        selected={pin.spotIds.includes(selectedId ?? "")}
        onPress={() => onSelect(pin.spotIds[0])}
      ><View accessible accessibilityRole="button" accessibilityHint="Opens listings at this pickup spot" accessibilityLabel={`${pin.itemCount} ${pin.itemCount === 1 ? "item" : "items"} at ${pin.label}`} onAccessibilityTap={() => onSelect(pin.spotIds[0])} style={[styles.pin, pin.spotIds.includes(selectedId ?? "") && styles.selected]}><Text style={styles.pinText}>{pin.itemCount}</Text></View></Marker>)}
    </MapView>
    <TouchableOpacity accessibilityRole="link" accessibilityLabel="MapTiler map attribution" style={styles.brand} onPress={() => { void Linking.openURL("https://www.maptiler.com/copyright/").catch(() => {}); }}>
      <SvgUri uri="https://api.maptiler.com/resources/logo.svg" width={88} height={22} />
    </TouchableOpacity>
  </View>;
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  container: { flex: 1 },
  pin: { minWidth: 44, height: 44, paddingHorizontal: 10, borderRadius: 24, backgroundColor: colors.ink, borderWidth: 3, borderColor: colors.background, alignItems: "center", justifyContent: "center" },
  selected: { backgroundColor: colors.successFill },
  pinText: { color: colors.onInk, fontSize: 16, fontWeight: "700" },
  brand: { position: "absolute", left: 8, bottom: 8, backgroundColor: colors.overlay, borderRadius: 3, padding: 3, minHeight: 30, justifyContent: "center" },
});

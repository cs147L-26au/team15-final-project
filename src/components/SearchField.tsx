import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

import { useTheme, useThemedStyles } from "../providers/ThemeProvider";
import { type Colors, radius } from "../theme";
import { TextInput } from "./Typography";

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  inputAccessoryViewID?: string;
  onSubmitEditing?: () => void;
};

/** A soft, filled search field: icon, short placeholder, clear button. No heavy border. */
export default function SearchField({ value, onChangeText, placeholder, accessibilityLabel, inputAccessoryViewID, onSubmitEditing }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.field}>
      <Ionicons color={colors.textMuted} name="search" size={18} />
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoCorrect={false}
        inputAccessoryViewID={inputAccessoryViewID}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        style={styles.input}
        value={value}
      />
      {value ? (
        <TouchableOpacity accessibilityLabel="Clear search" accessibilityRole="button" hitSlop={10} onPress={() => onChangeText("")}>
          <Ionicons color={colors.textMuted} name="close-circle" size={18} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    field: {
      alignItems: "center",
      backgroundColor: colors.surfaceMuted,
      borderRadius: radius.md,
      flexDirection: "row",
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 14,
    },
    input: { color: colors.text, flex: 1, fontSize: 15, paddingVertical: 10 },
  });

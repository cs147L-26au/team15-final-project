import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Button, ErrorMessage, Field } from "../../components/ui";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../providers/AuthProvider";

export default function CreateShopScreen() {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function createShop() {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    setError(null);

    if (!user) {
      setError("Your session has expired. Sign in again and retry.");
      return;
    }
    if (!trimmedName) {
      setError("Shop name is required.");
      return;
    }
    if (trimmedName.length > 80) {
      setError("Shop name must be 80 characters or fewer.");
      return;
    }
    if (trimmedDescription.length > 500) {
      setError("Description must be 500 characters or fewer.");
      return;
    }

    setIsSaving(true);
    const { data, error: insertError } = await supabase
      .from("shops")
      .insert({
        description: trimmedDescription,
        name: trimmedName,
        user_id: user.id,
      })
      .select()
      .single();
    setIsSaving(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    router.replace({ pathname: "/shops/[id]", params: { id: data.id } });
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
      style={styles.flex}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.heading}>
          <Text style={styles.title}>Tell us about your shop</Text>
          <Text style={styles.subtitle}>
            You can keep this simple for now. More customization can come later.
          </Text>
        </View>

        {error ? <ErrorMessage message={error} /> : null}
        <Field
          autoCapitalize="words"
          label="Shop name"
          maxLength={80}
          onChangeText={setName}
          placeholder="Acme Goods"
          value={name}
        />
        <Field
          label="Description"
          maxLength={500}
          multiline
          onChangeText={setDescription}
          placeholder="What do you sell?"
          value={description}
        />
        <Text style={styles.counter}>{description.length}/500</Text>
        <Button loading={isSaving} onPress={() => void createShop()}>
          Create shop
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { backgroundColor: "#faf9fc", flex: 1 },
  content: { gap: 18, padding: 20 },
  heading: { gap: 7, marginBottom: 4 },
  title: { color: "#171717", fontSize: 25, fontWeight: "800" },
  subtitle: { color: "#666", fontSize: 15, lineHeight: 22 },
  counter: { color: "#737373", fontSize: 12, marginTop: -12, textAlign: "right" },
});

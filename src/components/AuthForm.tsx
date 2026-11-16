import { Link, router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { Button, ErrorMessage, Field } from "./ui";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthForm({ mode }: AuthFormProps) {
  const isSignUp = mode === "sign-up";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit() {
    const normalizedEmail = email.trim().toLowerCase();
    setError(null);
    setNotice(null);

    if (!isSupabaseConfigured) {
      setError("Supabase is not configured. Add the required EXPO_PUBLIC environment variables and restart Expo.");
      return;
    }
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (isSignUp && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    const { data, error: authError } = isSignUp
      ? await supabase.auth.signUp({ email: normalizedEmail, password })
      : await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
    setIsSubmitting(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    if (data.session) {
      router.replace("/(tabs)");
      return;
    }

    setNotice("Account created. Check your email to confirm your address, then sign in.");
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.heading}>
            <Text style={styles.brand}>Selli</Text>
            <Text style={styles.title}>
              {isSignUp ? "Create your account" : "Welcome back"}
            </Text>
            <Text style={styles.subtitle}>
              {isSignUp
                ? "Start building your shop in a few steps."
                : "Sign in to manage your shops."}
            </Text>
          </View>

          <View style={styles.form}>
            {error ? <ErrorMessage message={error} /> : null}
            {notice ? (
              <View accessibilityRole="alert" style={styles.noticeBox}>
                <Text style={styles.noticeText}>{notice}</Text>
              </View>
            ) : null}
            <Field
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              label="Email"
              onChangeText={setEmail}
              placeholder="you@example.com"
              value={email}
            />
            <Field
              autoCapitalize="none"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              label="Password"
              onChangeText={setPassword}
              onSubmitEditing={isSignUp ? undefined : () => void submit()}
              placeholder="At least 6 characters"
              secureTextEntry
              value={password}
            />
            {isSignUp ? (
              <Field
                autoCapitalize="none"
                autoComplete="new-password"
                label="Confirm password"
                onChangeText={setConfirmPassword}
                onSubmitEditing={() => void submit()}
                placeholder="Re-enter your password"
                secureTextEntry
                value={confirmPassword}
              />
            ) : null}
            <Button loading={isSubmitting} onPress={() => void submit()}>
              {isSignUp ? "Create account" : "Sign in"}
            </Button>
          </View>

          <Text style={styles.switchText}>
            {isSignUp ? "Already have an account? " : "New to Selli? "}
            <Link href={isSignUp ? "/sign-in" : "/sign-up"} style={styles.link}>
              {isSignUp ? "Sign in" : "Create an account"}
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: "#faf9fc", flex: 1 },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  heading: { gap: 8, marginBottom: 30 },
  brand: { color: "#6d28d9", fontSize: 20, fontWeight: "800" },
  title: { color: "#171717", fontSize: 30, fontWeight: "800" },
  subtitle: { color: "#666", fontSize: 16, lineHeight: 23 },
  form: { gap: 17 },
  noticeBox: {
    backgroundColor: "#ecfdf3",
    borderColor: "#abefc6",
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
  },
  noticeText: { color: "#067647", fontSize: 14, lineHeight: 20 },
  switchText: {
    color: "#666",
    fontSize: 15,
    marginTop: 24,
    textAlign: "center",
  },
  link: { color: "#6d28d9", fontWeight: "700" },
});

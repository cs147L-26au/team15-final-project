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

import { AUTH_REDIRECT_URL } from "../lib/auth-deep-link";
import { friendlyAuthError } from "../lib/auth-errors";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { hasSharedListing } from "../lib/share-listing";
import { useAuth } from "../providers/AuthProvider";
import { Button, ErrorMessage, Field } from "./ui";
import { KeyboardDoneBar } from "./KeyboardDoneBar";
import { type Colors } from "../theme";
import { useThemedStyles } from "../providers/ThemeProvider";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthForm({ mode }: AuthFormProps) {
  const styles = useThemedStyles(makeStyles);
  const { continueAsGuest } = useAuth();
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
      ? await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: AUTH_REDIRECT_URL },
        })
      : await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
    setIsSubmitting(false);

    if (authError) {
      setError(friendlyAuthError(authError, isSignUp ? "sign-up" : "sign-in"));
      return;
    }

    // With email confirmation on, Supabase hides whether an email is taken by
    // returning a user with no identities instead of an error.
    if (isSignUp && data.user && data.user.identities?.length === 0) {
      setError(friendlyAuthError({ code: "user_already_exists" }, "sign-up"));
      return;
    }

    if (data.session) {
      router.replace("/(tabs)");
      return;
    }

    setNotice(
      "Account created. Open the confirmation email on a phone with Selli installed. The link should reopen Selli and sign you in. If it does not, return here and try signing in after confirming.",
    );
  }

  async function browseAsGuest() {
    await continueAsGuest();
    router.replace("/(tabs)");
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        >
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.brand}>
              Selli
            </Text>
            <Text accessibilityRole="header" style={styles.title}>
              {isSignUp ? "Create your account" : "Welcome back"}
            </Text>
            <Text style={styles.subtitle}>
              {hasSharedListing()
                ? `${isSignUp ? "Create an account" : "Sign in"} to see the listing that was shared with you.`
                : isSignUp
                  ? "Sell what you don't need and find what you do, right on campus."
                  : "Sign in to manage your listings and saved items."}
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
              inputAccessoryViewID="auth-keyboard"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              label="Email"
              onChangeText={setEmail}
              placeholder="you@example.com"
              value={email}
            />
            <Field
              inputAccessoryViewID="auth-keyboard"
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
                inputAccessoryViewID="auth-keyboard"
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
            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.divider} />
            </View>
            <Button onPress={() => void browseAsGuest()} variant="secondary">
              Continue as guest
            </Button>
            <Text style={styles.guestNote}>
              See how Selli looks when you’re signed in, with sample items. Nothing you do is saved.
            </Text>
          </View>

          <Text style={styles.switchText}>
            {isSignUp ? "Already have an account? " : "New to Selli? "}
            <Link href={isSignUp ? "/sign-in" : "/sign-up"} replace style={styles.link}>
              {isSignUp ? "Sign in" : "Create an account"}
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
      <KeyboardDoneBar nativeID="auth-keyboard" />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  heading: { alignItems: "center", gap: 8, marginBottom: 32 },
  brand: {
    color: colors.text,
    fontFamily: Platform.select({ ios: "Snell Roundhand", default: "serif" }),
    fontSize: 42,
    fontStyle: Platform.OS === "ios" ? "normal" : "italic",
    marginBottom: 22,
  },
  title: { color: colors.text, fontSize: 28, fontWeight: "700" },
  subtitle: { color: colors.textSecondary, fontSize: 15, lineHeight: 22, textAlign: "center" },
  form: { gap: 16 },
  dividerRow: { alignItems: "center", flexDirection: "row", gap: 12 },
  divider: { backgroundColor: colors.border, flex: 1, height: 1 },
  dividerText: { color: colors.textMuted, fontSize: 13 },
  guestNote: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: -6,
    textAlign: "center",
  },
  noticeBox: {
    backgroundColor: colors.successSurface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  noticeText: { color: colors.success, fontSize: 14, lineHeight: 20 },
  switchText: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 24,
    textAlign: "center",
  },
  link: { color: colors.text, fontWeight: "600", textDecorationLine: "underline" },
});

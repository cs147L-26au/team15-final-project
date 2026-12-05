import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Text, TextInput } from "./Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import { AUTH_REDIRECT_URL } from "../lib/auth-deep-link";
import { friendlyAuthError } from "../lib/auth-errors";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { hasSharedListing } from "../lib/share-listing";
import { useAuth } from "../providers/AuthProvider";
import AuthHero from "./AuthHero";
import { KeyboardDoneBar } from "./KeyboardDoneBar";
import { authColors, radius, size, typography } from "../theme";
import { useTheme } from "../providers/ThemeProvider";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthForm({ mode }: AuthFormProps) {
  const { scheme } = useTheme();
  const ground = authColors[scheme].ground;
  const { width, height } = useWindowDimensions();
  const { continueAsGuest } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // The hero shrinks while typing and on short phones, so fields and buttons stay in view.
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const heroWidth = (width - HERO_PAD * 2) * (keyboardOpen ? 0.5 : height < 700 ? 0.78 : 1);
  // The form lines up with the left edge of the wordmark's "s" at full size (about x 11
  // on the hero's 200 grid), and stays put while the hero shrinks for the keyboard.
  const formPad = Math.round(Math.min(40, Math.max(FORM_PAD, HERO_PAD + ((width - HERO_PAD * 2) * 9) / 200)));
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
    <View style={[styles.flex, { backgroundColor: ground }]}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.hero}>
              <AuthHero ground={ground} label={isSignUp ? "Let's get you started." : "Welcome back."} width={heroWidth} />
            </View>

            <View style={[styles.form, { paddingHorizontal: formPad }]}>
              {hasSharedListing() || isSignUp ? (
                <Text style={styles.supporting}>
                  {hasSharedListing()
                    ? `${isSignUp ? "Create an account" : "Sign in"} to see the listing that was shared with you.`
                    : "Sell what you don't need and find what you do, right on campus."}
                </Text>
              ) : (
                // Sign-in has no supporting line; the same space separates the hero from the fields.
                <View style={styles.supportingSpace} />
              )}

              {error ? <AuthMessage icon="alert-circle" message={error} tone="error" /> : null}
              {notice ? <AuthMessage icon="checkmark-circle" message={notice} tone="notice" /> : null}

              <AuthField
                autoCapitalize="none"
                autoComplete="email"
                inputAccessoryViewID="auth-keyboard"
                invalid={Boolean(error) && /email/i.test(error ?? "")}
                keyboardType="email-address"
                label="Email"
                onChangeText={setEmail}
                placeholder="you@stanford.edu"
                textContentType="emailAddress"
                value={email}
              />
              <AuthField
                autoCapitalize="none"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                hint={isSignUp ? "At least 6 characters." : undefined}
                inputAccessoryViewID="auth-keyboard"
                invalid={Boolean(error) && /password/i.test(error ?? "")}
                label="Password"
                onChangeText={setPassword}
                onSubmitEditing={isSignUp ? undefined : () => void submit()}
                placeholder={isSignUp ? "Create a password" : "Your password"}
                secureTextEntry={!showPassword}
                textContentType={isSignUp ? "newPassword" : "password"}
                trailing={
                  <Pressable
                    accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => setShowPassword((v) => !v)}
                    style={styles.eye}
                  >
                    <Ionicons color={authColors.soft} name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} />
                  </Pressable>
                }
                value={password}
              />
              {isSignUp ? (
                <AuthField
                  autoCapitalize="none"
                  autoComplete="new-password"
                  inputAccessoryViewID="auth-keyboard"
                  invalid={Boolean(error) && /match/i.test(error ?? "")}
                  label="Confirm password"
                  onChangeText={setConfirmPassword}
                  onSubmitEditing={() => void submit()}
                  placeholder="Re-enter your password"
                  secureTextEntry={!showPassword}
                  textContentType="newPassword"
                  value={confirmPassword}
                />
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
                disabled={isSubmitting}
                onPress={() => void submit()}
                style={({ pressed }) => [styles.primary, pressed && styles.pressed, isSubmitting && styles.disabled]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={ground} />
                ) : (
                  <>
                    <Text style={[styles.primaryText, { color: ground }]}>{isSignUp ? "Create account" : "Sign in"}</Text>
                    <Ionicons color={ground} name="arrow-forward" size={18} />
                  </>
                )}
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={styles.divider} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.divider} />
              </View>

              <Pressable
                accessibilityHint="Opens Selli with sample items. Nothing you do is saved."
                accessibilityRole="button"
                onPress={() => void browseAsGuest()}
                style={({ pressed }) => [styles.guest, pressed && styles.pressed]}
              >
                <Text style={styles.guestText}>Explore as guest</Text>
              </Pressable>

              <View style={styles.switchRow}>
                <Text style={styles.switchText}>{isSignUp ? "Already have an account?" : "New here?"}</Text>
                <Link asChild href={isSignUp ? "/sign-in" : "/sign-up"} replace>
                  <Pressable accessibilityRole="link" hitSlop={6} style={styles.switchLink}>
                    <Text style={styles.link}>{isSignUp ? "Sign in" : "Create an account"}</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </ScrollView>
          <KeyboardDoneBar nativeID="auth-keyboard" placement="inline" />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

type AuthFieldProps = ComponentProps<typeof TextInput> & {
  label: string;
  hint?: string;
  invalid?: boolean;
  /** A control at the right edge of the field, e.g. show or hide the password. */
  trailing?: ReactNode;
};

/** A text field for the Expressive auth ground: translucent ivory fill, ivory text, blush placeholder. */
function AuthField({ label, hint, invalid, trailing, onFocus, onBlur, ...props }: AuthFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, focused && styles.inputFocused, invalid && styles.inputInvalid]}>
        <TextInput
          accessibilityHint={hint}
          accessibilityLabel={label}
          cursorColor={authColors.text}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          placeholderTextColor={authColors.placeholder}
          selectionColor={authColors.dot}
          style={styles.input}
          {...props}
        />
        {trailing}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

/** Errors and confirmations on the auth ground, announced to screen readers. */
function AuthMessage({ message, tone, icon }: { message: string; tone: "error" | "notice"; icon: ComponentProps<typeof Ionicons>["name"] }) {
  // Same behavior as ErrorMessage: speak it as soon as it appears.
  useEffect(() => {
    if (Platform.OS === "ios" && message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  return (
    <View
      accessibilityLiveRegion={tone === "error" ? "assertive" : "polite"}
      accessibilityRole="alert"
      style={[styles.message, tone === "error" && styles.messageError]}
    >
      <Ionicons color={authColors.text} name={icon} size={18} style={styles.messageIcon} />
      <Text style={styles.messageText}>{message}</Text>
    </View>
  );
}

const HERO_PAD = 20;
const FORM_PAD = 28;

// Authentication is Selli Expressive: one solid ground in both modes, so these styles
// use the fixed auth palette rather than the theme.
const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", paddingBottom: 24, paddingTop: 12 },
  hero: { paddingHorizontal: HERO_PAD },
  form: { gap: 14, marginTop: 18 },
  supporting: { ...typography.body, color: authColors.soft, fontSize: 16, marginBottom: 6 },
  supportingSpace: { height: 28 },
  field: { gap: 6 },
  label: { color: authColors.text, fontSize: 13, fontWeight: "600" },
  inputWrap: {
    alignItems: "center",
    backgroundColor: authColors.inputFill,
    borderColor: authColors.inputBorder,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 48,
  },
  inputFocused: { borderColor: authColors.inputFocus, borderWidth: 1.5 },
  inputInvalid: { borderColor: authColors.dot, borderWidth: 2 },
  input: { color: authColors.text, flex: 1, fontSize: 16, minHeight: 46, paddingHorizontal: 14, paddingVertical: 10 },
  eye: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  hint: { color: authColors.soft, fontSize: 12, lineHeight: 16 },
  primary: {
    alignItems: "center",
    backgroundColor: authColors.text,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    marginTop: 6,
    minHeight: size.button,
  },
  primaryText: { fontSize: 17, fontWeight: "800", letterSpacing: -0.2 },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.6 },
  dividerRow: { alignItems: "center", flexDirection: "row", gap: 12 },
  divider: { backgroundColor: authColors.line, flex: 1, height: StyleSheet.hairlineWidth * 2 },
  dividerText: { color: authColors.soft, fontSize: 13 },
  guest: {
    alignItems: "center",
    borderColor: authColors.guestBorder,
    borderRadius: radius.md,
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: size.button,
  },
  guestText: { color: authColors.text, fontSize: 16, fontWeight: "700" },
  switchRow: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: 6 },
  switchText: { color: authColors.soft, fontSize: 15 },
  switchLink: { justifyContent: "center", minHeight: 44, paddingHorizontal: 6 },
  link: { color: authColors.text, fontSize: 15, fontWeight: "800" },
  message: {
    alignItems: "flex-start",
    backgroundColor: authColors.messageFill,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: 10,
    padding: 12,
  },
  messageError: { borderColor: authColors.dot, borderWidth: 1 },
  messageIcon: { marginTop: 1 },
  messageText: { color: authColors.text, flex: 1, fontSize: 14, lineHeight: 20 },
});

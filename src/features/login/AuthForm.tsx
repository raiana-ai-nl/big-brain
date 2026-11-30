import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { signInWithEmail, signUpWithEmail } from "@/features/auth/email-auth";
import { signInWithGoogle } from "@/features/auth/google-auth";
import { useAuthAction } from "@/features/auth/useAuthAction";
import { fonts, palette } from "@/features/onboarding/theme";

type Mode = "create" | "signIn";
type Fields = { name: string; email: string; password: string };

const MIN_PASSWORD = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COPY: Record<Mode, { submit: string; switchPrompt: string; switchAction: string }> = {
  create: { submit: "Create account", switchPrompt: "Already have an account?", switchAction: "Sign in" },
  signIn: { submit: "Sign in", switchPrompt: "New to Big Brain?", switchAction: "Create an account" },
};

function validate(mode: Mode, fields: Fields): string | null {
  if (mode === "create" && !fields.name.trim()) return "Enter your name.";
  if (!EMAIL_PATTERN.test(fields.email.trim())) return "Enter a valid email address.";
  if (fields.password.length < MIN_PASSWORD) return `Use a password with at least ${MIN_PASSWORD} characters.`;
  return null;
}

function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor={palette.muted} style={styles.input} {...props} />;
}

function GoogleButton({ busy, onPress }: { busy: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.google, busy && styles.inactive]} onPress={onPress} disabled={busy} accessibilityRole="button">
      {busy ? (
        <ActivityIndicator color={palette.ink} />
      ) : (
        <>
          <Text style={styles.googleMark}>G</Text>
          <Text style={styles.googleText}>Continue with Google</Text>
        </>
      )}
    </Pressable>
  );
}

function Divider() {
  return (
    <View style={styles.divider}>
      <View style={styles.dividerLine} />
      <Text style={styles.dividerText}>or</Text>
      <View style={styles.dividerLine} />
    </View>
  );
}

export function AuthForm() {
  const [mode, setMode] = useState<Mode>("create");
  const [fields, setFields] = useState<Fields>({ name: "", email: "", password: "" });
  const email = useAuthAction();
  const google = useAuthAction();
  const copy = COPY[mode];
  const busy = email.busy || google.busy;
  const error = google.error ?? email.error;

  const update = (key: keyof Fields) => (value: string) => setFields((current) => ({ ...current, [key]: value }));

  const submit = () => {
    google.setError(null);
    const problem = validate(mode, fields);
    if (problem) {
      email.setError(problem);
      return;
    }
    email.run(() => (mode === "create" ? signUpWithEmail(fields) : signInWithEmail(fields)));
  };

  const continueWithGoogle = () => {
    email.setError(null);
    google.run(signInWithGoogle);
  };

  const switchMode = () => {
    email.setError(null);
    google.setError(null);
    setMode(mode === "create" ? "signIn" : "create");
  };

  return (
    <View style={styles.form}>
      <GoogleButton busy={google.busy} onPress={continueWithGoogle} />
      <Divider />
      {mode === "create" && (
        <Field value={fields.name} onChangeText={update("name")} placeholder="Name" autoComplete="name" textContentType="name" returnKeyType="next" />
      )}
      <Field
        value={fields.email}
        onChangeText={update("email")}
        placeholder="Email"
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
      />
      <Field
        value={fields.password}
        onChangeText={update("password")}
        placeholder="Password"
        secureTextEntry
        autoComplete={mode === "create" ? "new-password" : "current-password"}
        textContentType={mode === "create" ? "newPassword" : "password"}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <Pressable style={[styles.submit, busy && styles.inactive]} onPress={submit} disabled={busy} accessibilityRole="button">
        {email.busy ? <ActivityIndicator color={palette.surface} /> : <Text style={styles.submitText}>{copy.submit}</Text>}
      </Pressable>
      <Pressable onPress={switchMode} accessibilityRole="button" hitSlop={8}>
        <Text style={styles.switch}>
          {copy.switchPrompt} <Text style={styles.switchAction}>{copy.switchAction}</Text>
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10, marginTop: 18 },
  google: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleMark: { fontFamily: fonts.bodySemibold, fontSize: 17, color: palette.person },
  googleText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.ink },
  divider: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 2 },
  dividerLine: { flex: 1, height: 1, backgroundColor: palette.line },
  dividerText: { fontFamily: fonts.body, fontSize: 12, color: palette.muted },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontFamily: fonts.body,
    fontSize: 15,
    color: palette.ink,
    backgroundColor: palette.surface,
  },
  error: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.school },
  submit: { height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: palette.ink, marginTop: 4 },
  inactive: { opacity: 0.6 },
  submitText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.surface },
  switch: { fontFamily: fonts.body, fontSize: 13, color: palette.muted, textAlign: "center", marginTop: 6 },
  switchAction: { fontFamily: fonts.bodySemibold, color: palette.ink },
});

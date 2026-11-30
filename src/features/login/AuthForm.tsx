import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { usePhoneAuth } from "@/features/auth/usePhoneAuth";
import { fonts, palette } from "@/features/onboarding/theme";

const CODE_LENGTH = 6;
const E164_PATTERN = /^\+[1-9]\d{7,14}$/;
const PHONE_SEPARATORS = /[\s\-().]/g;

function normalizePhone(raw: string): string {
  return raw.replace(PHONE_SEPARATORS, "");
}

function validateDetails(name: string, phone: string): string | null {
  if (!name.trim()) return "Enter your name.";
  if (!E164_PATTERN.test(phone)) return "Enter your number with the country code, like +31 6 12345678.";
  return null;
}

function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor={palette.muted} style={styles.input} {...props} />;
}

function SubmitButton({ label, busy, onPress }: { label: string; busy: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.submit, busy && styles.submitBusy]} onPress={onPress} disabled={busy} accessibilityRole="button">
      {busy ? <ActivityIndicator color={palette.surface} /> : <Text style={styles.submitText}>{label}</Text>}
    </Pressable>
  );
}

function TextLink({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" hitSlop={8}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

export function AuthForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const { busy, error, setError, codeSent, sendCode, confirmCode, changeNumber } = usePhoneAuth();
  const normalizedPhone = normalizePhone(phone);

  const requestCode = () => {
    const problem = validateDetails(name, normalizedPhone);
    if (problem) {
      setError(problem);
      return;
    }
    setCode("");
    sendCode(normalizedPhone);
  };

  const verify = () => {
    if (code.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code from the SMS.`);
      return;
    }
    confirmCode(code, name.trim());
  };

  if (codeSent) {
    return (
      <View style={styles.form}>
        <Text style={styles.hint}>Enter the code we sent to {normalizedPhone}.</Text>
        <Field
          value={code}
          onChangeText={setCode}
          placeholder="6-digit code"
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={CODE_LENGTH}
          returnKeyType="go"
          onSubmitEditing={verify}
        />
        {error && <Text style={styles.error}>{error}</Text>}
        <SubmitButton label="Verify" busy={busy} onPress={verify} />
        <View style={styles.links}>
          <TextLink label="Resend code" onPress={requestCode} disabled={busy} />
          <TextLink label="Change number" onPress={changeNumber} disabled={busy} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.form}>
      <Field value={name} onChangeText={setName} placeholder="Name" autoComplete="name" textContentType="name" returnKeyType="next" />
      <Field
        value={phone}
        onChangeText={setPhone}
        placeholder="Phone number, like +31 6 12345678"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        returnKeyType="go"
        onSubmitEditing={requestCode}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <SubmitButton label="Send code" busy={busy} onPress={requestCode} />
      <Text style={styles.fine}>{"We'll text you a 6-digit code. Standard SMS rates may apply."}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10, marginTop: 18 },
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
  hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: palette.muted },
  error: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: palette.school },
  submit: { height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: palette.ink, marginTop: 4 },
  submitBusy: { opacity: 0.7 },
  submitText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: palette.surface },
  links: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  link: { fontFamily: fonts.bodySemibold, fontSize: 13, color: palette.ink },
  fine: { fontFamily: fonts.body, fontSize: 12, color: palette.muted, textAlign: "center", marginTop: 6 },
});

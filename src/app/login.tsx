import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { LoginScreen } from "@/features/login/LoginScreen";

export default function Login() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />
      <LoginScreen />
    </>
  );
}

import { requireNativeModule } from "expo";

type PushRegisterNativeModule = {
  register(): Promise<void>;
};

const native = requireNativeModule<PushRegisterNativeModule>("PushRegister");

// Asks iOS to register this app with Apple's push service. The Firebase library skips this
// on Apple Silicon simulators, so without it a simulator never gets a push token.
export function registerForPush(): Promise<void> {
  return native.register();
}

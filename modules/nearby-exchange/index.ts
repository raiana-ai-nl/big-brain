import { requireNativeModule, type NativeModule } from "expo";

export type ExchangeState = "searching" | "connecting" | "connected" | "disconnected";

type Events = {
  onState: (event: { state: ExchangeState }) => void;
  onMessage: (event: { text: string }) => void;
  onError: (event: { message: string }) => void;
};

declare class NearbyExchangeNativeModule extends NativeModule<Events> {
  newCode(): Promise<string>;
  start(code: string): Promise<void>;
  send(text: string): Promise<void>;
  stop(): Promise<void>;
}

// A direct link to one nearby phone (Bluetooth or peer-to-peer Wi-Fi, no server). The two phones find
// each other only when both started with the same code; every message is sealed with a key made from it.
export const nearbyExchange = requireNativeModule<NearbyExchangeNativeModule>("NearbyExchange");

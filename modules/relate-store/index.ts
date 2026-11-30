import { requireNativeModule } from "expo";

export type Row = Record<string, unknown>;

type RelateStoreNativeModule = {
  query(cypher: string, parameters: Record<string, string>): Promise<Row[]>;
  storePath(): Promise<string>;
};

const native = requireNativeModule<RelateStoreNativeModule>("RelateStore");

export function query(
  cypher: string,
  parameters: Record<string, string> = {},
): Promise<Row[]> {
  return native.query(cypher, parameters);
}

export function storePath(): Promise<string> {
  return native.storePath();
}

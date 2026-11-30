import { requireNativeModule } from "expo";

export type Row = Record<string, unknown>;

// JSON-compatible values: strings, numbers, booleans, null, lists and objects of these.
export type Parameters = Record<string, unknown>;
export type Statement = { cypher: string; parameters?: Parameters };

type RelateStoreNativeModule = {
  query(cypher: string, parametersJson: string): Promise<Row[]>;
  transaction(statementsJson: string): Promise<Row[][]>;
  storePath(): Promise<string>;
};

const native = requireNativeModule<RelateStoreNativeModule>("RelateStore");

export function query(cypher: string, parameters: Parameters = {}): Promise<Row[]> {
  return native.query(cypher, JSON.stringify(parameters));
}

// Runs the statements in one write transaction: all commit, or none do. Returns each statement's rows.
export function transaction(statements: Statement[]): Promise<Row[][]> {
  return native.transaction(JSON.stringify(statements));
}

export function storePath(): Promise<string> {
  return native.storePath();
}

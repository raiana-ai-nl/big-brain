import ExpoModulesCore
import Relate

public class RelateStoreModule: Module {
  private let store = RelateStore()

  public func definition() -> ModuleDefinition {
    Name("RelateStore")

    // Parameters arrive as JSON so lists, maps, numbers, booleans and null keep their types.
    AsyncFunction("query") { (cypher: String, parametersJson: String) async throws -> [[String: Any]] in
      let result = try await self.store.run(cypher, try cypherParameters(parametersJson))
      return rows(result)
    }

    AsyncFunction("transaction") { (statementsJson: String) async throws -> [[[String: Any]]] in
      let results = try await self.store.runAll(try statements(statementsJson))
      return results.map(rows)
    }

    AsyncFunction("storePath") { () async throws -> String in
      try await self.store.path()
    }
  }
}

struct InvalidParameters: LocalizedError {
  let reason: String
  var errorDescription: String? { "Invalid query parameters: \(reason)" }
}

private func rows(_ result: QueryResult) -> [[String: Any]] {
  result.map { record in record.dictionary.mapValues(javaScriptValue) }
}

private func statements(_ json: String) throws -> [Statement] {
  guard let list = try JSONSerialization.jsonObject(with: Data(json.utf8)) as? [[String: Any]] else {
    throw InvalidParameters(reason: "expected a list of statements")
  }
  return try list.map { item in
    guard let cypher = item["cypher"] as? String else { throw InvalidParameters(reason: "statement without cypher") }
    let parameters = try (item["parameters"] as? [String: Any] ?? [:]).mapValues(cypherValue)
    return Statement(cypher, parameters)
  }
}

private func cypherParameters(_ json: String) throws -> [String: CypherValue] {
  guard let map = try JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any] else {
    throw InvalidParameters(reason: "expected an object")
  }
  return try map.mapValues(cypherValue)
}

// JSON value -> Cypher value; the inverse of javaScriptValue below.
private func cypherValue(_ value: Any) throws -> CypherValue {
  switch value {
  case is NSNull: return .null
  case let number as NSNumber:
    if CFGetTypeID(number) == CFBooleanGetTypeID() { return .bool(number.boolValue) }
    return CFNumberIsFloatType(number) ? .float(number.doubleValue) : .int(number.int64Value)
  case let string as String: return .string(string)
  case let list as [Any]: return .list(try list.map(cypherValue))
  case let map as [String: Any]: return .map(try map.mapValues(cypherValue))
  default: throw InvalidParameters(reason: "unsupported value \(type(of: value))")
  }
}

private func javaScriptValue(_ value: CypherValue) -> Any {
  switch value {
  case .null: return NSNull()
  case .bool(let bool): return bool
  case .int(let int): return Int(int)
  case .float(let double): return double
  case .string(let string): return string
  case .list(let list): return list.map(javaScriptValue)
  case .map(let map): return map.mapValues(javaScriptValue)
  default: return String(describing: value)
  }
}

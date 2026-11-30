import ExpoModulesCore
import Relate

public class RelateStoreModule: Module {
  private let store = RelateStore()

  public func definition() -> ModuleDefinition {
    Name("RelateStore")

    AsyncFunction("query") { (cypher: String, parameters: [String: String]) async throws -> [[String: Any]] in
      let result = try await self.store.run(cypher, parameters)
      return result.map { record in record.dictionary.mapValues(javaScriptValue) }
    }

    AsyncFunction("storePath") { () async throws -> String in
      try await self.store.path()
    }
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

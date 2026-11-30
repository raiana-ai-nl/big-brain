import Foundation
import Relate

private let storeFileName = "user-data.rl"

actor RelateStore {
  private var database: Database?

  func run(_ cypher: String, _ parameters: [String: CypherValue]) async throws -> QueryResult {
    try await open().write { transaction in
      try transaction.query(cypher, parameters)
    }
  }

  // All statements commit together, or none do.
  func runAll(_ statements: [Statement]) async throws -> [QueryResult] {
    try await open().write(statements)
  }

  func path() throws -> String {
    try open().path
  }

  private func open() throws -> Database {
    if let database {
      return database
    }
    let url = try Database.defaultStoreURL(named: storeFileName)
    let opened = try Database(path: url.path)
    database = opened
    return opened
  }
}

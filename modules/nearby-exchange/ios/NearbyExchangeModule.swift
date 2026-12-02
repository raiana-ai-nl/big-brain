import ExpoModulesCore

public class NearbyExchangeModule: Module {
  private var exchange: NearbyExchange?

  public func definition() -> ModuleDefinition {
    Name("NearbyExchange")

    Events("onState", "onMessage", "onError")

    AsyncFunction("newCode") { () -> String in
      NearbyExchange.newCode()
    }

    // Starts looking for the phone that holds the same code. A new start replaces the old one.
    AsyncFunction("start") { (code: String) in
      self.exchange?.stop()
      let exchange = NearbyExchange(code: code)
      exchange.onState = { [weak self] state in self?.sendEvent("onState", ["state": state]) }
      exchange.onMessage = { [weak self] text in self?.sendEvent("onMessage", ["text": text]) }
      exchange.onError = { [weak self] message in self?.sendEvent("onError", ["message": message]) }
      self.exchange = exchange
      exchange.start()
    }

    AsyncFunction("send") { (text: String) in
      guard let exchange = self.exchange else { throw NearbyExchangeError(reason: "No exchange was started") }
      try exchange.send(text)
    }

    AsyncFunction("stop") {
      self.exchange?.stop()
      self.exchange = nil
    }

    OnDestroy {
      self.exchange?.stop()
    }
  }
}

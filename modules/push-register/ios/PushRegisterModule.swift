import ExpoModulesCore
import UIKit

public class PushRegisterModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PushRegister")

    // Returns at once: the token arrives later through the app delegate, where Firebase picks it up.
    AsyncFunction("register") {
      DispatchQueue.main.async {
        UIApplication.shared.registerForRemoteNotifications()
      }
    }
  }
}

import CryptoKit
import Foundation
import MultipeerConnectivity

struct NearbyExchangeError: LocalizedError {
  let reason: String
  var errorDescription: String? { reason }
}

// One direct link between two nearby phones that hold the same code.
// Both phones run the same steps: announce, look for the other, connect, then send sealed messages.
final class NearbyExchange: NSObject, @unchecked Sendable {
  // Bonjour name: also listed under NSBonjourServices in Info.plist (_bb-met._tcp and _bb-met._udp).
  static let serviceType = "bb-met"
  private static let inviteTimeout: TimeInterval = 20

  var onState: ((String) -> Void)?
  var onMessage: ((String) -> Void)?
  var onError: ((String) -> Void)?

  private let key: SymmetricKey
  private let room: String
  // A random name per attempt: nothing about the person is announced to the room.
  private let me = MCPeerID(displayName: UUID().uuidString)
  private let session: MCSession
  private let advertiser: MCNearbyServiceAdvertiser
  private let browser: MCNearbyServiceBrowser
  private let lock = NSLock()
  private var other: MCPeerID?
  private var stopped = false

  // Letters and digits that are hard to mix up when read aloud or typed (no 0/O, 1/I).
  private static let alphabet = Array("ABCDEFGHJKLMNPQRSTUVWXYZ23456789")
  static let codeLength = 8

  // A fresh code from the system's secure random numbers.
  static func newCode() -> String {
    var random = SystemRandomNumberGenerator()
    return String((0..<codeLength).map { _ in alphabet.randomElement(using: &random)! })
  }

  // The key seals every message; the room tag lets the two phones recognise each other.
  // Both come from the code, and the tag in the air does not give the key away.
  init(code: String) {
    let secret = SymmetricKey(data: Data(code.utf8))
    let salt = Data("big-brain-meet".utf8)
    key = HKDF<SHA256>.deriveKey(inputKeyMaterial: secret, salt: salt, info: Data("bb-met-key".utf8), outputByteCount: 32)
    let tag = HKDF<SHA256>.deriveKey(inputKeyMaterial: secret, salt: salt, info: Data("bb-met-room".utf8), outputByteCount: 8)
    room = tag.withUnsafeBytes { $0.map { String(format: "%02x", $0) }.joined() }
    session = MCSession(peer: me, securityIdentity: nil, encryptionPreference: .required)
    advertiser = MCNearbyServiceAdvertiser(peer: me, discoveryInfo: ["room": room], serviceType: Self.serviceType)
    browser = MCNearbyServiceBrowser(peer: me, serviceType: Self.serviceType)
    super.init()
    session.delegate = self
    advertiser.delegate = self
    browser.delegate = self
  }

  func start() {
    onState?("searching")
    advertiser.startAdvertisingPeer()
    browser.startBrowsingForPeers()
  }

  func stop() {
    lock.withLock { stopped = true }
    stopLooking()
    session.disconnect()
  }

  func send(_ text: String) throws {
    guard let peer = lock.withLock({ other }) else { throw NearbyExchangeError(reason: "The other phone is not connected") }
    guard let sealed = try AES.GCM.seal(Data(text.utf8), using: key).combined else {
      throw NearbyExchangeError(reason: "Could not seal the message")
    }
    try session.send(sealed, toPeers: [peer], with: .reliable)
  }

  private func stopLooking() {
    advertiser.stopAdvertisingPeer()
    browser.stopBrowsingForPeers()
  }
}

extension NearbyExchange: MCNearbyServiceBrowserDelegate {
  func browser(_ browser: MCNearbyServiceBrowser, foundPeer peerID: MCPeerID, withDiscoveryInfo info: [String: String]?) {
    // Both phones see each other; only the one with the smaller name invites, so there is one link.
    guard info?["room"] == room, me.displayName < peerID.displayName, lock.withLock({ other == nil && !stopped }) else { return }
    browser.invitePeer(peerID, to: session, withContext: Data(room.utf8), timeout: Self.inviteTimeout)
  }

  func browser(_ browser: MCNearbyServiceBrowser, lostPeer peerID: MCPeerID) {}

  func browser(_ browser: MCNearbyServiceBrowser, didNotStartBrowsingForPeers error: Error) {
    onError?("Could not look for the other phone: \(error.localizedDescription)")
  }
}

extension NearbyExchange: MCNearbyServiceAdvertiserDelegate {
  func advertiser(
    _ advertiser: MCNearbyServiceAdvertiser,
    didReceiveInvitationFromPeer peerID: MCPeerID,
    withContext context: Data?,
    invitationHandler: @escaping (Bool, MCSession?) -> Void
  ) {
    let accept = context == Data(room.utf8) && lock.withLock({ other == nil && !stopped })
    invitationHandler(accept, accept ? session : nil)
  }

  func advertiser(_ advertiser: MCNearbyServiceAdvertiser, didNotStartAdvertisingPeer error: Error) {
    onError?("Could not announce this phone: \(error.localizedDescription)")
  }
}

extension NearbyExchange: MCSessionDelegate {
  func session(_ session: MCSession, peer peerID: MCPeerID, didChange state: MCSessionState) {
    switch state {
    case .connecting:
      onState?("connecting")
    case .connected:
      lock.withLock { other = peerID }
      stopLooking()
      onState?("connected")
    case .notConnected:
      let wasLinked = lock.withLock { () -> Bool in
        guard other == peerID else { return false }
        other = nil
        return !stopped
      }
      if wasLinked { onState?("disconnected") }
    @unknown default:
      break
    }
  }

  func session(_ session: MCSession, didReceive data: Data, fromPeer peerID: MCPeerID) {
    // A message that does not open with our key comes from a phone with another code: drop it and say so.
    guard let box = try? AES.GCM.SealedBox(combined: data), let plain = try? AES.GCM.open(box, using: key),
          let text = String(data: plain, encoding: .utf8) else {
      onError?("The other phone uses a different code")
      return
    }
    onMessage?(text)
  }

  func session(_ session: MCSession, didReceive stream: InputStream, withName streamName: String, fromPeer peerID: MCPeerID) {}
  func session(_ session: MCSession, didStartReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, with progress: Progress) {}
  func session(_ session: MCSession, didFinishReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, at localURL: URL?, withError error: Error?) {}
}

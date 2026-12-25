import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GameViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Shows the launch screen's paper colour until the page has drawn itself, instead of a white or
/// black flash.
final class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        webView?.backgroundColor = UIColor(named: "Paper")
        webView?.scrollView.backgroundColor = UIColor(named: "Paper")
    }
}

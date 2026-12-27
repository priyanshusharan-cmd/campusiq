import CampusApp
import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {}

/// Named in Info.plist. iOS remembers scenes across updates, and then no longer asks the app delegate for one.
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = RootViewController()
        window.makeKeyAndVisible()
        self.window = window
        follow(options.urlContexts)
    }

    func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
        follow(contexts)
    }

    /// Opens the screen of a campusiq:// link.
    private func follow(_ contexts: Set<UIOpenURLContext>) {
        guard let url = contexts.first?.url, url.scheme == "campusiq" else { return }
        MainViewControllerKt.openLink(url: url.absoluteString)
    }
}

/// Holds the screens, which are written in Kotlin in the `app` module, and colours the status bar as they ask.
final class RootViewController: UIViewController {
    private var hasLightStatusBar = true {
        didSet { setNeedsStatusBarAppearanceUpdate() }
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { hasLightStatusBar ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        let screens = MainViewControllerKt.MainViewController(onStatusBar: { [weak self] isLight in
            self?.hasLightStatusBar = isLight.boolValue
        })
        addChild(screens)
        screens.view.frame = view.bounds
        screens.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(screens.view)
        screens.didMove(toParent: self)
    }
}

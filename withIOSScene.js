const { withAppDelegate } = require('expo/config-plugins');

// Expo SDK 54 starts React Native before UIKit has connected a window scene.
const sceneDelegate = `
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene,
          let app = UIApplication.shared.delegate as? AppDelegate,
          let factory = app.reactNativeFactory else { return }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    app.window = window
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: app.launchOptions)
    app.launchOptions = nil

    self.scene(scene, openURLContexts: connectionOptions.urlContexts)
    for activity in connectionOptions.userActivities {
      self.scene(scene, continue: activity)
    }
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    guard let app = UIApplication.shared.delegate as? AppDelegate else { return }
    for context in contexts {
      var options: [UIApplication.OpenURLOptionsKey: Any] = [
        .openInPlace: context.options.openInPlace
      ]
      options[.sourceApplication] = context.options.sourceApplication
      _ = app.application(UIApplication.shared, open: context.url, options: options)
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    guard let app = UIApplication.shared.delegate as? AppDelegate else { return }
    _ = app.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
  }
}
`;

module.exports = config => withAppDelegate(config, config => {
  const file = config.modResults;
  if (file.contents.includes('class SceneDelegate:')) return config;

  const startup = /#if os\(iOS\) \|\| os\(tvOS\)\s+window = UIWindow\(frame: UIScreen.main.bounds\)\s+factory\.startReactNative\([^)]*\)\s+#endif/;
  if (file.language !== 'swift' || !startup.test(file.contents)) {
    throw new Error('Review the Expo AppDelegate template before applying the Stride scene migration.');
  }
  file.contents = file.contents
    .replace('var window: UIWindow?', 'var window: UIWindow?\n  var launchOptions: [UIApplication.LaunchOptionsKey: Any]?')
    .replace(startup, '    self.launchOptions = launchOptions') + sceneDelegate;
  return config;
});

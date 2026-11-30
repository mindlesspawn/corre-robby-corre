import XCTest
import StoreKitTest

/// Records the unmodified app's current parent gates and tip menu via visible controls.
/// The catalog is local to Xcode. This capture does not test completed purchases.
final class ReviewCaptureTests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.mindlesspawn.correrobbycorre")
    private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private var session: SKTestSession!
    private var markers: [[String: Any]] = []
    private var output: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("review-capture", isDirectory: true)
    }

    override func setUpWithError() throws {
        continueAfterFailure = false
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        let config = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "Tips", withExtension: "storekit"))
        session = try SKTestSession(contentsOf: config)
        session.resetToDefaultState()
        session.clearTransactions()
        session.disableDialogs = false
        session.storefront = "USA"
        session.locale = Locale(identifier: "en_US")
        XCUIDevice.shared.orientation = .portrait
        app.launchArguments = ["-AppleLanguages", "(en)", "-AppleLocale", "en_US"]
        app.launch()
    }

    override func tearDownWithError() throws {
        try capture("last-screen")
        try (app.debugDescription + "\nSPRINGBOARD\n" + springboard.debugDescription)
            .write(to: output.appendingPathComponent("accessibility.txt"), atomically: true, encoding: .utf8)
        try JSONSerialization.data(withJSONObject: markers, options: [.prettyPrinted, .sortedKeys])
            .write(to: output.appendingPathComponent("markers.json"))
    }

    private func mark(_ name: String) throws {
        markers.append(["name": name, "time": Date().timeIntervalSince1970])
        try JSONSerialization.data(withJSONObject: markers, options: [.prettyPrinted, .sortedKeys])
            .write(to: output.appendingPathComponent("markers.json"))
    }

    private func capture(_ name: String) throws {
        let shot = XCUIScreen.main.screenshot()
        try shot.pngRepresentation.write(to: output.appendingPathComponent("\(name).png"))
        let attachment = XCTAttachment(screenshot: shot)
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
        try mark("screenshot-\(name)")
    }

    private func button(_ label: String) -> XCUIElement {
        // HTML details/summary can be exposed as a disclosure or static text.
        if label == "Language, sound & more" {
            return app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
        }
        // Keep the query lazy: a catalog button may appear after this lookup,
        // and its eventual label includes the localized price.
        return app.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", label)).firstMatch
    }

    private func tap(_ label: String, timeout: TimeInterval = 15) {
        let target = button(label)
        if !target.waitForExistence(timeout: timeout) {
            // WebKit can omit offscreen controls from its accessibility tree.
            for _ in 0..<4 {
                app.swipeUp()
                if target.waitForExistence(timeout: 2) { break }
            }
        }
        XCTAssertTrue(target.exists, "Missing button: \(label)")
        let bounds = app.frame
        var frame = target.frame
        for _ in 0..<5 {
            if !frame.isEmpty && bounds.contains(CGPoint(x: frame.midX, y: frame.midY)) { break }
            if frame.midY < bounds.minY { app.swipeDown() } else { app.swipeUp() }
            frame = target.frame
        }
        XCTAssertFalse(frame.isEmpty, "Button has no visible frame: \(label)")
        XCTAssertTrue(bounds.contains(CGPoint(x: frame.midX, y: frame.midY)), "Button is offscreen: \(label)")
        // Resolve geometry once. A coordinate tied to a WebKit element repeatedly
        // resnapshots the animated page while synthesizing the same tap.
        app.coordinate(withNormalizedOffset: .zero)
            .withOffset(CGVector(dx: frame.midX - bounds.minX, dy: frame.midY - bounds.minY))
            .press(forDuration: 0.15)
    }

    private func waitText(_ text: String, timeout: TimeInterval = 20) {
        let element = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
        XCTAssertTrue(element.waitForExistence(timeout: timeout), "Missing text: \(text)")
    }

    private func answerParentQuestion(_ name: String) throws {
        let question = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "What is ")).firstMatch
        XCTAssertTrue(question.waitForExistence(timeout: 10))
        Thread.sleep(forTimeInterval: 2)
        try mark(name)
        try capture(name)
        let numbers = question.label.components(separatedBy: CharacterSet.decimalDigits.inverted).compactMap(Int.init)
        XCTAssertEqual(numbers.count, 2)
        let answer = app.textFields.firstMatch
        XCTAssertTrue(answer.waitForExistence(timeout: 5))
        answer.tap()
        answer.typeText(String(numbers[0] * numbers[1]))
        tap("Continue")
    }

    private func openTips() throws {
        tap("Support the game")
        try answerParentQuestion("tip-parent-question")
        XCTAssertTrue(button("Small tip").waitForExistence(timeout: 30), "StoreKit catalog did not load")
        XCTAssertTrue(button("Small tip").isEnabled)
        for (name, price) in [("Small tip", "$0.99"), ("Medium tip", "$2.99"), ("Large tip", "$4.99")] {
            XCTAssertTrue(button(name).label.contains(price), "Wrong local test price: \(button(name).label)")
        }
        Thread.sleep(forTimeInterval: 2)
    }

    private func systemButton(_ labels: [String], timeout: TimeInterval = 15) -> XCUIElement? {
        let deadline = Date().addingTimeInterval(timeout)
        while Date() < deadline {
            for owner in [app, springboard] {
                for label in labels {
                    let target = owner.buttons.matching(NSPredicate(format: "label ==[c] %@", label)).firstMatch
                    if target.exists && target.isHittable { return target }
                }
            }
            Thread.sleep(forTimeInterval: 0.3)
        }
        return nil
    }

    func testReviewWalkthrough() throws {
        if button("English").waitForExistence(timeout: 60) {
            // The first visible frame can precede Simulator input readiness.
            for attempt in 1...3 {
                tap("English")
                if button("Settings").waitForExistence(timeout: 10) { break }
                try capture("language-attempt-\(attempt)")
                if !button("English").exists { break }
            }
        }
        XCTAssertTrue(button("Settings").waitForExistence(timeout: 30), "The language choice did not open the home screen")
        Thread.sleep(forTimeInterval: 5)
        try mark("start")
        try capture("home")
        Thread.sleep(forTimeInterval: 3)

        tap("Settings")
        try answerParentQuestion("settings-parent-question")
        XCTAssertTrue(button("Done").waitForExistence(timeout: 10), "Settings did not open")
        try mark("settings")
        try capture("settings")
        tap("Language, sound & more")
        XCTAssertTrue(button("Support the game").waitForExistence(timeout: 10))
        try capture("settings-expanded")
        try openTips()
        try capture("tip-menu")
        // Each product's review screenshot shows the real menu with all three prices.
        // Do not represent these captures as successful App Store purchases.
        for size in ["small", "medium", "large"] {
            try capture("tip-\(size)")
        }
        Thread.sleep(forTimeInterval: 4)
        try mark("end")
    }
}

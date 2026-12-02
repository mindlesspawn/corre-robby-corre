import XCTest

/// Records only visible interactions in the production app, with fresh simulator data.
/// No injected game state, changed rewards, or simulated gameplay.
final class GameplayCaptureTests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.mindlesspawn.correrobbycorre")
    private var markers: [[String: Any]] = []
    private var output: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("review-capture", isDirectory: true)
    }
    override func setUpWithError() throws {
        continueAfterFailure = false
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        XCUIDevice.shared.orientation = .portrait
        app.launchArguments = ["-AppleLanguages", "(en)", "-AppleLocale", "en_US"]
        app.launch()
    }
    override func tearDownWithError() throws {
        try shot("last-screen")
        try app.debugDescription.write(to: output.appendingPathComponent("accessibility.txt"), atomically: true, encoding: .utf8)
    }
    private func mark(_ name: String) throws {
        markers.append(["name": name, "time": Date().timeIntervalSince1970])
        try JSONSerialization.data(withJSONObject: markers, options: [.prettyPrinted, .sortedKeys])
            .write(to: output.appendingPathComponent("markers.json"))
    }
    private func shot(_ name: String) throws {
        try XCUIScreen.main.screenshot().pngRepresentation.write(to: output.appendingPathComponent("\(name).png"))
        try mark("screenshot-\(name)")
    }
    private func target(_ label: String) -> XCUIElement {
        // WebKit exposes aria-pressed choices as switches/checkboxes, not buttons.
        app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", label)).firstMatch
    }
    private func tap(_ label: String, timeout: TimeInterval = 20) {
        let control = target(label)
        XCTAssertTrue(control.waitForExistence(timeout: timeout), "Missing control: \(label)")
        let frame = control.frame, bounds = app.frame
        XCTAssertFalse(frame.isEmpty)
        XCTAssertTrue(bounds.contains(CGPoint(x: frame.midX, y: frame.midY)))
        app.coordinate(withNormalizedOffset: .zero)
            .withOffset(CGVector(dx: frame.midX - bounds.minX, dy: frame.midY - bounds.minY))
            .press(forDuration: 0.12)
    }
    private func touch(_ x: CGFloat, _ y: CGFloat) {
        app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)).press(forDuration: 0.12)
    }
    func testGameplayPreview() throws {
        XCTAssertTrue(target("English").waitForExistence(timeout: 60))
        tap("English")
        tap("Ages 3–4")
        tap("Done")
        tap("Dinosaur")
        Thread.sleep(forTimeInterval: 5)
        try mark("home")
        try shot("home")
        Thread.sleep(forTimeInterval: 4)
        tap("Play")
        if target("Skip practice").waitForExistence(timeout: 10) { tap("Skip practice") }
        Thread.sleep(forTimeInterval: 5)
        try mark("gameplay")
        try shot("question")
        // Play through the real five-question round. Alternate visible door cards.
        // The preview editor will select actual success/teaching moments from footage.
        for step in 0..<30 {
            if target("Skip party").exists || target("Play again").exists { break }
            try mark("choice-\(step)")
            try shot("question-\(step)")
            touch([CGFloat(0.26), 0.50, 0.74][step % 3], 0.47)
            Thread.sleep(forTimeInterval: 2)
            try shot("feedback-\(step)")
            Thread.sleep(forTimeInterval: 3)
        }
        XCTAssertTrue(target("Skip party").waitForExistence(timeout: 15), "Round did not reach the party")
        try mark("party")
        try shot("party")
        // Taps stay in the bubble area, clear of the bottom Skip party control.
        for point in [(0.3, 0.38), (0.65, 0.45), (0.45, 0.55), (0.7, 0.3)] {
            touch(CGFloat(point.0), CGFloat(point.1))
        }
        Thread.sleep(forTimeInterval: 2)
        if target("Skip party").exists { tap("Skip party") }
        XCTAssertTrue(target("Play again").waitForExistence(timeout: 20))
        try mark("reward")
        try shot("reward")
        Thread.sleep(forTimeInterval: 3)
        tap("Open gift")
        Thread.sleep(forTimeInterval: 3)
        try mark("world")
        try shot("world-before")
        // Select an actual earned gift; capture its placement and castle controls.
        tap("Flowers")
        Thread.sleep(forTimeInterval: 4)
        try shot("world")
        Thread.sleep(forTimeInterval: 4)
        try mark("end")
    }
}

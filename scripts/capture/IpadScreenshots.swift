import XCTest

/// Captures actual native iPad screens using only the public app interface.
final class IpadScreenshots: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.mindlesspawn.correrobbycorre")
    private var output: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("review-capture", isDirectory: true)
    }
    private func target(_ label: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", label)).firstMatch
    }
    private func tap(_ label: String) {
        let control = target(label)
        XCTAssertTrue(control.waitForExistence(timeout: 60), "Missing control: \(label)")
        let frame = control.frame, bounds = app.frame
        XCTAssertFalse(frame.isEmpty)
        app.coordinate(withNormalizedOffset: .zero)
            .withOffset(CGVector(dx: frame.midX - bounds.minX, dy: frame.midY - bounds.minY))
            .press(forDuration: 0.12)
    }
    private func shot(_ name: String) throws {
        try XCUIScreen.main.screenshot().pngRepresentation.write(to: output.appendingPathComponent(name + ".png"))
    }
    override func tearDownWithError() throws {
        try shot("last-screen")
        try app.debugDescription.write(to: output.appendingPathComponent("accessibility.txt"), atomically: true, encoding: .utf8)
    }
    func testIpadStoreScreenshots() throws {
        continueAfterFailure = false
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        XCUIDevice.shared.orientation = .portrait
        app.launchArguments = ["-AppleLanguages", "(en)", "-AppleLocale", "en_US"]
        app.launch()
        tap("English")
        tap("Done")
        Thread.sleep(forTimeInterval: 3)
        try shot("01-choose-character")
        tap("Play")
        if target("Skip practice").waitForExistence(timeout: 10) { tap("Skip practice") }
        Thread.sleep(forTimeInterval: 5)
        XCTAssertTrue(target("Hear the question or count with me").waitForExistence(timeout: 20))
        try shot("02-count-and-choose")
        tap("Hear the question or count with me")
        Thread.sleep(forTimeInterval: 1)
        try shot("03-counting-help")
    }
}

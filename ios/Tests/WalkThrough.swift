import XCTest

/// Uses the app the way a person would, and keeps a picture of each screen.
/// The pretend screenshot in test-files/parcel.jpg has to be in the simulator's Photos first (see .github/workflows/iphone.yml).
final class WalkThrough: XCTestCase {
    private let app = XCUIApplication()

    override func setUp() { continueAfterFailure = false }

    func testChecksAMessage() {
        app.launch()
        see("Someone’s knocking"); keep("1-start")
        tap("Parcel text")
        see("It’s a wolf in a courier’s cap"); keep("2-wolf")
    }

    func testShowsEveryScreen() {
        app.launch()
        tap("On a call with them now?"); see("You can hang\u{A0}up"); keep("3-call")
        tap("Lock up"); see("Fit eight locks"); tap("Done, fit this lock"); see("1 of 8 locks fitted"); keep("4-locks")
        tap("Practice"); see("Would you open the door"); keep("5-practice")
        tap("Get help"); see("Take a breath"); keep("6-help")
    }

    func testReadsAScreenshot() {
        app.launch()
        tap("Add a photo or QR code")
        let library = app.buttons["Photo Library"]
        XCTAssert(library.waitForExistence(timeout: 10)); library.tap()
        let photo = app.scrollViews.images.matching(NSPredicate(format: "label BEGINSWITH 'Photo' OR label BEGINSWITH 'Screenshot'")).firstMatch
        XCTAssert(photo.waitForExistence(timeout: 20), app.debugDescription); press(photo)
        for name in ["Add", "Done", "Choose"] where app.buttons[name].exists { app.buttons[name].tap(); break }
        see("It’s a wolf in a courier’s cap"); see("The words in your picture"); keep("7-screenshot")
    }

    func testChecksAPhotoFromTheShareMenu() {
        app.launch(); see("Someone’s knocking") // iOS lists the app in the Share menu once it has been opened
        let photos = XCUIApplication(bundleIdentifier: "com.apple.mobileslideshow")
        photos.launch()
        for name in ["Continue", "Not Now", "Don’t Allow"] where photos.buttons[name].waitForExistence(timeout: 3) { photos.buttons[name].tap() }
        let photo = photos.images.matching(NSPredicate(format: "label BEGINSWITH 'Photo' OR label BEGINSWITH 'Screenshot'")).firstMatch
        XCTAssert(photo.waitForExistence(timeout: 30), photos.debugDescription); press(photo)
        let share = photos.buttons["Share"].firstMatch
        XCTAssert(share.waitForExistence(timeout: 10), photos.debugDescription); share.tap()
        let us = photos.cells["Who’s There?"].firstMatch
        if !us.waitForExistence(timeout: 10) { let more = photos.cells["More"].firstMatch; XCTAssert(more.exists, photos.debugDescription); more.tap() }
        XCTAssert(us.waitForExistence(timeout: 10), photos.debugDescription); us.tap()
        see("It’s a wolf in a courier’s cap", in: photos); keep("8-share-menu")
        photos.buttons["Done"].firstMatch.tap()
    }

    func testOpensFromTheIcon() {
        app.launch(); see("Someone’s knocking")
        XCUIDevice.shared.press(.home)
        let home = XCUIApplication(bundleIdentifier: "com.apple.springboard"), icon = home.icons.matching(identifier: "Who’s There?").firstMatch
        if !icon.isHittable { home.swipeLeft() }
        icon.press(forDuration: 1.5)
        let call = home.buttons["I’m on a call now"].firstMatch
        XCTAssert(call.waitForExistence(timeout: 10), home.debugDescription); call.tap()
        see("You can hang\u{A0}up")
    }

    // MARK: Helpers

    private func named(_ words: String, in place: XCUIApplication) -> XCUIElement {
        place.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch
    }

    private func see(_ words: String, in place: XCUIApplication? = nil) {
        let place = place ?? app
        XCTAssert(named(words, in: place).waitForExistence(timeout: 25), "never saw “\(words)”\n\(place.debugDescription)")
    }

    private func tap(_ label: String) {
        let thing = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@ AND elementType IN {%d, %d, %d}", label,
            XCUIElement.ElementType.button.rawValue, XCUIElement.ElementType.link.rawValue, XCUIElement.ElementType.staticText.rawValue)).firstMatch
        XCTAssert(thing.waitForExistence(timeout: 15), "no “\(label)”\n\(app.debugDescription)")
        // like a person: bring it above the bottom bar before tapping it
        for _ in 0..<8 where thing.frame.midY > app.frame.height - 130 && !bar.contains(label) { app.swipeUp(velocity: .slow) }
        thing.tap()
    }

    private let bar = ["Check", "Lock up", "Practice", "Get help"]

    /// Photos draws its grid in a way that isn't "tappable" by name, so tap the spot instead.
    private func press(_ picture: XCUIElement) {
        Thread.sleep(forTimeInterval: 2)
        picture.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
    }

    private func keep(_ name: String) {
        Thread.sleep(forTimeInterval: 1.5) // let the door finish opening
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name; picture.lifetime = .keepAlways; add(picture)
    }
}

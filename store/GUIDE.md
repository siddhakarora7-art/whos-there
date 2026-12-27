# Putting Who’s There? in the stores

The words to paste in are in [listing.json](listing.json). The pictures are in this folder.

## Before you start

- **App ID:** both apps use `io.github.siddhakarora7art.whosthere`. It can’t be changed after the first upload.
- **Your name shows:** a personal Apple account shows your legal name as the seller. Google shows your developer name and a contact email, so pick an email you’re happy to make public.
- **You need to be an adult:** Google asks for 18 or over, and Apple for the age of majority where you live.

## App Store

1. Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/). It’s 99 USD a year. Enrol as an **individual**, so you don’t need a company or a D-U-N-S number.
2. Open `ios/WhosThere.xcodeproj` in Xcode. In **Settings → Accounts**, sign in with that Apple Account.
3. Click **WhosThere** at the top of the file list. Under **Signing & Capabilities**, choose your team for both **WhosThere** and **WhosThereShare**.
4. In [App Store Connect](https://appstoreconnect.apple.com), go to **Apps → + → New App**. Choose iOS and the app ID above, and paste the name from the listing. If the name is taken, try another; the name under the icon can stay the same.
5. In Xcode, set the device to **Any iOS Device**, then choose **Product → Archive → Distribute App → App Store Connect**.
6. Try it on your own phone through TestFlight.
7. Fill in the listing, add the pictures from `iphone`, and answer the questions below. Then choose **Add for Review**.

## Google Play

1. Sign up for the [Play Console](https://play.google.com/console/signup). It’s 25 USD, once. Choose **Yourself**. You’ll need ID and an Android phone to prove you have one.
2. Make your upload key by running `android/set-up-signing.sh` once in Terminal. You choose the password. **Keep a spare copy of the key file and the password.**
3. On GitHub, open **Actions → Android app → Run workflow**. When it finishes, download **android-for-google-play** at the bottom of the run and unzip it.
4. In the Play Console, choose **Create app**, then upload the `.aab` file to **Testing → Closed testing**.
5. A new personal account has to keep [at least 12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465) before Google lets the app go public. Start this first: it takes the longest.
6. Add the pictures from `android`, `google-play-banner.png` and `../icon-512.png`, then apply for production access.

## The questions both stores ask

| Question | Answer |
|---|---|
| Does the app collect data? | No. Nothing is collected or shared. |
| Does it track people? | No. |
| Does it have adverts? | No. |
| Does it need a sign-in to review? | No. |
| Age rating questions | None of the listed content appears. It talks about scams and threats, but shows nothing graphic. |
| Is it a government app, or a news app? | No. |
| Does it offer financial features? | No. |
| Encryption (Apple) | Already answered inside the app: none that needs declaring. |
| Privacy policy | https://siddhakarora7-art.github.io/whos-there/privacy.html |

Read each question before you answer: the stores change them, and the answers are your statement, not the app’s.

## For the next version

Raise `MARKETING_VERSION` in Xcode (**General → Version**) and `versionName` in `android/app/build.gradle.kts`. Xcode also needs a higher **Build** number for every upload. Android’s goes up by itself.

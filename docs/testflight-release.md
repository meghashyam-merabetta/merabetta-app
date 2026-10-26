# TestFlight release from Windows

Run PowerShell commands from `H:\Git\Mera Beta`. Use `npx.cmd` and `npm.cmd`
to avoid PowerShell script execution-policy errors.

## Before building

1. Deploy any related changes from the separate `Api` project to the live API.
   Building the mobile app does not deploy the backend.
2. Run `npm.cmd run typecheck` and test the changed flows locally.
3. Check `eas.json`: production uses `https://api.merabetta.com`, remote build
   numbers with automatic increments, and App Store Connect app ID `6826781825`.
   Local `.env` is ignored by Git and is not a substitute for cloud build configuration.

## Build and upload

```powershell
Set-Location 'H:\Git\Mera Beta'
npx.cmd eas-cli@latest whoami
```

If not signed in, run `npx.cmd eas-cli@latest login` with the Expo account that
has access to `kalpesh1006s-team/merabeta`.

```powershell
npx.cmd eas-cli@latest build --platform ios --profile production --auto-submit
```

Reuse the existing Apple signing credentials and App Store Connect API key.
Follow the build and submission links printed by EAS. A successful build alone
does not mean Apple has received it; check submission completion too.

If the build succeeds but submission fails, submit that exact build again:

```powershell
npx.cmd eas-cli@latest submit --platform ios --profile production --id BUILD_ID
```

Replace `BUILD_ID` with the successful build's ID. Do not start another build
just to retry submission.

## Enable testers

1. Open https://appstoreconnect.apple.com/apps/6826781825/testflight/ios
2. Wait for Apple processing and resolve any displayed compliance questions.
3. Add the new build to the intended internal or external testing group.
4. For external testers, fill in What to Test and submit for Beta App Review if
   requested. Enable automatic tester notifications if desired.
5. After the build is available to the group, testers open TestFlight on their
   iPhones and tap Update or Install.

Suggested What to Test:

> Please test lab listing parameter counts, the parameters popup, included test
> names, email sign-in, and navigation on different iPhone screen sizes. Report
> errors with screenshots and your iPhone model. Only confirm orders or payments
> if you intend to place a real order.

Review credentials belong in Apple's private Sign-In Information, not What to Test.
Uploading to TestFlight does not publish the app on the public App Store.

Reference: https://docs.expo.dev/build/automate-submissions/

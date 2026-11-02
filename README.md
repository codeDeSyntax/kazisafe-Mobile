# KaziSafe artisan safety

Android-focused safety app for artisans visiting clients, built with Expo SDK 58 and Expo Router. The existing card layouts and navigation use the supplied teal, purple and rose light/dark palettes. Manrope is bundled locally in five weights for headings, buttons, forms and body text; it requires no runtime Google Fonts request.

## Run

Use Node 22.12+ and pnpm 10. In this directory:

```sh
pnpm install --frozen-lockfile
# Copy .env.example to .env to customize endpoints if needed.
pnpm start
```

In development (`pnpm start`), requests automatically route to local endpoints (`http://10.0.2.2:4000/api` on Android emulators, `http://localhost:4000/api` on iOS simulators and web; set `EXPO_PUBLIC_DEV_API_URL` to a LAN address for physical devices). In production builds (`expo export`), requests automatically route to the hosted backend (`https://kazisafeapi.onrender.com/api` or configured `EXPO_PUBLIC_PROD_API_URL`). Restart Metro after changing public environment values.

The Android package is com.kazisafe.safety and the callback scheme is kazisafe. Background GPS and remote push require an Android development or release build with the configured native plugins. Expo Go and a successful JS export do not verify those device capabilities.

## Connected workflows

- Register/sign in, rotate sessions, edit a persistent artisan profile and sign out.
- Google sign-in through Neon Auth's hosted browser flow. Configure NEON_AUTH_BASE_URL on the backend; no Google client secret or separate native Google SDK belongs in this app.
- Plan, start, cancel and complete work visits with client, destination, appointment, return time, selected contacts and check-in interval.
- Invite trusted contacts using a secret code. Recipients sign in, open Safety circle, accept and independently consent to alerts/location. Adding a phone number alone does not authorize a recipient.
- Explicitly enable GPS on an active visit. Show the latest authorized sample's age and accuracy; ending/cancelling a visit or signing out stops collection. Background permission denial falls back to foreground tracking with a status message.
- Record SOS with server identity/time/latest available location, retry with the same idempotency key after a timeout, and show pending/provider-accepted/acknowledged/failed status.
- Confirm safety; the backend worker creates missed-check-in/late-return alerts even when the app is closed.
- Enable this device's safety notifications from Profile; tapping a notification opens Safety circle. Recipients can acknowledge an alert there.

The explicit local preview remains separate: drafts are memory-only, no account is created, GPS is disabled and SOS reports not-sent. Signed-in records come from the backend; network failures are shown rather than treated as successful saves. The provider refreshes on foreground entry and every 15 seconds.

Remote push requires EAS project configuration, Android FCM credentials, notification permission, a registered recipient device, an enabled backend gateway and a running worker. Until configured, the app clearly reports disabled push; recipients can still inspect authorized alerts in Safety circle. No SMS or emergency-service dispatch is implemented.

### Android push setup

Push delivery uses Expo Push Service. Create or link the EAS project, then expose
its project ID while Expo evaluates the app configuration:

```sh
pnpm eas:init
pnpm eas:project-id
# Copy .env.example to .env and set EXPO_PUBLIC_EAS_PROJECT_ID.
pnpm build:android:development
```

Install the resulting development build on a physical Android device, sign in,
then open **Profile > Enable safety notifications on this device**. The device
token is registered with the backend. Expo Go is not a substitute for a
development build when testing push delivery.

## Google through Neon

See the [backend setup](../concompBackend/README.md#neon-google-sign-in). Existing password accounts must sign in first and explicitly link Google from Profile; email equality alone never merges accounts. New Google users can complete their phone/trade in Profile.

Native tokens use KaziSafe-specific SecureStore keys. Web tokens stay in memory. Location is available only to accepted contacts with both owner permission and recipient consent, while selected for an active visit.

## Checks

```sh
pnpm typecheck
pnpm lint
pnpm test:auth
pnpm test:safety
pnpm exec expo export --platform android --output-dir dist-android
pnpm exec expo export --platform web --output-dir dist-web
```

The backend's pnpm audit:requirements also executes the actual mobile API/session/parser code against disposable PostgreSQL. See the [audit](../docs/backend-requirements-audit.md) and [navigation](../docs/navigation.md). Real-device background behavior, GPS error, notification latency and participant usability require the evaluation described there.

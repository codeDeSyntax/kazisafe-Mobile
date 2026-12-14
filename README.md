# Concomp — Artisan Safety Mobile Client

The **Concomp Mobile Client** is an Android/iOS mobile application built with **React Native** and **Expo (SDK 58)**. It serves as the artisan's personal safety companion during client visits, offering visit registration, automated check-in timers, an interactive Material 3 time selector, live GPS tracking, and a one-tap emergency SOS beacon.

---

## 1. Mobile Client Architecture

The mobile application is designed as a layered, modular client architecture:

```mermaid
flowchart TD
    subgraph UI_Layer["1. Presentation & Navigation Layer (Expo Router)"]
        Tabs["(safety) Floating Pill Tabs\nHome · Visits · Contacts · Profile"]
        Modals["Stack Screens & Modals\nNew Visit · Active Visit [id] · SOS · Add Contact"]
    end

    subgraph Components_Layer["2. UI Component & Design System Layer"]
        Widgets["Material 3 Clock Dial & Calendar Picker\n(SleekTimeSelector)"]
        Primitives["Shared UI Elements\nButton · Field · Card · Heading · Feedback"]
        Theme["Theme Engine & Tokens\nPalettes (Light / Dark) · Spacing · Typography"]
    end

    subgraph State_Layer["3. Reactive State & Provider Layer (Context API)"]
        AuthProvider["AuthProvider\n(User identity, sign-in status, token lifecycle)"]
        SafetyProvider["SafetyProvider\n(Active visit countdown, poll loop, check-in state)"]
        ThemeTheme["AppearanceProvider\n(Light, dark, or system preference)"]
    end

    subgraph Domain_Layer["4. Feature & Domain Logic Layer"]
        AuthDomain["Auth Feature\n(register, login, session rotation)"]
        SafetyDomain["Safety Domain Logic\n(startVisit, checkIn, completeVisit, isOverdue)"]
    end

    subgraph Hardware_Layer["5. Device Hardware & Native Subsystem"]
        GPS["Location Engine (expo-location)\nForeground & Background GPS capture"]
        Keychain["Encrypted Storage (expo-secure-store)\nHardware-backed token keychain"]
        Push["Notifications (expo-notifications)\nDevice push token registration"]
    end

    subgraph Network_Layer["6. Network Adaptation Layer"]
        Env["Adaptive Config (env.ts)\nAndroid 10.0.2.2 · Metro IP · Cloud HTTPS"]
        Http["HTTP Client (http.ts)\nFetch interceptors, timeout, error mapping"]
    end

    UI_Layer --> Components_Layer
    Components_Layer --> State_Layer
    State_Layer --> Domain_Layer
    Domain_Layer --> Hardware_Layer
    Domain_Layer --> Network_Layer
```

---

## 2. Directory & File Structure (With Inline Explanations)

Below is the complete file organization of the mobile application with **inline explanations** detailing what each folder and its files collectively do:

```
Concomp/
│
├── assets/                          # Static Visual & Branding Assets
│   Collectively provides icons, fonts, and graphics bundled directly into the app binary.
│   ├── brand/                       # High-resolution logos and emblem artwork.
│   ├── expo.icon/                   # Platform-adaptive app icons for Android (round/square) and iOS.
│   └── images/                      # Tab bar icon graphics, empty state images, and placeholders.
│
├── src/                             # Main TypeScript Source Code
│   │
│   ├── app/                         # Expo Router File-Based Routing System
│   │   Collectively maps file paths directly to screens, navigation stacks, and modal transitions.
│   │   ├── _layout.tsx              # Root Layout: Mounts global state providers (Theme, Auth, Safety) and stack navigation.
│   │   ├── index.tsx                # Gateway Route: Checks auth state; redirects active artisans to Home and guests to Sign-In.
│   │   ├── sign-in.tsx              # Route /sign-in: Login screen supporting email or phone identification.
│   │   ├── register.tsx             # Route /register: Registration screen with trade selection, phone validation, and password rules.
│   │   ├── sos.tsx                  # Route /sos: One-tap emergency broadcast modal with live GPS coordinates.
│   │   ├── new-visit.tsx            # Route /new-visit: Visit planning screen with client details and time selector.
│   │   ├── circle.tsx               # Route /circle: Safety circle hub displaying active contacts and pending invites.
│   │   ├── add-contact.tsx          # Route /add-contact: Form to invite a trusted contact with customizable alert/location permissions.
│   │   ├── +not-found.tsx           # Route fallback: Friendly 404 recovery screen for broken links.
│   │   │
│   │   ├── (safety)/                # Main Authenticated Bottom Tab Bar Group
│   │   │   ├── _layout.tsx          # Custom floating pill tab bar with soft active indicator chips and centered geometry.
│   │   │   ├── home.tsx             # Tab 1 (Home): Safety Dashboard with active visit status, check-in button, and SOS trigger.
│   │   │   ├── visits.tsx           # Tab 2 (Visits): Historical and planned work visits list with status filtering.
│   │   │   ├── contacts.tsx         # Tab 3 (Contacts): Trusted contacts management and emergency circle members list.
│   │   │   └── profile.tsx          # Tab 4 (Profile): Artisan profile settings, trade title, and light/dark theme switcher.
│   │   │
│   │   └── visit/
│   │       └── [id].tsx             # Dynamic Route /visit/:id: Detailed view of an active visit with countdown timer and check-in confirmation.
│   │
│   ├── features/                    # Domain-Driven Feature Modules
│   │   │
│   │   ├── auth/                    # Authentication & Identity Subsystem
│   │   │   Collectively manages user credentials, secure storage, and session tokens.
│   │   │   ├── api/
│   │   │   │   ├── auth-api.ts      # HTTP calls to backend /v1/auth/login, /register, /refresh, /logout.
│   │   │   │   └── session.ts       # SecureStore token storage, in-memory generation tracking, and automatic token rotation.
│   │   │   └── screens/
│   │   │       ├── sign-in-screen.tsx # Sign-in user interface with feedback alerts.
│   │   │       └── register-screen.tsx# Registration interface with flexible phone formatting and instant validation.
│   │   │
│   │   └── safety/                  # Core Artisan Guardian & Field Tracking Subsystem
│   │       Collectively manages work visits, check-in countdowns, GPS tracking, and SOS alerts.
│   │       ├── api/
│   │       │   └── safety-api.ts    # REST client for visits, check-in confirmation, GPS location streaming, and SOS dispatch.
│   │       ├── components/
│   │       │   ├── safety-ui.tsx    # SafetyScreen, Card, Note, Section wrappers and error message formatters.
│   │       │   └── time-selector.tsx# Official library-grade Material 3 Clock Dial & Calendar Dialog for visit time setting.
│   │       ├── model/
│   │       │   └── safety.ts        # Pure business logic and state transitions: startVisit, checkIn, completeVisit, isOverdue.
│   │       ├── screens/
│   │       │   ├── dashboard-screen.tsx # High-level safety overview and quick action center.
│   │       │   ├── visit-screen.tsx     # Visit planning form and active tracking views.
│   │       │   ├── contacts-screen.tsx  # Contact invitations and permission controls.
│   │       │   ├── circle-screen.tsx    # Safety circle acceptance and status display.
│   │       │   ├── profile-screen.tsx   # Artisan personal details and device registration.
│   │       │   └── sos-screen.tsx       # High-priority distress dispatch screen.
│   │       └── services/
│   │           ├── location.ts          # Integrates with expo-location for foreground & background GPS tracking.
│   │           ├── notifications.ts     # Registers device push tokens with the backend notification gateway.
│   │           └── tracking-storage.ts  # Local offline coordinate buffering when mobile data drops.
│   │
│   ├── providers/                   # Reactive State Management (React Context API)
│   │   Collectively coordinates real-time state and synchronization across all screens.
│   │   ├── auth-provider.tsx        # Manages user session status, authenticated profile, and preview mode.
│   │   ├── safety-provider.tsx      # Maintains live countdown timers, visit state synchronization, and 15s auto-polling loop.
│   │   ├── appearance-provider.tsx  # Persists user theme preference (Light, Dark, System) and provides color tokens.
│   │   ├── query-provider.tsx       # Asynchronous data caching and request deduplication.
│   │   └── notification-observer.tsx# Listens for foreground push notifications and routes the user to relevant alerts.
│   │
│   ├── shared/                      # Reusable Cross-Cutting Foundation
│   │   Collectively provides primitive UI components, theme styling, and network utilities.
│   │   ├── api/
│   │   │   ├── http.ts              # Fetch client wrapper with 15s timeout, bearer authorization, and structured error mapping.
│   │   │   └── contracts.ts         # Shared TypeScript schemas and response envelopes.
│   │   ├── storage/
│   │   │   ├── token-storage.ts     # Hardware-backed encrypted storage using Expo SecureStore.
│   │   │   └── appearance-storage.ts# Local persistent storage for theme selection.
│   │   ├── theme/
│   │   │   ├── tokens.ts            # Design tokens: Teal (#3dcbc0), Purple (#dd93e2), Rose (#d86c99), spacing, and radiuses.
│   │   │   └── use-app-theme.ts     # Custom hook providing typed access to theme colors and active color scheme.
│   │   └── ui/
│   │       ├── index.tsx            # Atomic UI components: Button, Field, Heading, Feedback, Brand, Row.
│   │       └── typography.tsx       # Accessible typography wrappers with custom bundled Manrope font weights.
│   │
│   ├── config/
│   │   └── env.ts                   # Adaptive endpoint resolver: automatically selects Android 10.0.2.2, Metro IP, or cloud HTTPS.
│   └── navigation/
│       └── root-navigator.tsx       # Route protection guards directing unauthenticated users to auth screens.
│
├── tests/                           # Automated Test Suite
│   ├── env.test.mjs                 # Verifies URL resolution across environments.
│   └── safety.test.mjs              # Tests visit check-in timers, overdue transitions, and validation rules.
│
├── app.json                         # Expo application manifest, native permissions (GPS, Background Location, Push).
└── package.json                     # Mobile dependencies and build scripts.
```

---

## 3. What Each Folder & Its Files Collectively Do

### `src/app/` — File-Based Routing (Expo Router)
* **What it does collectively:** Handles navigation using Expo Router's file-based system (similar to Next.js). Every file or folder corresponds directly to a route on the screen.
* **Key files:**
  * `_layout.tsx`: The master entry point wrapping the whole app with providers (Theme, Auth, Safety) and stack navigation.
  * `(safety)/_layout.tsx`: A custom floating pill bottom tab bar with centered geometry and soft active chips that hosts the 4 primary tabs: **Home**, **Visits**, **Contacts**, and **Profile**.
  * `visit/[id].tsx`: Dynamic screen to view an active visit, track time remaining, and confirm check-ins.
  * `sos.tsx`: Immediate emergency trigger screen that gathers current GPS data and broadcasts a distress signal.

### `src/features/auth/` — Artisan Authentication
* **What it does collectively:** Manages registering new artisans, logging in with email or phone, securely storing encrypted tokens, and managing automatic session refresh.
* **Key files:**
  * `api/session.ts`: Stores JWT tokens in `Expo SecureStore` (an encrypted hardware keychain) and rotates expired tokens.
  * `screens/register-screen.tsx`: Registration screen collecting name, trade, email, phone, and 12+ character password.
  * `screens/sign-in-screen.tsx`: Login screen supporting either email or phone identification.

### `src/features/safety/` — Core Artisan Guardian System
* **What it does collectively:** Contains all logic and UI for the app's primary purpose: keeping the artisan safe in the field.
* **Key components & screens:**
  * `components/time-selector.tsx`: An official library-style **Material 3 Clock Dial & Calendar Picker** dialog that allows interactive 12-hour/24-hour time tuning and quick duration chips (`+1h`, `+2h`, etc.).
  * `services/location.ts`: Uses `expo-location` and background tasks to capture location samples during active visits.
  * `services/notifications.ts`: Registers device push tokens with the server for safety notifications.
  * `model/safety.ts`: Pure business logic functions (`startVisit`, `checkIn`, `completeVisit`, `isOverdue`) ensuring validation rules are consistent before network calls.

### `src/providers/` — Global State Providers
* **What it does collectively:** Wraps the app in React Contexts to provide seamless access to authentication, safety timers, and user interface preferences across all screens.
* **Key files:**
  * `auth-provider.tsx`: Keeps track of whether the user is currently signed in, authenticating, or in local preview mode.
  * `safety-provider.tsx`: Coordinates visits, polling the server every 15 seconds, and calculating countdown deadlines.
  * `appearance-provider.tsx`: Persists user preference for Light, Dark, or System theme.

### `src/shared/` — Reusable Utilities & UI Kit
* **What it does collectively:** Houses shared primitives used throughout the entire app without coupling to a specific feature.
* **Key files:**
  * `api/http.ts`: Centralized HTTP fetch client configured with timeout handling, bearer token injection, and structured error extraction.
  * `theme/tokens.ts`: The official color palette (Teal `#3dcbc0`, Purple `#dd93e2`, Rose `#d86c99`) in light and dark variants.
  * `ui/index.tsx`: Reusable atomic UI components: `Button`, `Field`, `Heading`, `Feedback`, and `Brand`.

### `src/config/` — Adaptive Network Configuration
* **What it does collectively:** Solves mobile networking challenges by automatically resolving backend URLs.
* **Key file:**
  * `env.ts`: In development, intelligently routes to `10.0.2.2:4000` (Android emulator loopback) or the host machine's LAN IP when tested on a physical phone via Metro. In production, securely points to the hosted cloud backend over HTTPS.

---

## 4. How to Run the Mobile Client

1. **Install dependencies:**
   ```sh
   pnpm install --frozen-lockfile
   ```
2. **Start the development server:**
   ```sh
   pnpm start
   ```
3. **Run on specific platforms:**
   * Press `a` in the terminal to launch on an **Android Emulator**.
   * Press `w` to open in a **Web Browser**.
   * Scan the QR code with **Expo Go** on a physical phone on the same Wi-Fi.
4. **Run automated tests & type checks:**
   ```sh
   pnpm typecheck   # Validates TypeScript types (0 errors)
   pnpm test        # Runs all 31 unit & environment tests
   ```

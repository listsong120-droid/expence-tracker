# Spendly — Your money. Your control.

A premium, offline-first personal finance app built with **Expo SDK 58**, **React Native**, **TypeScript** and **Expo Router**. Every balance, budget and insight in Spendly is calculated from the local SQLite ledger — there are no mock totals, no network calls and no fabricated exchange rates.

---

## Features

- **Home dashboard** — total balance (hideable), monthly income / expenses / savings, a hand-built interactive spending chart (7D / 30D / 6M / 1Y) with previous-period comparison, budget overview, interactive category donut, five most recent transactions and a savings-goal preview.
- **Transactions** — add, edit, delete (with undo), transfer between accounts, category / account / date-type filters, sorting, grouping by day with monthly totals, search and full detail screens.
- **Smart search** — deterministic local intent parsing: *"How much did I spend this month?"*, *"Show my food expenses"*, *"Find my biggest transaction"*, *"How much did I save last month?"*, *"transactions from yesterday"*.
- **Statistics** — expense analytics, income sources, cash-flow chart, category breakdown and deterministic written insights derived only from stored transactions.
- **Budgets** — weekly or monthly, overall or per category, with 0–69 / 70–89 / 90–99 / 100%+ warning levels and an optional local notification when a threshold is crossed.
- **Accounts** — cash, bank, savings, credit card or custom; opening + current balance, per-account currency, colour, archive, and transfers that never count as income or expense.
- **Savings goals** — target amount, deadline, add or withdraw contributions, animated progress.
- **Recurring transactions** — daily, weekly, monthly or yearly, with start/end dates, duplicate-safe materialisation on launch and scheduled local reminders.
- **Categories** — 19 seeded defaults plus create / edit / delete for custom categories, with reassignment required before a category with transactions can be deleted.
- **Profile & settings** — appearance (dark / light / system), display currency, language preference, notification toggles, biometric app lock, CSV export, CSV import with column mapping and duplicate detection, about and a full data reset.
- **Design system** — Inter typeface, tabular numerals, dark-first palette with a light theme, 20–28 px cards, Reanimated micro-interactions, haptics and reduced-motion support.

## Tech stack

Expo SDK 58 · Expo Router · React Native 0.83 · TypeScript (strict) · Expo SQLite · Reanimated 4 · Gesture Handler · react-native-svg · Zustand · React Hook Form + Zod · Expo Haptics / Notifications / SecureStore / LocalAuthentication / LinearGradient / DocumentPicker / FileSystem / Sharing · lucide-react-native.

## Requirements

- Node.js 20+ and npm
- An Android device or emulator with **Expo Go** (SDK 58), or a development build
- Optional: an Expo account for EAS builds

## Install and run

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `a` for an Android emulator. If the machine cannot reach the phone, start the tunnel: `npx expo start --tunnel`.

> If npm reports a peer-dependency conflict (`react-dom` / `react`), the pinned `react-dom` version in `package.json` is what the SDK expects — reinstall with `npm install --legacy-peer-deps`.

For a native development build instead of Expo Go:

```bash
npx expo run:android          # local, needs Android Studio + SDK
npx eas-cli@latest build -p android --profile development
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` / `npx expo start` | Start the Metro dev server |
| `npm run typecheck` | `tsc --noEmit` over the whole app |
| `npm test` | Compile the pure-logic test project and run `node --test` |
| `npm run lint` | `npx expo lint` |
| `npx expo-doctor` | Dependency and configuration checks |

## Project structure

```
src/
  app/                 Expo Router routes (screens only)
    _layout.tsx        Fonts, providers, database bootstrap, lock gate
    index.tsx          Onboarding / tabs gate
    onboarding/        Four-step welcome flow
    (tabs)/            Home, Transactions, Statistics, Budgets, Profile
    transaction/       add, edit/[id], details/[id]
    accounts/          index, add
    categories/        index (create / edit / delete)
    goals/             index, add
    settings/          index, appearance, currency, notifications,
                       security, data, about, recurring, budget-form
    search.tsx         Smart search
  components/          ui, cards, charts, dashboard, transactions,
                       forms, navigation (custom tab bar + FAB)
  constants/           colours, theme tokens, seeded categories
  database/            connection, schema, migrations, repositories/*
  features/            analytics insights, recurring schedule,
                       transaction validation, search parser
  hooks/               theme, motion, data loaders
  services/            haptics, notifications, security, CSV backup
  store/               Zustand app store
  types/  utils/       shared types, money/date/period/CSV helpers
tests/                 Pure-logic tests (node:test)
```

## Data model

The SQLite file is created on first launch and migrated with `PRAGMA user_version`:

| Table | Purpose |
| --- | --- |
| `users` | Local profile (name, avatar initials, email) |
| `preferences` | Onboarding flag, theme, currency, notifications, biometric lock, balance visibility |
| `accounts` | Name, type, opening balance, colour, currency, archived flag |
| `categories` | Name, icon, colour, income/expense type, default flag |
| `transactions` | Type (`expense` / `income` / `transfer`), amount, currency, account, `to_account_id`, category, merchant, description, notes, date, recurring link |
| `budgets` | Overall or category budget, weekly/monthly period, limit, currency |
| `savings_goals` | Target amount, target date, currency, notes |
| `goal_contributions` | Add / withdraw entries per goal |
| `recurring_transactions` | Frequency, start/end date, next occurrence, last processed date |

Money is stored as `REAL` in the transaction's own currency. A partial unique index on `(recurring_id, date)` plus `INSERT OR IGNORE` guarantees a recurring entry is never duplicated, even if the app is reopened repeatedly.

## How the money maths works

- Aggregates (income, expenses, savings, budgets, category breakdown, charts) are computed in SQL inside the repositories and filtered by the **display currency**, so only accounts in that currency contribute.
- Account balances are computed per account from its opening balance plus its own ledger entries, and grouped **per currency**. Changing the display currency never rewrites or converts stored balances.
- `transfer` rows move money between two accounts and are excluded from income, expense, budget usage and savings totals.
- Indian formatting (`₹1,25,000`) comes from `Intl.NumberFormat('en-IN')`; other currencies use their own locale.
- Statistics and insights are deterministic functions of stored rows — no fabricated numbers, no estimated FX rates.

## Testing

```bash
npm run typecheck   # strict TypeScript across every screen
npm test            # 44 pure-logic tests
```

The test suite compiles the dependency-free logic with `tsconfig.test.json` and runs it on Node's built-in test runner. It covers:

- currency formatting (INR grouping, JPY decimals, signs, masking) and amount parsing
- CSV escaping, export/import round trips, BOM handling
- date maths, week/month boundaries, relative labels
- transaction validation, account balance maths, transfer exclusion
- budget period bounds and 70 / 90 / 100% warning levels
- recurring schedules incl. 31st-of-month and 29 February anchors, duplicate-free due dates
- smart-search intent parsing for every documented query
- insight generation, budget warnings and the empty-month case

SQLite persistence, navigation, gestures, notifications and biometrics require a device or emulator and are verified through the app itself; they are not covered by the Node tests.

## Build an Android APK with EAS

1. Install and sign in (once):

   ```bash
   npm install -g eas-cli
   eas login
   ```

2. Link the project (creates/updates the EAS project id):

   ```bash
   eas init
   ```

3. Build an installable APK using the `preview` profile in `eas.json`:

   ```bash
   eas build -p android --profile preview
   ```

4. When the build finishes, EAS prints a download link. Open it on the phone (or `adb install spendly.apk`) to install. The APK is signed with a build keystore generated by EAS.

For the Play Store use the production profile, which produces an `.aab`:

```bash
   eas build -p android --profile production
   eas submit -p android --profile production
   ```

Local native builds (`npx expo run:android`) need Android Studio, JDK 17+ and `ANDROID_HOME`; they are optional.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Metro serves stale code or a red screen about modules | `npx expo start -c` to clear the cache |
| `EINVAL: invalid argument, readlink … local-maven-repo` (Windows/OneDrive) | Handled by the `blockList` rule in `metro.config.js`; reinstall dependencies if the path changes, and keep that file |
| `ERESOLVE could not resolve` while installing | `npm install --legacy-peer-deps` |
| App opens with old data after testing | Profile → Data → *Reset application data* (drops and re-seeds the database) |
| Notifications never appear | Allow notifications when asked, and check Android settings → Apps → Spendly → Notifications; the `spendly-alerts` channel must exist. Android 13+ needs the runtime permission, and exact alarms are best-effort unless the user grants them. |
| Biometric toggle refuses to enable | The device must have an enrolled fingerprint/face and a screen lock |
| Date field does nothing on Android | The native date dialog opens over the sheet; close the keyboard first |
| Keyboard covers the amount field | The transaction form is a scrolling screen — scroll up, or dismiss with the keyboard's done key |
| CSV import shows “0 rows” | Check the header row contains at least a date and an amount column, then map them in the preview step |
| Imported rows are skipped | Duplicate detection matches date + amount + merchant + account; identical rows are reported as duplicates |
| `expo-doctor` mentions a version mismatch | `npx expo install --fix` |

## Privacy

All financial data stays in the device's SQLite file. Optional biometric unlocking uses `expo-local-authentication` plus a SecureStore flag; no password is stored. CSV files are written to the app cache and shared only when the user chooses a destination. Spendly has no accounts, no analytics and no network requests — and therefore no cloud sync or cross-device backup: export a CSV if you want a copy.

## Known limitations

- Single user, one device, fully offline by design.
- Transfers require both accounts to use the same currency.
- Only the six supported currencies (INR, USD, EUR, GBP, AED, JPY) are available, with no conversion between them.
- Recurring reminders depend on the operating system's notification scheduling; background delivery is not guaranteed on heavily restricted Android builds.
#   e x p e n c e - t r a c k e r  
 #   e x p e n c e - t r a c k e r  
 #   e x p e n c e - t r a c k e r  
 
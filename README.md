# Keel dashboard and cashier login

## Test cases

See [LOGIN-TEST-CASES.md](LOGIN-TEST-CASES.md) for dashboard and cashier cases, execution status, and automated coverage. Run `npm.cmd run test:validation` for 14 isolated MFA and configuration checks without contacting Keel.

## Cashier web gate

`tests/cashier-login.spec.ts` signs into the dashboard with the existing MFA helper, checks the selected device's branch, retrieves its activation code, and activates `/cashier` in a second tab. It then checks that the selected user has the cashier role and access to that branch before entering the existing user PIN.

Add the `KEEL_CASHIER_*` settings from `.env.example` to your private `.env.local`. Use exact device, user, and branch names. `KEEL_CASHIER_PIN` is the existing five-digit user code. `KEEL_CASHIER_READY_TEXT` is exact visible text on the signed-in cashier screen; its default is `الطلبات`. Change it if your UI uses a different label.

```powershell
npm.cmd run cashier
```

If a new user PIN is needed:

```powershell
npm.cmd run cashier:manual
```

This pauses at **تعديل المستخدم → رمز تسجيل الدخول**. Click **إنشاء** yourself, complete any confirmation, leave the generated PIN field visible, and press Resume in Playwright Inspector. The script reads the resulting code and signs in. It does not automatically create or change user credentials. Creating a new PIN ends that user's existing sessions.

Set `KEEL_CASHIER_KEEP_OPEN=1` to keep the successful cashier screen open until you resume Inspector. Otherwise the browser closes when the test finishes. A fresh browser is used on every run, so each run retrieves a fresh activation code; new activation codes invalidate earlier unused codes. No PINs or browser authentication state are saved by the script.

Validation performed: TypeScript checking and Playwright test discovery. The cashier flow has not been executed end to end; branch-option semantics and the final screen label must be checked against the live UI on the first run.

## Original dashboard login

Start with **tests/login.spec.ts**. It calls **support/dashboard-login.ts**, the same helper used by the cashier flow:

1. Read credentials from .env.local.
2. Open Keel.
3. Fill the account, email and password.
4. Click login.
5. Enter the six-digit MFA code.
6. Check that the dashboard greeting appears.

## 1. Install once

Install Node.js 22 or newer, then open PowerShell in this project folder:

```powershell
npm.cmd ci
npx.cmd playwright install chromium
```

## 2. Configure your login

Create the private settings file only if it does not already exist:

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
notepad .env.local
```

Fill in `KEEL_ACCOUNT`, `KEEL_EMAIL`, `KEEL_PASSWORD`, and `KEEL_TOTP_SECRET`, then save. The last value is the authenticator setup secret, not a six-digit code. This file is excluded from Git.

## 3. Run step by step

```powershell
npm.cmd run login:step
```

The browser and Playwright Inspector open. Use **Step over** to execute the next action and **Resume** to continue automatically. Authentication steps are in the shared helper. Once the MFA fields appear, use **Resume** so the generated code does not expire while you pause between digits.

Inspector can display entered credentials; keep its window private. Debug mode waits for your input without the usual test timeout.

## 4. Run the whole login

Open PowerShell in this project folder:

```powershell
npm.cmd run login
```

This runs automatically with a visible browser. A passing test means the dashboard greeting appeared; the browser closes when the test finishes. Use `npm.cmd test` to run without showing it, or `npm.cmd run typecheck` to check TypeScript without logging in.

## Files

- **tests/login.spec.ts**: original dashboard login test.
- **tests/cashier-login.spec.ts**: cashier activation and login flow.
- **support/dashboard-login.ts**: shared dashboard authentication helper for both login flows.
- **playwright.config.ts**: website URL, browser and timeouts.
- **.env.local**: private credentials; excluded from Git.
- **support/totp.ts**: generates the authenticator code. You can treat it as a helper while learning login.
- **support/safe-reporter.ts**: prints results without recording password-entry steps.
- **tsconfig.json** and **package.json**: TypeScript settings and run commands.
- **package-lock.json**: reproducible dependency versions.
- **node_modules/**: installed dependencies; recreated by `npm.cmd ci`.

The test starts with a fresh browser session each time. It does not save authentication state or create business records. Runs recreate `reports/test-summary.json` and Playwright's `test-results/` output. These are generated files, not extra tests. Keep local test-results private.

The default `test` and `login` commands run only the original dashboard test; cashier activation must be requested through a cashier command.

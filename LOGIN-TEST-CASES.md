# Dashboard and cashier login test cases

Use a dedicated test account for rejection and session-invalidation cases. Expected results below are acceptance criteria, not claims that those cases have passed.

| ID | Scenario and steps | Expected result | Coverage |
| --- | --- | --- | --- |
| D01 | Enter valid account, email, password and current MFA code. | Dashboard greeting appears. | Existing live test: `login.spec.ts`; previously passed |
| D02 | Omit each required dashboard environment variable. | Clear configuration error before navigation. | Automated: 4 validation cases |
| D03 | Submit the login form with required fields empty. | Login remains blocked with validation feedback. | Manual; not run |
| D04 | Use a wrong password with a dedicated test account. | Login rejected; protected dashboard unavailable. | Manual; not run |
| D05 | Submit an invalid MFA code after valid credentials. | MFA rejected; dashboard unavailable. | Manual; not run |
| D06 | Submit a previously expired MFA code. | Expired code rejected. | Manual; not run |
| D07 | Open `/manage/devices` without authentication. | Login gate appears; device data is unavailable. | Manual; not run |
| D08 | Generate MFA against six public RFC SHA-1 vectors, including leading zeros. | Exactly the expected six digits. | Automated: 6 validation cases |
| D09 | Use lowercase and whitespace in the setup secret. | Same correct MFA code. | Automated: 1 validation case |
| D10 | Use empty or malformed MFA setup secrets. | Clear error without generating a code. | Automated: 3 validation cases |
| C01 | Retrieve the selected device code, activate the cashier and enter an existing user PIN. | Cashier workspace appears. | `cashier-login.spec.ts`; live run pending |
| C02 | Configure a branch different from the selected device's branch. | Automation stops before generating an activation code. | Manual; not run |
| C03 | Select a cashier user without access to the device branch. | Automation stops before entering the user PIN. | Manual; not run |
| C04 | Enter an invalid, expired or already used activation code. | Device stays at activation gate with an error. | Manual; not run |
| C05 | Enter fewer than five user PIN digits. | No successful login. | Manual; not run |
| C06 | Submit an incorrect five-digit PIN. | Login rejected; cashier workspace inaccessible. | Manual; not run |
| C07 | User manually creates and confirms a new PIN, then resumes Inspector. | Generated PIN is read and used for login; previous sessions end as documented by the UI. | Manual mode supported; not run |
| C08 | Return to the same activated browser session. | Device activation is retained as intended; user authentication is still enforced. | Manual; not run |

Run the isolated checks without opening a browser or making requests to Keel:

```powershell
npm.cmd run test:validation
```

Run the live dashboard check with configured private credentials:

```powershell
npm.cmd test
```

Run cashier activation explicitly using `npm.cmd run cashier`. Keep credentials in the ignored `.env.local` file. Do not record PINs, activation codes, or MFA secrets in test case results.

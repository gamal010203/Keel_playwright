import { test, expect } from '@playwright/test';
import { generateTotp } from '../support/totp.js';
import { loginDashboard } from '../support/dashboard-login.js';

// Public RFC 6238 SHA-1 test secret (not an account credential).
const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
for (const [seconds, expected] of [
  [59, '287082'], [1111111109, '081804'], [1111111111, '050471'],
  [1234567890, '005924'], [2000000000, '279037'], [20000000000, '353130'],
] as const) {
  test(`MFA matches the six-digit RFC vector at ${seconds}`, () => {
    expect(generateTotp(secret, seconds * 1000)).toBe(expected);
  });
}

test('MFA accepts a lowercase, spaced setup secret', () => {
  expect(generateTotp('gezd gnbv gy3t qojq gezd gnbv gy3t qojq', 59000)).toBe('287082');
});

for (const invalid of ['', '!!!', 'ABC0189']) {
  test(`MFA rejects malformed secret ${JSON.stringify(invalid)}`, () => {
    expect(() => generateTotp(invalid, 59000)).toThrow('Invalid Base32 TOTP secret.');
  });
}

for (const key of ['KEEL_ACCOUNT', 'KEEL_EMAIL', 'KEEL_PASSWORD', 'KEEL_TOTP_SECRET']) {
  test(`dashboard rejects missing ${key} before browser navigation`, async () => {
    const keys = ['KEEL_ACCOUNT', 'KEEL_EMAIL', 'KEEL_PASSWORD', 'KEEL_TOTP_SECRET'];
    const saved = keys.map(name => [name, process.env[name]] as const);
    try {
      for (const name of keys) process.env[name] = 'test-only';
      delete process.env[key];
      // A missing page also makes any accidental browser use fail the assertion.
      await expect(loginDashboard(undefined as never)).rejects.toThrow(
        'Set the four dashboard KEEL_* credentials in .env.local.',
      );
    } finally {
      for (const [name, value] of saved) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    }
  });
}

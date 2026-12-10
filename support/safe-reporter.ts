import type { Reporter, TestCase, TestResult, FullResult } from '@playwright/test/reporter';
import { mkdirSync, writeFileSync } from 'node:fs';

interface TestSummary {
  title: string;
  status: TestResult['status'];
  durationMs: number;
  errors: Array<{ message: string }>;
}

function safeMessage(message: string = ''): string {
  let line = message.split('\n')[0].replace(/\u001b\[[0-9;]*m/g, '');
  for (const name of ['KEEL_ACCOUNT', 'KEEL_EMAIL', 'KEEL_PASSWORD', 'KEEL_TOTP_SECRET', 'KEEL_CASHIER_PIN']) {
    const value = process.env[name];
    if (value) line = line.split(value).join('[REDACTED]');
  }
  return line.replace(/\b\d{5,6}\b/g, '[CODE]').slice(0, 300);
}

// Do not serialize Playwright step titles, attachments or source snippets:
// fill steps can contain passwords and one-time codes even with tracing off.
export default class SafeReporter implements Reporter {
  private tests: TestSummary[] = [];
  onTestEnd(test: TestCase, result: TestResult): void {
    const entry: TestSummary = {
      title: test.titlePath().filter(Boolean).join(' > '),
      status: result.status, durationMs: result.duration,
      errors: result.errors.map(error => ({ message: safeMessage(error.message) })),
    };
    this.tests.push(entry);
    console.log(result.status.toUpperCase() + ' ' + entry.title + ' (' + result.duration + ' ms)');
    for (const error of entry.errors) console.log('  ' + error.message);
  }
  onError(): void { console.error('Test runner error. Check configuration and required environment variables.'); }
  onEnd(result: FullResult): void {
    if (!this.tests.length) {
      console.log('No tests executed. Previous summary was not overwritten.');
      return;
    }
    mkdirSync('reports', { recursive: true });
    writeFileSync('reports/test-summary.json', JSON.stringify({
      finishedAt: new Date().toISOString(), status: result.status, tests: this.tests,
    }, null, 2));
    console.log('Result: ' + result.status + '. Summary: reports/test-summary.json');
  }
}

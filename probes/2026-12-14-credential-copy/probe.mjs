import { chromium } from '/Users/cable8mm/Herd/secret-keys-webapp/probes/2026-11-05-clipboard/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';

const origin = process.env.PROBE_ORIGIN ?? 'https://secret-keys-webapp.test';
const expected = process.env.PROBE_EXPECTED ?? '';

if (expected === '') {
    throw new Error('PROBE_EXPECTED env var is required (the decrypted personal_access_token).');
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
    const page = await context.newPage();
    const badRequests = [];
    page.on('response', (response) => {
        if (response.status() >= 400) {
            badRequests.push(`${response.status()} ${response.url()}`);
        }
    });

    await page.goto(origin + '/credentials/1', { waitUntil: 'load' });
    await page.getByText('Personal Access Token').waitFor();

    const shown = await page.locator('body').innerText();
    const maskedShown = shown.includes('••••••••') && ! shown.includes(expected);

    await page.getByRole('button', { name: 'Copy Personal Access Token' }).click();

    let clipboard = '';
    for (let attempt = 0; attempt < 20; attempt++) {
        await page.waitForTimeout(500);
        clipboard = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
        if (clipboard === expected) {
            break;
        }
    }

    const observation = {
        maskedShown,
        clipboardMatches: clipboard === expected,
        clipboardLength: clipboard.length,
        clipboardSha256: createHash('sha256').update(clipboard).digest('hex'),
        badRequests: badRequests.slice(0, 5),
    };

    console.log(JSON.stringify(observation, null, 2));

    if (! observation.clipboardMatches) {
        throw new Error('Clipboard text did not match the expected personal_access_token.');
    }

    await context.close();
} finally {
    await browser.close();
}

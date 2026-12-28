import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Browser tests for the main SecureVault flows.
// Every test starts with an empty browser, so each one creates its own test vault.

const MASTER = 'MasterPass-9!x';
const STRONG_PASSWORD = 'Tr0ub4dor&3-ExampleMail-2026';

async function submitCreateForm(page) {
  await page.locator('#create-password').fill(MASTER);
  await page.locator('#create-confirm').fill(MASTER);
  await page.locator('#create-ack').check();
  await page.locator('#create-submit').click();
  await expect(page.locator('#app-shell')).toBeVisible();
}

async function createVault(page) {
  await page.goto('/');
  await submitCreateForm(page);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}

async function openNav(page, label) {
  await page.locator('#nav').getByRole('link', { name: new RegExp(label) }).click();
}

async function addPassword(page, { name, username = 'you@example.com', password = STRONG_PASSWORD }) {
  await page.getByRole('button', { name: 'Add password' }).first().click();
  const form = page.locator('#item-form');
  await expect(form).toBeVisible();
  await form.locator('#item-name').fill(name);
  await form.locator('#item-url').fill('example.com');
  await form.locator('#item-username').fill(username);
  await form.locator('#item-password').fill(password);
  await form.getByRole('button', { name: 'Save password' }).click();
  await expect(form).toBeHidden();
}

test('create a vault, add, edit and delete a password', async ({ page }) => {
  await createVault(page);
  await addPassword(page, { name: 'Example Mail' });

  // The new password is in the list.
  await openNav(page, 'All Passwords');
  await expect(page.locator('.vault-item', { hasText: 'Example Mail' })).toBeVisible();

  // Edit it.
  await page.getByRole('button', { name: 'Edit Example Mail' }).click();
  const form = page.locator('#item-form');
  await expect(form.locator('#item-name')).toHaveValue('Example Mail');
  await form.locator('#item-name').fill('Example Mail 2');
  await form.locator('#item-password').fill('Vq7#kLm2!pXr9wTz');
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(form).toBeHidden();
  await expect(page.locator('.vault-item', { hasText: 'Example Mail 2' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit Example Mail', exact: true })).toHaveCount(0);

  // Delete it, with confirmation.
  await page.getByRole('button', { name: 'Delete Example Mail 2' }).click();
  await page.locator('[data-confirm="ok"]').click();
  await expect(page.locator('.vault-item')).toHaveCount(0);
  await expect(page.getByText('Your vault is empty')).toBeVisible();
});

test('lock the vault and unlock it again', async ({ page }) => {
  await createVault(page);

  await page.locator('#lock-btn').click();
  await expect(page.locator('#lock-unlock')).toBeVisible();
  await expect(page.locator('#app-shell')).toBeHidden();

  // A wrong master password does not open the vault.
  await page.locator('#unlock-password').fill('not the right password');
  await page.locator('#unlock-submit').click();
  await expect(page.locator('#unlock-form [data-error="password"]')).toContainText('Wrong master password');
  await expect(page.locator('#lock-unlock')).toBeVisible();

  // The right master password opens it again.
  await page.locator('#unlock-password').fill(MASTER);
  await page.locator('#unlock-submit').click();
  await expect(page.locator('#app-shell')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('show the backup reminder and clear it after an export', async ({ page }) => {
  await createVault(page);
  await addPassword(page, { name: 'Example Mail' });
  await openNav(page, 'Dashboard');

  const reminder = page.locator('.backup-note');
  await expect(reminder).toBeVisible();
  await expect(reminder).toContainText('No backup saved yet');

  // Export the backup from the reminder button. The browser downloads a JSON file.
  const downloadPromise = page.waitForEvent('download');
  await reminder.getByRole('button', { name: 'Export backup' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^securevault-backup-\d{4}-\d{2}-\d{2}\.json$/);

  // The reminder is gone and Settings shows the backup date.
  await expect(reminder).toBeHidden();
  await openNav(page, 'Settings');
  const lastBackup = page.locator('.info-list div', { hasText: 'Last backup' });
  await expect(lastBackup).toBeVisible();
  await expect(lastBackup).not.toContainText('Never');

  // The backup file holds the encrypted vault only, not a password in plain text.
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(backup.format).toBe('securevault-backup');
  expect(JSON.stringify(backup)).not.toContain(STRONG_PASSWORD);
  expect(JSON.stringify(backup)).not.toContain(MASTER);
});

test('reload the app while offline', async ({ page, context }) => {
  await createVault(page);

  // Wait until the service worker has saved the app files for offline use.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  // Cut the network and reload the page.
  await context.setOffline(true);
  await page.reload();

  await expect(page).toHaveTitle('SecureVault — Password Manager');
  await expect(page.locator('#lock-unlock')).toBeVisible();
  await expect(page.locator('#app-shell')).toBeHidden();
  const styles = await page.evaluate(() => document.styleSheets.length);
  expect(styles).toBeGreaterThan(0);

  await context.setOffline(false);
});

test('Android export: the reminder waits for the save result and clears only on success', async ({ page }) => {
  // Pretend to be the Android shell. The app must not assume the save worked.
  await page.addInitScript(() => {
    window.SecureVaultAndroid = {
      saveBackup(name, json) {
        window.__savedBackup = { name, json };
      },
      copyText() {},
      clearClipboardIf() {},
    };
  });
  await createVault(page);
  await addPassword(page, { name: 'Example Mail' });
  await openNav(page, 'Dashboard');
  const reminder = page.locator('.backup-note');
  await expect(reminder).toBeVisible();

  // Export goes to the native file picker. The reminder must stay for now.
  await reminder.getByRole('button', { name: 'Export backup' }).click();
  const saved = await page.evaluate(() => window.__savedBackup);
  expect(saved.name).toMatch(/^securevault-backup-\d{4}-\d{2}-\d{2}\.json$/);
  expect(JSON.parse(saved.json).format).toBe('securevault-backup');
  await expect(reminder).toBeVisible();

  // The user cancels the picker: the save failed, so the reminder stays.
  await page.evaluate(() => window.SecureVaultNative.backupResult(false, 'Backup not saved.'));
  await expect(reminder).toBeVisible();
  await openNav(page, 'Settings');
  await expect(page.locator('.info-list div', { hasText: 'Last backup' })).toContainText('Never');

  // Export again and report success: now the reminder goes away.
  await openNav(page, 'Dashboard');
  await reminder.getByRole('button', { name: 'Export backup' }).click();
  await page.evaluate(() => window.SecureVaultNative.backupResult(true, 'Encrypted backup saved.'));
  await expect(reminder).toBeHidden();
  await openNav(page, 'Settings');
  await expect(page.locator('.info-list div', { hasText: 'Last backup' })).not.toContainText('Never');
});

test('new vault after Clear vault shows the backup reminder again', async ({ page }) => {
  await createVault(page);
  await addPassword(page, { name: 'Example Mail' });
  await openNav(page, 'Dashboard');
  const reminder = page.locator('.backup-note');
  const downloadPromise = page.waitForEvent('download');
  await reminder.getByRole('button', { name: 'Export backup' }).click();
  await downloadPromise;
  await expect(reminder).toBeHidden();

  // Clear the vault. Settings stay, but the backup date belongs to the old vault.
  await openNav(page, 'Settings');
  await page.getByRole('button', { name: 'Clear vault' }).click();
  await page.locator('#confirm-text').fill('DELETE');
  await page.locator('[data-confirm="ok"]').click();
  await expect(page.locator('#lock-create')).toBeVisible();

  await submitCreateForm(page);
  await openNav(page, 'Dashboard');
  await addPassword(page, { name: 'Second Mail' });
  await openNav(page, 'Dashboard');
  await expect(reminder).toBeVisible();
  await expect(reminder).toContainText('No backup saved yet');
  await openNav(page, 'Settings');
  await expect(page.locator('.info-list div', { hasText: 'Last backup' })).toContainText('Never');
});

test('show the update bar when a newer version is ready and reload on click', async ({ page }) => {
  // Serve a temporary copy of the app, so the test can change sw.js like a new release would.
  const repo = dirname(dirname(fileURLToPath(import.meta.url)));
  const dir = await mkdtemp(join(tmpdir(), 'securevault-update-'));
  const port = 4187;
  const base = `http://127.0.0.1:${port}/`;
  let server;
  try {
    for (const rel of ['index.html', 'styles.css', 'favicon.svg', 'manifest.webmanifest', 'sw.js', 'server.mjs', 'js', 'assets']) {
      await cp(join(repo, rel), join(dir, rel), { recursive: true });
    }
    server = spawn(process.execPath, ['server.mjs'], {
      cwd: dir,
      env: { ...process.env, PORT: String(port) },
      stdio: 'ignore',
    });
    await expect.poll(async () => {
      try {
        return (await fetch(base)).status;
      } catch {
        return 0;
      }
    }, { timeout: 15_000 }).toBe(200);

    // First visit: the worker saves the current version, and no bar is shown.
    await page.goto(base);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const bar = page.locator('#update-bar');
    await expect(bar).toBeHidden();

    // Publish a new version: same files, new cache name.
    const oldSw = await readFile(join(dir, 'sw.js'), 'utf8');
    expect(oldSw).toMatch(/securevault-shell-v\d+/);
    await writeFile(join(dir, 'sw.js'), oldSw.replace(/securevault-shell-v\d+/, 'securevault-shell-v99'));

    // Ask the browser to check for a new worker. It installs and waits.
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      await registration.update();
    });
    await expect(bar).toBeVisible({ timeout: 10_000 });
    await expect(bar).toContainText('A new version of SecureVault is ready.');

    // The page stays on the old copy until the user clicks Reload.
    await expect(page.locator('#lock-create')).toBeVisible();

    await Promise.all([page.waitForEvent('load'), page.locator('#update-reload').click()]);

    await expect(bar).toBeHidden();
    await expect(page.locator('#lock-create')).toBeVisible();
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(['securevault-shell-v99']);
  } finally {
    server?.kill();
    await rm(dir, { recursive: true, force: true });
  }
});

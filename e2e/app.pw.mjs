import { test, expect } from '@playwright/test';

// Browser tests for the main SecureVault flows.
// Every test starts with an empty browser, so each one creates its own test vault.

const MASTER = 'MasterPass-9!x';
const STRONG_PASSWORD = 'Tr0ub4dor&3-ExampleMail-2026';

async function createVault(page) {
  await page.goto('/');
  await page.locator('#create-password').fill(MASTER);
  await page.locator('#create-confirm').fill(MASTER);
  await page.locator('#create-ack').check();
  await page.locator('#create-submit').click();
  await expect(page.locator('#app-shell')).toBeVisible();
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
  const { readFile } = await import('node:fs/promises');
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

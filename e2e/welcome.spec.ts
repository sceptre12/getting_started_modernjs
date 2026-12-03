// Behaviours owned by mfe-welcome: 5, 8, 9, 10, 11, 12, 13, 14.
// 9 and 12 also get a "completed by" test in people.spec.ts (the landing
// profile's name); here they assert the new/own user id in the URL.
import { URL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { logIn, logOut, newUser, signUp, userIdFromUrl } from './support';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

/** Wait for `pattern`, then check the URL is unchanged 2 s later. */
async function expectSettled(page: Page, pattern: RegExp): Promise<string> {
  await page.waitForURL(pattern);
  const settled = page.url();
  await page.waitForTimeout(2000);
  expect(page.url()).toBe(settled);
  return settled;
}

/** Read-only dump of every IndexedDB store of the `funglr` database. */
async function readDatabase(page: Page): Promise<Record<string, unknown[]>> {
  return page.evaluate(
    () =>
      new Promise<Record<string, unknown[]>>((resolve, reject) => {
        const open = indexedDB.open('funglr');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const names = Array.from(db.objectStoreNames);
          const out: Record<string, unknown[]> = {};
          const t = db.transaction(names, 'readonly');
          names.forEach(name => {
            const req = t.objectStore(name).getAll();
            req.onsuccess = () => {
              out[name] = req.result;
            };
          });
          t.oncomplete = () => {
            db.close();
            resolve(out);
          };
          t.onerror = () => reject(t.error);
        };
      }),
  );
}

test('05 Home, About and Contact each show a heading with the page name and some text', async ({
  page,
}) => {
  for (const [path, name] of [
    ['/home', 'Home'],
    ['/about', 'About'],
    ['/contact', 'Contact'],
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole('heading', { name, exact: true }),
      path,
    ).toBeVisible();
    const text = (await page.locator('main p').first().textContent()) ?? '';
    expect(text.trim().length, `${path} has some text`).toBeGreaterThan(20);
  }
});

test('08 signup asks for First Name, Last Name, Email address, Password; Submit stays disabled until all are filled and the email is valid', async ({
  page,
}, testInfo) => {
  const user = newUser(testInfo);
  await page.goto('/signup');
  for (const label of [
    'First Name',
    'Last Name',
    'Email address',
    'Password',
  ]) {
    await expect(page.getByLabel(label)).toBeVisible();
  }
  const submit = page.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeDisabled();
  await page.getByLabel('First Name').fill(user.firstName);
  await expect(submit).toBeDisabled();
  await page.getByLabel('Last Name').fill(user.lastName);
  await expect(submit).toBeDisabled();
  await page.getByLabel('Password').fill(user.password);
  await expect(submit).toBeDisabled();
  await page.getByLabel('Email address').fill('not-an-email');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Email address').fill('still@bad');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Email address').fill(user.email);
  await expect(submit).toBeEnabled();
  await page.getByLabel('First Name').fill('');
  await expect(submit).toBeDisabled();
  await page.getByLabel('First Name').fill(user.firstName);
  await expect(submit).toBeEnabled();
});

test('09 signup with a new email creates the user, logs in and lands on /user/<new id> and stays there', async ({
  page,
}, testInfo) => {
  const user = newUser(testInfo);
  const visited: string[] = [];
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) {
      visited.push(new URL(frame.url()).pathname);
    }
  });
  await page.goto('/signup');
  await page.getByLabel('First Name').fill(user.firstName);
  await page.getByLabel('Last Name').fill(user.lastName);
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Submit' }).click();
  const settled = await expectSettled(page, /\/user\/[^/]+$/);
  const id = userIdFromUrl(settled);
  expect(id).toBeTruthy();
  expect(visited).not.toContain('/dashboard');
  await expect(
    nav(page).getByRole('button', { name: 'Log Out' }),
  ).toBeVisible();
  await expect(
    nav(page).getByRole('link', { name: 'Profile page' }),
  ).toHaveAttribute('href', `/user/${id}`);
  const db = await readDatabase(page);
  expect(
    (db.users as { id: string; email: string }[]).map(u => [u.id, u.email]),
  ).toEqual([[id, user.email]]);
});

test('10 signup with an email already in use shows an error and creates nothing', async ({
  page,
}, testInfo) => {
  const user = newUser(testInfo);
  await signUp(page, user);
  await logOut(page);
  await page.goto('/signup');
  await page.getByLabel('First Name').fill('Other');
  await page.getByLabel('Last Name').fill('Person');
  await page.getByLabel('Email address').fill(user.email.toUpperCase());
  await page.getByLabel('Password').fill('another-password');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(nav(page).getByRole('link', { name: 'Login' })).toBeVisible();
  await expect(nav(page).getByRole('button', { name: 'Log Out' })).toHaveCount(
    0,
  );
  const users = (await readDatabase(page)).users as { firstName: string }[];
  expect(users).toHaveLength(1);
  expect(users[0].firstName).toBe(user.firstName);
});

test('11 login asks for Email address and Password; Submit stays disabled until both are valid', async ({
  page,
}, testInfo) => {
  const user = newUser(testInfo);
  await page.goto('/login');
  await expect(page.getByLabel('Email address')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.getByLabel('First Name')).toHaveCount(0);
  await expect(page.getByLabel('Last Name')).toHaveCount(0);
  const submit = page.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeDisabled();
  await page.getByLabel('Email address').fill(user.email);
  await expect(submit).toBeDisabled();
  await page.getByLabel('Password').fill(user.password);
  await expect(submit).toBeEnabled();
  await page.getByLabel('Email address').fill('not-an-email');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password').fill('');
  await expect(submit).toBeDisabled();
});

test('12 a wrong email or password shows LOGIN FAILED; a right one lands on /user/<own id>', async ({
  page,
}, testInfo) => {
  const user = newUser(testInfo);
  const id = await signUp(page, user);
  await logOut(page);

  await page.goto('/login');
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('LOGIN FAILED', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel('Email address').fill(`x-${user.email}`);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('LOGIN FAILED', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  await expect(nav(page).getByRole('button', { name: 'Log Out' })).toHaveCount(
    0,
  );

  const visited: string[] = [];
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) {
      visited.push(new URL(frame.url()).pathname);
    }
  });
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Submit' }).click();
  const settled = await expectSettled(page, /\/user\/[^/]+$/);
  expect(userIdFromUrl(settled)).toBe(id);
  expect(visited).not.toContain('/dashboard');
});

test('13 the session survives a reload; Log Out ends it and goes to /home', async ({
  page,
}, testInfo) => {
  const user = newUser(testInfo);
  await signUp(page, user);
  await page.reload();
  await expect(
    nav(page).getByRole('button', { name: 'Log Out' }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/user\/[^/]+$/);
  await page.goto('/about');
  await expect(
    nav(page).getByRole('button', { name: 'Log Out' }),
  ).toBeVisible();

  const visited: string[] = [];
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) {
      visited.push(new URL(frame.url()).pathname);
    }
  });
  await page.getByRole('button', { name: 'Log Out' }).click();
  await expectSettled(page, /\/home$/);
  expect(visited).not.toContain('/login');
  await expect(nav(page).getByRole('link', { name: 'Login' })).toBeVisible();
  await expect(nav(page).getByRole('button', { name: 'Log Out' })).toHaveCount(
    0,
  );
  await page.reload();
  await expect(page).toHaveURL(/\/home$/);
  await expect(nav(page).getByRole('link', { name: 'SignUp' })).toBeVisible();
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login$/);

  // Logging in again works with the same account.
  await logIn(page, user);
  await expect(
    nav(page).getByRole('button', { name: 'Log Out' }),
  ).toBeVisible();
});

test('14 passwords are never stored in plain text', async ({
  page,
}, testInfo) => {
  const user = newUser(testInfo, 1, { password: 'Zx9-plain-secret-Qw7' });
  const id = await signUp(page, user);
  const db = await readDatabase(page);
  const users = db.users as Record<string, unknown>[];
  expect(users).toHaveLength(1);
  expect(users[0].id).toBe(id);
  expect(JSON.stringify(db)).not.toContain(user.password);
  const local = await page.evaluate(() =>
    JSON.stringify(Object.entries(window.localStorage)),
  );
  expect(local).not.toContain(user.password);
  expect(Object.values(users[0])).not.toContain(user.password);
  const hash = Object.values(users[0]).filter(
    v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v),
  );
  expect(hash.length).toBeGreaterThan(0);
  await logOut(page);
  await logIn(page, user);
});

import { expect, type Page, test } from '@playwright/test';
import { Client } from 'pg';

async function say(page: Page, claim: string) {
	await page.goto('/');
	await page.getByRole('textbox').fill(claim);
	await page.getByRole('button', { name: 'Correct me' }).click();
}

test('correct a friend, who passes it on', async ({ page, browser }) => {
	await say(page, 'I’m five minutes away');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(
		'Uhh, actually, minutes are not a distance.'
	);
	await expect(page.getByRole('button', { name: 'Send the link' })).toBeVisible();
	const url = page.url();

	const context = await browser.newContext();
	const friend = await context.newPage();
	await friend.goto(url);
	await expect(friend.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
	await expect(friend.getByRole('button', { name: 'Delete it' })).toHaveCount(0);

	await friend.getByRole('button', { name: 'Push up glasses' }).click();
	await expect(friend.getByRole('button', { name: 'Glasses pushed up' })).toContainText(
		'1 millinerd'
	);

	const card = await friend.locator('meta[property="og:image"]').getAttribute('content');
	const picture = await friend.request.get(card!);
	expect(picture.headers()['content-type']).toBe('image/jpeg');

	await friend.getByRole('button', { name: 'correct this correction' }).click();
	await expect(friend.getByRole('heading', { level: 1 })).toContainText('missing a footnote');
	await expect(friend.getByRole('link', { name: 'itself a correction' })).toBeVisible();
	await expect(friend.getByRole('button', { name: 'Delete it' })).toBeVisible();
	await expect(friend.getByRole('button', { name: 'home page' })).toHaveCount(0);

	await friend.goto(url);
	await friend.getByRole('link', { name: 'Correct someone' }).click();
	await expect(friend.getByRole('textbox')).toBeVisible();
	await expect(friend.locator(`a[href="${new URL(url).pathname}"]`)).toHaveCount(0);

	await page.getByRole('button', { name: 'Put it on the home page' }).click();
	await expect(page.getByText('Everyone can see this one now.')).toBeVisible();
	await friend.reload();
	await expect(friend.locator(`a[href="${new URL(url).pathname}"]`)).toBeVisible();

	await page.getByRole('button', { name: 'Delete it' }).click();
	await expect(page).toHaveURL('/');
	expect((await friend.goto(url))?.status()).toBe(404);
	await context.close();
});

test('a correction that’s taken down goes, with its replies and pictures', async ({
	page,
	browser
}) => {
	await say(page, 'I’m five minutes away');
	await expect(page.getByRole('button', { name: 'Send the link' })).toBeVisible();
	const original = page.url();
	await page.getByRole('button', { name: 'correct this correction' }).click();
	await expect(page.getByRole('link', { name: 'itself a correction' })).toBeVisible();
	const reply = page.url();

	// As the README says to do it by hand: all reports from here count as one person's.
	const database = new Client('postgres://postgres:postgres@localhost:5435/postgres');
	await database.connect();
	await database.query('update corrections set hidden_at = now() where id = $1', [
		new URL(original).pathname.slice(1)
	]);
	await database.end();

	const stranger = await browser.newContext();
	for (const url of [original, reply])
		for (const address of [url, `${url}/card.jpg`])
			expect((await stranger.request.get(address)).status(), address).toBe(404);
	await stranger.close();

	await page.goto(original);
	await expect(page.getByText('so it was taken down')).toBeVisible();
	await expect(page.getByRole('button')).toHaveText(['Delete it']);
	await page.getByRole('button', { name: 'Delete it' }).click();
	await expect(page).toHaveURL('/');
});

test('something sad gets a kind answer and no page', async ({ page }) => {
	await say(page, 'I miss my grandmother');
	await expect(page.getByRole('status')).toHaveText('Uhh, actually, no notes.');
	await expect(page).toHaveURL('/');
});

test('when the AI is down, there’s an old favourite', async ({ page }) => {
	await say(page, 'break the expert');
	await expect(page.getByRole('alert')).toContainText('stormed off');
	await expect(page.getByRole('textbox')).toHaveValue('break the expert');
	await page.getByRole('link', { name: 'one they made earlier' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Uhh, actually');
});

test('a choice made while the page loads stays', async ({ page }) => {
	let load = () => {};
	const loading = new Promise<void>((resolve) => (load = resolve));
	await page.route('**/*.js', async (route) => {
		await loading;
		await route.continue();
	});
	await page.goto('/', { waitUntil: 'commit' });
	await page.getByText('Roast me').click();
	load();
	await page.waitForLoadState('networkidle');
	await expect(page.getByRole('radio', { name: 'Roast me' })).toBeChecked();
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('it still corrects people', async ({ page }) => {
		await say(page, 'I’m five minutes away');
		await expect(page.getByRole('heading', { level: 1 })).toContainText('not a distance');
	});
});

test('nothing sticks out sideways', async ({ page }) => {
	for (const path of ['/', '/about']) {
		await page.goto(path);
		const spare = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(spare, path).toBe(0);
	}
});

import { expect, type Locator, type Page, test } from '@playwright/test';
import { Client } from 'pg';

async function say(page: Page, claim: string) {
	await page.goto('/');
	await page.getByRole('textbox').fill(claim);
	await page.getByRole('button', { name: 'Uhh, actually…' }).click();
}

/** It draws and encodes 30 frames for each second, without a graphics card to help. In milliseconds. */
const FILMING = 120_000;

async function makeStory(page: Page, length: string) {
	await page.getByRole('button', { name: 'Make it a story' }).click();
	await page.getByRole('button', { name: length }).click();
}

async function expectStory(page: Page, seconds: number) {
	const story = page.getByLabel('The video');
	await expect(story).toBeVisible({ timeout: FILMING / 2 });
	await expect
		.poll(() =>
			story.evaluate((video: HTMLVideoElement) => [
				video.videoWidth,
				video.videoHeight,
				Math.round(video.duration)
			])
		)
		.toEqual([1080, 1920, seconds]);
}

test('correct a friend, who passes it on', async ({ page, browser }) => {
	await say(page, 'I’m five minutes away');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(
		'Uhh, actually, minutes are not a distance.'
	);
	await expect(page.getByRole('button', { name: 'Send the link' })).toBeVisible();
	await expect(page.getByText('Someone said this.')).toHaveCount(0);
	const url = page.url();

	const context = await browser.newContext();
	const friend = await context.newPage();
	await friend.goto(url);
	await expect(friend.getByText('Someone said this.')).toBeVisible();
	await expect(friend.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
	await expect(friend.getByRole('button', { name: 'Delete it' })).toHaveCount(0);
	await expect(friend.getByRole('button', { name: 'Send the link' })).toBeVisible();

	await friend.getByRole('button', { name: 'Push up glasses' }).click();
	await expect(friend.getByRole('button', { name: 'Glasses are up' })).toContainText('1 millinerd');

	const card = await friend.locator('meta[property="og:image"]').getAttribute('content');
	const picture = await friend.request.get(card!);
	expect(picture.headers()['content-type']).toBe('image/jpeg');

	// Fires back from the same page.
	await friend.getByRole('textbox').fill('I never lose an argument');
	await friend.getByRole('button', { name: 'Uhh, actually…' }).click();
	await expect(friend.getByRole('button', { name: 'Delete it' })).toBeVisible();
	expect(friend.url()).not.toBe(url);

	const onHome = friend.locator(`a[href="${new URL(url).pathname}"]`);
	await friend.goto('/');
	await expect(friend.getByRole('heading', { name: 'Most insufferable today' })).toBeVisible();
	await expect(onHome).toHaveCount(0);

	await page.getByRole('button', { name: 'Put it on the home page' }).click();
	await expect(page.getByText('Everyone can see this one now.')).toBeVisible();
	await friend.reload();
	await expect(onHome).toBeVisible();

	await page.getByRole('button', { name: 'Delete it' }).click();
	await expect(page).toHaveURL('/');
	expect((await friend.goto(url))?.status()).toBe(404);
	await context.close();
});

test('a correction becomes a story', async ({ page }) => {
	test.setTimeout(FILMING);
	await say(page, 'I’m five minutes away');
	await makeStory(page, '15 seconds');
	await expectStory(page, 15);
	const saving = page.waitForEvent('download');
	await page.getByRole('link', { name: 'Save the video' }).click();
	expect((await saving).suggestedFilename()).toBe('uhhactually.mp4');

	await page.getByRole('button', { name: 'Change how long it plays' }).click();
	await page.getByRole('button', { name: '30 seconds' }).click();
	await expectStory(page, 30);
});

test('a browser that can’t make videos, like Firefox on Android, makes one anyway', async ({
	page
}) => {
	test.setTimeout(FILMING);
	await page.addInitScript(() => {
		Reflect.deleteProperty(window, 'VideoEncoder');
		if (location.pathname !== '/WKbsDE5kGZ') Reflect.deleteProperty(window, 'VideoDecoder');
		// It has one, which fails.
		else
			VideoDecoder.prototype.decode = () => {
				throw new Error('Not today');
			};
	});
	// A painting, and two clips, from the jokes the site came with (drizzle/0001 and 0003).
	for (const path of ['/oDiPCFdcER', '/WKbsDE5kGZ', '/FmdD5nHQrr']) {
		await page.goto(path);
		await makeStory(page, '15 seconds');
		await expectStory(page, 15);
	}
	// The clip moves. Two moments after the joke, when nothing else does, in a square inside the
	// picture frame.
	const moved = await page.getByLabel('The video').evaluate(async (video: HTMLVideoElement) => {
		video.pause();
		const ctx = document.createElement('canvas').getContext('2d')!;
		const pictures = [];
		for (const time of [10, 12]) {
			await new Promise((resolve) => {
				video.addEventListener('seeked', resolve, { once: true });
				video.currentTime = time;
			});
			ctx.drawImage(video, 390, 600, 300, 300, 0, 0, 100, 100);
			pictures.push(ctx.getImageData(0, 0, 100, 100).data);
		}
		const [one, other] = pictures;
		return one.reduce((sum, value, index) => sum + Math.abs(value - other[index]), 0) / one.length;
	});
	// From 0 for the same picture to 255; these two are at 4.
	expect(moved).toBeGreaterThan(1);
});

test('a screenshot of a chat', async ({ page }) => {
	await page.goto('/');
	const add = page.getByLabel('Add a screenshot of the chat');
	await add.setInputFiles({
		name: 'notes.png',
		mimeType: 'image/png',
		buffer: Buffer.from('not a picture')
	});
	await expect(page.getByText('That picture won’t open')).toBeVisible();

	// Any picture will do for the stand-in; as large as a phone's, so it has to shrink.
	const picture = await page.screenshot({ type: 'png' });
	await add.setInputFiles({ name: 'chat.png', mimeType: 'image/png', buffer: picture });
	await expect(page.getByAltText('Your screenshot')).toBeVisible();
	await page.getByRole('button', { name: 'Uhh, actually…' }).click();

	await expect(page.getByRole('heading', { level: 1 })).toContainText('minutes are not a distance');
	const bubbles = page.locator('.chat .bubble');
	await expect(bubbles).toHaveCount(4);
	await expect(bubbles.nth(2).getByLabel('(hidden)')).toBeVisible();
	// Two people on the left, so everyone has a name, and it's the one the others call them.
	const names = page.locator('.chat .name');
	await expect(names).toHaveCount(2);
	const [first, last] = await names.allInnerTexts();
	expect(first).not.toBe(last);
	await expect(bubbles.nth(1)).toContainText(`${first} is leaving`);
	await expect(bubbles.nth(2)).toContainText(`Call ${last} on`);
	await expect(bubbles.last()).toContainText('I’m five minutes away');
	await page.getByRole('button', { name: 'Put it on the home page' }).click();
	await expect(page.getByRole('button', { name: 'Take it off the home page' })).toBeVisible();
	const card = await page.locator('meta[property="og:image"]').getAttribute('content');
	expect((await page.request.get(card!)).headers()['content-type']).toBe('image/jpeg');
	await page.getByRole('button', { name: 'Delete it' }).click();
	await expect(page).toHaveURL('/');
});

test('only the screenshot picked last can be sent', async ({ page }) => {
	// The larger the picture, the longer it takes to open.
	await page.addInitScript(() => {
		const open = window.createImageBitmap;
		window.createImageBitmap = async (file: ImageBitmapSource) => {
			const image = await open(file);
			await new Promise((resolve) => setTimeout(resolve, image.width));
			return image;
		};
	});
	await page.goto('/');
	const picture = (width: number) =>
		page.evaluate((width) => {
			const canvas = document.createElement('canvas');
			canvas.width = width;
			canvas.height = 100;
			canvas.getContext('2d')!.fillRect(0, 0, width, 100);
			return canvas.toDataURL().split(',')[1];
		}, width);
	const [wide, narrow] = await Promise.all([picture(1200), picture(300)]);
	const pick = (data: string) =>
		page.evaluate((data) => {
			const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
			const clipboardData = new DataTransfer();
			clipboardData.items.add(new File([bytes], 'chat.png', { type: 'image/png' }));
			window.dispatchEvent(new ClipboardEvent('paste', { clipboardData }));
		}, data);
	const shown = page.getByAltText('Your screenshot');
	const width = () => shown.evaluate((image: HTMLImageElement) => image.naturalWidth);

	await pick(wide);
	await pick(narrow);
	await expect(shown).toBeVisible();
	await page.waitForTimeout(1200);
	expect(await width()).toBe(300);

	// The old one is gone as soon as there's another.
	await pick(wide);
	await expect(shown).toBeHidden();
	await expect(shown).toBeVisible();
	expect(await width()).toBe(1200);
});

test('a browser where all of that fails makes a picture', async ({ page }) => {
	await page.addInitScript(() => {
		VideoEncoder.prototype.encode = () => {
			throw new Error('Not today');
		};
		Reflect.deleteProperty(window, 'WebAssembly');
	});
	await say(page, 'I’m five minutes away');
	await makeStory(page, '15 seconds');
	await expect(page.getByRole('link', { name: 'Save the picture' })).toBeVisible();
});

test('a correction that’s taken down goes, with its picture', async ({ page, browser }) => {
	await say(page, 'I’m five minutes away');
	await expect(page.getByRole('button', { name: 'Send the link' })).toBeVisible();
	const url = page.url();

	// As the README says to do it by hand: all reports from here count as one person's.
	const database = new Client('postgres://postgres:postgres@localhost:5435/postgres');
	await database.connect();
	await database.query('update corrections set hidden_at = now() where id = $1', [
		new URL(url).pathname.slice(1)
	]);
	await database.end();

	const stranger = await browser.newContext();
	for (const address of [url, `${url}/card.jpg`])
		expect((await stranger.request.get(address)).status(), address).toBe(404);
	await stranger.close();

	await page.goto(url);
	await expect(page.getByText('so it was taken down')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Push up glasses' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Delete it' }).click();
	await expect(page).toHaveURL('/');
});

test('the wall grows as you scroll, and is still there when you come back', async ({ page }) => {
	// The site comes with 26, and pages are 8.
	const jokes = page.locator('#wall li');
	const scrollToAll = () =>
		expect(async () => {
			await page.mouse.wheel(0, 2000);
			expect(await jokes.count()).toBeGreaterThanOrEqual(26);
		}).toPass();
	const open = async (joke: Locator) => {
		await joke.click();
		await expect(page.getByRole('button', { name: 'Push up glasses' })).toBeVisible();
	};

	await page.goto('/');
	expect(await jokes.count()).toBeLessThan(26);
	await scrollToAll();
	await expect(page.getByRole('link', { name: 'More of these' })).toHaveCount(0);
	const last = await jokes.nth(25).locator('.bubble').textContent();
	await open(jokes.nth(25));

	// A second visit in between has a list of its own.
	await page.getByRole('link', { name: 'uhhactually, home' }).click();
	await open(jokes.first());
	await page.goBack();
	await expect(jokes.first()).toBeInViewport();
	await page.goBack();
	await page.goBack();
	await expect(jokes.filter({ hasText: last! })).toBeInViewport();
});

test('the list of another time stays after a reload and on the way back', async ({ page }) => {
	await page.goto('/');
	const jokes = page.locator('#wall li');
	const ids = await page
		.locator('#wall a')
		.evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).pathname.slice(1)));
	// Not the first ones, or they'd be first without anybody's nerds.
	const [old, recent] = [ids[6], ids[7]];
	const database = new Client('postgres://postgres:postgres@localhost:5435/postgres');
	await database.connect();
	await database.query('delete from nerds');
	await database.query(
		`insert into nerds (correction_id, visitor, at) values
			($1, 'a', now() - interval '60 days'), ($1, 'b', now() - interval '60 days'),
			($2, 'a', now() - interval '3 days')`,
		[old, recent]
	);
	const first = (id: string) =>
		expect(jokes.first().locator('a')).toHaveAttribute('href', `/${id}`);

	await page.reload();
	await first(old);
	const since = page.locator('#wall h2 button');
	const pick = async (time: string) => {
		await since.click();
		await page.getByRole('radiogroup', { name: 'Since when' }).getByText(time).click();
	};
	await pick('this week');
	await first(recent);
	await page.reload();
	await first(recent);

	// Without the page's script the glasses are a form, and going back would go to the same page.
	await page.waitForLoadState('networkidle');
	await jokes.first().click();
	await page.getByRole('button', { name: 'Push up glasses' }).click();
	await expect(page.getByRole('button', { name: 'Glasses are up' })).toContainText('2 nerds');
	await page.goBack();
	await first(recent);
	await expect(jokes.first()).toContainText('2 nerds');
	await expect(since).toHaveText('this week');

	// A list that's loaded after that knows better.
	await database.query(`insert into nerds (correction_id, visitor) values ($1, 'c')`, [recent]);
	await database.end();
	await pick('this month');
	await expect(jokes.first()).toContainText('3 nerds');
	await pick('this week');
	await expect(since).toHaveText('this week');
	await first(recent);

	// On its way when they change their mind, or leave. The waits are for what shouldn't happen, and
	// longer than the answer takes.
	await page.route('**/wall?*', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 400));
		await route.continue();
	});
	await pick('of all time');
	await pick('this week');
	await page.waitForTimeout(700);
	await first(recent);
	await expect(since).toHaveText('this week');
	await pick('of all time');
	await jokes.first().click();
	await page.waitForTimeout(700);
	await expect(page).toHaveURL(`/${recent}`);
	await page.goto('/?top=week');

	// Without a connection it keeps what it had, and says so.
	await page.route('**/wall?*', (route) => route.abort());
	await pick('of all time');
	await expect(page.getByText('That list didn’t load')).toBeVisible();
	await expect(since).toHaveText('this week');
});

test('a tap on the glasses that’s still on its way', async ({ page, context }) => {
	await page.goto('/');
	// Not the attribute, which is another one before the page's script is there.
	const href = await page
		.locator('#wall a')
		.nth(1)
		.evaluate((link: HTMLAnchorElement) => link.pathname);
	await page.route('**/*nerd', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 700));
		await route.continue();
	});

	let answers = 0;
	page.on('response', (response) => void (response.url().endsWith('nerd') && answers++));
	const settled = async (expected: number) => {
		await expect.poll(() => answers).toBe(expected);
		// For what the page does with the answer, or shouldn't do.
		await page.waitForTimeout(500);
	};

	// Up and down again, faster than the first answer.
	await page.goto(href);
	await page.getByRole('button', { name: 'Push up glasses' }).click();
	await page.getByRole('button', { name: 'Glasses are up' }).click();
	await settled(2);
	await page.reload();
	await expect(page.getByRole('button', { name: 'Push up glasses' })).toBeVisible();

	// What a new visitor makes right after a first like is theirs.
	await context.clearCookies();
	await page.reload();
	await page.getByRole('button', { name: 'Push up glasses' }).click();
	await page.getByRole('textbox').fill('I’m five minutes away');
	await page.getByRole('button', { name: 'Uhh, actually…' }).click();
	await expect(page.getByRole('button', { name: 'Delete it' })).toBeVisible();
	await page.reload();
	await expect(page.getByRole('button', { name: 'Delete it' })).toBeVisible();

	// And it doesn't call anyone back who has moved on.
	await page.goto(href);
	await page.getByRole('button', { name: 'Glasses are up' }).click();
	await page.getByRole('link', { name: 'uhhactually, home' }).click();
	await settled(4);
	await expect(page).toHaveURL('/');

	// Nor asks for a correction they'd never see.
	const asked: string[] = [];
	page.on('request', (request) => {
		if (request.method() === 'POST') asked.push(new URL(request.url()).pathname);
	});
	await page.locator(`#wall a[href="${href}"]`).click();
	await page.getByRole('button', { name: 'Push up glasses' }).click();
	await page.getByRole('textbox').fill('I’m five minutes away');
	await page.getByRole('button', { name: 'Uhh, actually…' }).click();
	await page.goBack();
	await settled(5);
	expect(asked).toEqual([href]);
});

test('a tap on the glasses that’s refused', async ({ page }) => {
	await page.goto('/');
	const joke = page.locator('#wall li').nth(2);
	const before = await joke.innerText();
	await page.waitForLoadState('networkidle');
	await page.route('**/*nerd', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 700));
		await route.fulfill({
			json: { type: 'failure', status: 429, data: '[{"problem":1},"Not today."]' }
		});
	});

	// The list takes it back, also when the answer comes after they went back to it.
	await joke.locator('a').click();
	await page.getByRole('button', { name: 'Push up glasses' }).click();
	await page.goBack();
	await expect(joke).not.toHaveText(before, { useInnerText: true });
	await expect(joke).toHaveText(before, { useInnerText: true });

	// The first one counts and the second doesn't: they stay up.
	await joke.locator('a').click();
	await page.unroute('**/*nerd');
	await page.getByRole('button', { name: 'Push up glasses' }).click();
	const up = page.getByRole('button', { name: 'Glasses are up' });
	await expect(up).toBeVisible();
	await page.waitForLoadState('networkidle');
	await page.route('**/*nerd', (route) =>
		route.fulfill({
			json: { type: 'failure', status: 429, data: '[{"problem":1},"Not today."]' }
		})
	);
	await up.click();
	await expect(page.getByText('Not today.')).toBeVisible();
	await expect(up).toBeVisible();
	// As it was, for the next test.
	await page.unroute('**/*nerd');
	await up.click();
	await expect(page.getByRole('button', { name: 'Push up glasses' })).toBeVisible();
	await page.waitForLoadState('networkidle');
});

test('a problem on someone’s page comes back with what was typed', async ({ page }) => {
	await page.goto('/');
	await page.locator('#wall a').first().click();
	await expect(page.getByRole('button', { name: 'Push up glasses' })).toBeVisible();
	await page.getByRole('textbox').fill('break the expert');
	await page.getByText('Gentle').click();
	await page.getByRole('button', { name: 'Uhh, actually…' }).click();
	await expect(page.getByRole('alert')).toContainText('stormed off');
	await expect(page.getByRole('textbox')).toHaveValue('break the expert');
	await expect(page.getByRole('radio', { name: 'Gentle' })).toBeChecked();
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
	await page.getByText('Roast').click();
	await page.getByRole('button', { name: 'they' }).click();
	await page.getByText('my sibling').click();
	load();
	await page.waitForLoadState('networkidle');
	await expect(page.getByRole('radio', { name: 'Roast' })).toBeChecked();
	await expect(page.getByRole('button', { name: 'my sibling' })).toBeVisible();

	// With the keyboard: look around with the arrows, and Enter closes it instead of sending.
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'my sibling' }).press('Enter');
	const people = page.getByRole('radiogroup', { name: 'Who said it' });
	await expect(people.getByRole('radio', { name: 'my sibling' })).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(people).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(people).toBeHidden();
	await expect(page.getByRole('button', { name: 'my boss' })).toBeVisible();
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('it still corrects people', async ({ page }) => {
		await say(page, 'I’m five minutes away');
		await expect(page.getByRole('heading', { level: 1 })).toContainText('not a distance');

		await page.goto('/');
		await page.getByRole('link', { name: 'More of these' }).click();
		await expect(page.locator('#wall li').first()).toBeVisible();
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

test('a search engine gets one address for the home page, and one for each later page', async ({
	page
}) => {
	const canonical = page.locator('link[rel=canonical]');
	await page.goto('/?top=week');
	await expect(canonical).toHaveAttribute('href', 'https://uhhactually.com/');
	// Any place after the beginning will do.
	await page.goto('/?top=ever&from=8&utm_source=chat');
	await expect(canonical).toHaveAttribute('href', 'https://uhhactually.com/?top=ever&from=8');
});

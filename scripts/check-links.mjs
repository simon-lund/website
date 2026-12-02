// Checks every link to another site on the built pages (dist/), so a page that
// moved or went away is found before a reader finds it. Run after a build:
//
//   pnpm build && pnpm check:links
//
// A link is broken when its site says the page is gone (404, 410) or the site's
// name no longer exists. Those fail the run. A site that turns robots away
// (401, 403, 429, LinkedIn's 999), answers with a server error or doesn't answer
// in time can't be judged from here: it is listed, and the run still passes.

import { readdir, readFile, appendFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const OWN_HOSTS = new Set(['simon-lund.com', 'www.simon-lund.com']);
const WORKERS = 8;
const TIMEOUT_MS = 15_000;
const GONE = new Set([404, 410]);

async function htmlFiles(dir) {
	const out = [];
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) out.push(...(await htmlFiles(path)));
		else if (entry.name.endsWith('.html')) out.push(path);
	}
	return out;
}

// The page's address as a reader sees it: dist/now/index.html is /now/
function pageOf(file) {
	const path = '/' + relative(DIST, file).split(sep).join('/');
	return path.replace(/index\.html$/, '');
}

// Every external address in an href, without its #fragment, and the pages that use it
async function collect() {
	let files;
	try {
		files = await htmlFiles(DIST);
	} catch {
		console.error('No dist/ folder: build the site first (pnpm build).');
		process.exit(2);
	}
	const pages = new Map();
	for (const file of files) {
		const html = await readFile(file, 'utf8');
		for (const [, raw] of html.matchAll(/\shref="(https?:\/\/[^"]+)"/g)) {
			const href = raw.replaceAll('&amp;', '&');
			let url;
			try {
				url = new URL(href);
			} catch {
				continue;
			}
			if (OWN_HOSTS.has(url.hostname)) continue;
			url.hash = '';
			const key = url.toString();
			if (!pages.has(key)) pages.set(key, new Set());
			pages.get(key).add(pageOf(file));
		}
	}
	return pages;
}

async function fetchOnce(url) {
	const response = await fetch(url, {
		redirect: 'follow',
		signal: AbortSignal.timeout(TIMEOUT_MS),
		headers: {
			'user-agent': 'Mozilla/5.0 (compatible; simon-lund.com link check)',
			accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
		},
	});
	// Only the answer's status is needed, never its body
	await response.body?.cancel();
	return response.status;
}

// One answer per address: 'ok', 'broken' or 'unchecked', with what the site said
async function check(url) {
	let lastError;
	for (let attempt = 0; attempt < 2; attempt++) {
		try {
			const status = await fetchOnce(url);
			if (status >= 200 && status < 400) return { verdict: 'ok', said: String(status) };
			if (GONE.has(status)) return { verdict: 'broken', said: String(status) };
			lastError = String(status);
			// A refusal of robots won't change on a second try
			if (status < 500 && status !== 429) break;
		} catch (error) {
			const code = error.cause?.code ?? error.name;
			if (code === 'ENOTFOUND') return { verdict: 'broken', said: 'no such site' };
			lastError = code === 'TimeoutError' ? 'no answer' : code;
		}
		await new Promise((resolve) => setTimeout(resolve, 2000));
	}
	return { verdict: 'unchecked', said: lastError };
}

const pages = await collect();
const queue = [...pages.keys()];
const results = new Map();
await Promise.all(
	Array.from({ length: WORKERS }, async () => {
		for (let url = queue.shift(); url; url = queue.shift()) results.set(url, await check(url));
	})
);

const by = (verdict) => [...results].filter(([, r]) => r.verdict === verdict).sort(([a], [b]) => a.localeCompare(b));
const broken = by('broken');
const unchecked = by('unchecked');
// A link in the footer is on every page: name a few, count the rest
function where(url) {
	const on = [...pages.get(url)].sort();
	return on.length > 3 ? `${on.slice(0, 3).join(', ')} and ${on.length - 3} more pages` : on.join(', ');
}
const line = ([url, r]) => `- ${url} (${r.said}), on ${where(url)}`;

const report = [
	`Checked ${results.size} links to other sites: ${results.size - broken.length - unchecked.length} fine, ${broken.length} broken, ${unchecked.length} not checked.`,
	...(broken.length ? ['', `Broken (${broken.length}): the page is gone. Change or remove the link.`, ...broken.map(line)] : []),
	...(unchecked.length
		? ['', `Not checked (${unchecked.length}): the site turned the check away or didn't answer. Open these by hand now and then.`, ...unchecked.map(line)]
		: []),
].join('\n');

console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
process.exit(broken.length ? 1 : 0);

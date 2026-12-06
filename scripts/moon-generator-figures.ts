// Draws the figures of src/content/blog/moon-generator.mdx with the generator that is in the post itself
// (public/demos/moon-generator.html), so every moon, throw and gap in them is real:
//
//   node scripts/moon-generator-figures.ts
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('../src/assets/blog/moon-generator/', import.meta.url));
mkdirSync(OUT, { recursive: true });

// The page holds the whole generator, followed by the code for its buttons. Only the generator is needed.
const page = readFileSync(new URL('../public/demos/moon-generator.html', import.meta.url), 'utf8');
const start = page.indexOf('<script type="module">') + '<script type="module">'.length;
const end = page.indexOf('const PAGE = 100;');
if (end < start) throw new Error('The generator is not where it was in public/demos/moon-generator.html.');
const names = 'RULES, COLORS, R, CENTER, randomFrom, between, craterRadius, gaps, throwCraters, fault, moon, outline, crossings, pathData, shapes, glowStops, GLOW, angleOf, fromCenter';
const M = await import('data:text/javascript;base64,' + Buffer.from(`${page.slice(start, end)}\nexport { ${names} };`).toString('base64'));
const { RULES, COLORS, R, CENTER } = M;

type P = [number, number];
type Crater = { x: number; y: number; r: number; bite: boolean };
type Moon = { craters: Crater[]; light: { x: number; y: number; r: number } };

const INK = 'var(--color-ink)', SOFT = 'var(--color-stone)', RULE = 'var(--color-stone-light)', ACCENT = 'var(--color-accent-hover)', PAPER = 'var(--color-cream)', WASH = 'var(--color-accent-light)';
const n = (x: number) => String(+x.toFixed(1));
const mid = 'text-anchor="middle"';
const text = (p: P, t: string, o = '') => `<text x="${n(p[0])}" y="${n(p[1])}" ${o}>${t}</text>`;
const dot = (p: P, r: number, o = '') => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(r)}" ${o}/>`;
const save = (name: string, w: number, h: number, body: string[]) =>
	writeFileSync(
		`${OUT}${name}.svg`,
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-size="14" fill="${INK}">\n\t<g paint-order="stroke" stroke-linejoin="round">\n\t\t${body.join('\n\t\t')}\n\t</g>\n</svg>\n`
	);

/** A moon of the generator's 108 × 108 square, with its middle at `c` and `k` times as large. */
const place = (c: P, k: number, body: string) => `<g transform="translate(${n(c[0] - CENTER * k)} ${n(c[1] - CENTER * k)}) scale(${k})">${body}</g>`;
const art = (m: Moon, lit = COLORS.moon, shade = COLORS.shade) => {
	const s = M.shapes(m);
	return `<path fill="${shade}" d="${s.whole}"/><path fill="${lit}" d="${s.lit}"/>`;
};
/** The icon as a phone shows it: a round piece of night with the glow. Every drawing needs its own `id`. */
const icon = (m: Moon, id: string, r = 36) => {
	const stops = M.glowStops().map((s: any) => `<stop offset="${s.offset.toFixed(3)}" stop-color="${COLORS.moon}" stop-opacity="${s.opacity.toFixed(3)}"/>`);
	return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${CENTER}" cy="${CENTER}" r="${M.GLOW.radius}">${stops.join('')}</radialGradient><circle cx="${CENTER}" cy="${CENTER}" r="${r}" fill="${COLORS.night}"/><circle cx="${CENTER}" cy="${CENTER}" r="${r}" fill="url(#${id})"/>${art(m)}`;
};

/** Every throw for a moon, the way moon() makes them, with the first rule each one broke. The last one broke none. */
function throwsOf(seed: number): (Moon & { why: string | null })[] {
	const random = M.randomFrom(seed);
	const all = [];
	for (;;) {
		const push = M.between(random, RULES.light) / Math.SQRT2;
		const light = { x: CENTER - push, y: CENTER - push, r: R + 0.4 };
		const craters = M.throwCraters(random, RULES, light);
		const why = M.fault(craters, RULES);
		all.push({ craters, light, why });
		if (!why) break;
	}
	if (JSON.stringify(all.at(-1)!.craters) !== JSON.stringify(M.moon(seed).craters)) throw new Error(`The throws for ${seed} are not the ones moon() makes.`);
	return all;
}

const chosen: Moon = M.moon(76);

// 1. the first icon and moon 76, with the gaps between their bites
{
	const at = (degrees: number, d: number, r: number): Crater => ({ x: CENTER + d * Math.cos((degrees * Math.PI) / 180), y: CENTER + d * Math.sin((degrees * Math.PI) / 180), r, bite: true });
	// The first icon as it was: three bites placed by hand at −12°, 98° and 208°, and five craters.
	const first: Moon = {
		craters: [at(-12, 25, 5), at(98, 25.2, 5.6), at(208, 25, 3.9), ...[[48.5, 46, 5.6], [62, 41.5, 3], [62.2, 56.5, 4], [50.5, 60, 2.6], [40.5, 62, 3.4]].map(([x, y, r]) => ({ x, y, r, bite: false }))],
		light: { x: 49.8, y: 49.8, r: 25.4 }
	};
	const c: P = [170, 162], k = 3.1, ring = 126;
	const on = (a: number, r: number): P => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
	for (const [name, m, words] of [['first', first, 'placed by hand'], ['chosen', chosen, 'moon 76']] as const) {
		const angles = m.craters.filter((x) => x.bite).map(M.angleOf).sort((a: number, b: number) => a - b) as number[];
		const widest = M.gaps(angles)[0] * 360;
		const gaps = angles.map((a, i) => {
			const b = i + 1 < angles.length ? angles[i + 1] : angles[0] + 2 * Math.PI;
			const degrees = ((b - a) * 180) / Math.PI;
			const [s, e, label] = [on(a + 0.05, ring), on(b - 0.05, ring), on((a + b) / 2, ring + 22)];
			const top = Math.abs(degrees - widest) < 1e-6;
			return (
				`<path d="M${n(s[0])} ${n(s[1])}A${ring} ${ring} 0 ${+(degrees > 180)} 1 ${n(e[0])} ${n(e[1])}" fill="none" stroke="${top ? ACCENT : SOFT}" stroke-width="2.5" stroke-linecap="round"/>` +
				text([label[0], label[1] + 5], `${Math.round(degrees)}°`, `${mid} ${top ? 'font-weight="600"' : `fill="${SOFT}"`}`)
			);
		});
		const corners = angles.map((a) => on(a, R * k));
		save(name, 340, 344, [
			place(c, k, icon(m, `moon-glow-${name}`)),
			`<path d="M${corners.map((p) => `${n(p[0])} ${n(p[1])}`).join('L')}${corners.length > 2 ? 'Z' : ''}" fill="none" stroke="${COLORS.night}" stroke-width="2" stroke-dasharray="5 5"/>`,
			...gaps,
			text([c[0], 336], words, `${mid} font-weight="600"`)
		]);
	}
}

// 2. where craters land, without the square root and with it
{
	const c: P = [150, 136], radius = 126;
	const random = M.randomFrom(76);
	const pairs = Array.from({ length: 600 }, () => [random(), random()] as P);
	for (const [name, far, words] of [['crowded', (q: number) => q, 'without the square root'], ['even', Math.sqrt, 'with the square root']] as const) {
		const inner = pairs.filter(([q]) => far(q) < 0.5).length;
		console.log(`${name}: ${inner} of 600 in the inner half`);
		save(name, 300, 290, [
			dot(c, radius, `fill="none" stroke="${SOFT}" stroke-width="1.5"`),
			// Every dot is a line of no length with round ends, which takes a quarter of the space of a circle.
			`<path d="${pairs.map(([q, turn]) => `M${n(c[0] + far(q) * radius * Math.cos(turn * 2 * Math.PI))} ${n(c[1] + far(q) * radius * Math.sin(turn * 2 * Math.PI))}h0`).join('')}" stroke="${SOFT}" stroke-width="4.4" stroke-linecap="round"/>`,
			dot(c, radius / 2, `fill="none" stroke="${ACCENT}" stroke-width="2.5"`),
			text([c[0], 284], words, mid)
		]);
	}
}

// 3. the same eight random numbers as sizes, spread evenly and like the Moon's
{
	const [low, high] = RULES.radius;
	const numbers = chosen.craters.map((x) => (low ** -2 - x.r ** -2) / (low ** -2 - high ** -2));
	const k = 3.5, gap = 9;
	const row = (y: number, radii: number[], fill: string) => {
		let x = (380 - radii.reduce((w, r) => w + 2 * r * k, gap * (radii.length - 1))) / 2;
		return radii.map((r) => {
			const drawn = dot([x + r * k, y - r * k], r * k, `fill="${fill}"`) + text([x + r * k, y + 18], r.toFixed(1), `${mid} font-size="12" fill="${SOFT}"`);
			x += 2 * r * k + gap;
			return drawn;
		});
	};
	save('sizes', 380, 188, [
		text([190, 14], 'every size equally likely', mid),
		...row(70, numbers.map((q) => low + q * (high - low)), RULE),
		text([190, 112], 'many small, few big, as on the Moon', mid),
		...row(168, chosen.craters.map((x) => x.r), ACCENT)
	]);
}

// 4. all the throws behind the unluckiest moon of the first hundred
{
	const all = throwsOf(52);
	const groups: [string, string | null][] = [
		['not two to four bites', 'number of bites'],
		['no big bite', 'no big bite'],
		['no big crater', 'no big crater'],
		['bites too even', 'too even'],
		['bites too alike', 'same size'],
		['moon 52', null]
	];
	const cell = 33.8, k = 0.57, left = 4, across = 11;
	const body: string[] = [];
	let y = 14;
	for (const [words, why] of groups.slice(0, 3)) {
		const some = all.filter((t) => t.why === why);
		body.push(text([left + 3, y], `${some.length} × ${words}`));
		some.forEach((t, i) => body.push(place([left + cell / 2 + (i % across) * cell, y + 26 + Math.floor(i / across) * cell], k, art(t, RULE, SOFT))));
		y += Math.ceil(some.length / across) * cell + 34;
	}
	// The last three are one moon each, so they share a line.
	groups.slice(3).forEach(([words, why], i) => {
		const some = all.filter((t) => t.why === why);
		if (some.length !== 1) throw new Error(`${words}: ${some.length}`);
		const x = left + 3 + i * 136;
		body.push(text([x, y], why ? `1 × ${words}` : words, why ? '' : 'font-weight="600"'));
		body.push(place([x - 3 + cell / 2, y + 27], k, why ? art(some[0], RULE, SOFT) : icon(some[0], 'moon-glow-52', 30)));
	});
	if (groups.reduce((sum, [, why]) => sum + all.filter((t) => t.why === why).length, 0) !== all.length) throw new Error('A throw is in no group.');
	save('thrown', 380, y + 52, body);

	// The table in the post: the first hundred moons.
	const tally = new Map<string | null, number>();
	for (let seed = 1; seed <= 100; seed++) for (const t of throwsOf(seed)) tally.set(t.why, (tally.get(t.why) ?? 0) + 1);
	console.log('throws for the first hundred moons', [...tally.values()].reduce((a, b) => a + b), tally);
}

// 5. every way to split the outline into three gaps, as one triangle
{
	const A: P = [190, 24], B: P = [40, 283.8], C: P = [340, 283.8];
	/** The point for three gaps, as shares of the circle. */
	const at = ([a, b, c]: number[]): P => [a * A[0] + b * B[0] + c * C[0], a * A[1] + b * B[1] + c * C[1]];
	const shape = (ps: number[][], o: string) => `<path d="M${ps.map(at).map((p) => `${n(p[0])} ${n(p[1])}`).join('L')}Z" ${o}/>`;
	const w = 140 / 360, rest = 1 - 2 * w;
	const first = at([140 / 360, 110 / 360, 110 / 360]);
	save('split', 380, 316, [
		...[[[1, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5]], [[0, 1, 0], [0.5, 0.5, 0], [0, 0.5, 0.5]], [[0, 0, 1], [0.5, 0, 0.5], [0, 0.5, 0.5]]].map((ps) => shape(ps, `fill="${WASH}"`)),
		shape([[1, 0, 0], [0, 1, 0], [0, 0, 1]], `fill="none" stroke="${INK}" stroke-width="1.5"`),
		shape([[w, w, rest], [w, rest, w], [rest, w, w]], `fill="${ACCENT}"`),
		...[[2 / 3, 1 / 6, 1 / 6], [1 / 6, 2 / 3, 1 / 6], [1 / 6, 1 / 6, 2 / 3]].map((p) => text([at(p)[0], at(p)[1] + 5], 'allowed', mid)),
		text([190, 252], 'too even', `${mid} fill="${SOFT}"`),
		dot(first, 4.5, `fill="${INK}" stroke="${PAPER}" stroke-width="2"`),
		`<path d="M${n(first[0] + 7)} ${n(first[1] - 3)}L${n(first[0] + 88)} ${n(first[1] - 44)}" stroke="${INK}" stroke-width="1.2"/>`,
		text([first[0] + 93, first[1] - 43], 'the first icon', ''),
		text([190, 308], 'in a corner, one gap takes everything', `${mid} fill="${SOFT}"`)
	]);
}

// 6. from circles to one shape
{
	const disc = { x: CENTER, y: CENTER, r: R };
	const inside = [disc, chosen.light], circles = [...inside, ...chosen.craters];
	const ring = (c: { x: number; y: number; r: number }, color: string, o = '') => `<circle cx="${c.x.toFixed(2)}" cy="${c.y.toFixed(2)}" r="${c.r.toFixed(2)}" fill="none" stroke="${color}" ${o || 'stroke-width=".6"'}/>`;
	const cuts = circles.flatMap((c) => circles.filter((o) => o !== c).flatMap((o) => M.crossings(c, o).map((a: number) => [c.x + c.r * Math.cos(a), c.y + c.r * Math.sin(a)])));
	const loops = M.outline(inside, chosen.craters);
	// A circle that nothing crosses is one piece, any other has as many pieces as cuts.
	const pieces = circles.reduce((sum, c) => sum + Math.max(1, circles.filter((o) => o !== c).flatMap((o) => M.crossings(c, o)).length), 0);
	console.log(`moon 76: ${circles.length} circles, ${new Set(cuts.map((p) => p.map((v) => v.toFixed(3)).join())).size} crossings, ${pieces} pieces, ${loops.flat().length} kept, in ${loops.length} loops`);
	const kept = `<path d="${M.pathData(loops)}" fill="none" stroke="${ACCENT}" stroke-width="1.3"/>`;
	const all = (color: string) => circles.map((c) => ring(c, color)).join('');
	const panels: [string, string][] = [
		['1. Ten circles', all(INK)],
		['2. Cut where they cross', all(SOFT) + cuts.map(([x, y]) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.3" fill="${ACCENT}"/>`).join('')],
		['3. Keep what fits', all(RULE) + kept],
		['4. Fill it in', art(chosen)]
	];
	save('steps', 380, 400, panels.flatMap(([words, body], i) => {
		const c: P = [95 + (i % 2) * 190, 88 + Math.floor(i / 2) * 202];
		return [place(c, 2.75, body), text([c[0], c[1] + 98], words, mid)];
	}));
}

// The numbers of the worked example.
{
	const b = chosen.craters[0];
	const reach = R + b.r * RULES.bite[1];
	const turn = ((M.angleOf(b) / (2 * Math.PI)) + 1) % 1;
	console.log(`biggest crater of 76: random ${((M.fromCenter(b) / reach) ** 2).toFixed(3)} → ${(M.fromCenter(b) / reach).toFixed(3)} of the way out, turn ${turn.toFixed(3)}`);
}

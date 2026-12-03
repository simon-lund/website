// Draws the figures of src/content/blog/elbow-room.mdx from the simulator's own code, so every angle,
// gap and route in them is real. Needs the elbow-room repository beside this one:
//
//   node scripts/elbow-room-figures.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = '../../elbow-room/src/robot/';
const OUT = fileURLToPath(new URL('../src/assets/blog/elbow-room/', import.meta.url));
const { Vector3 } = await import('../../elbow-room/node_modules/three/build/three.module.js');
const { LENGTHS: l, RADIUS, bones, fold } = await import(R + 'arm.ts');
const { gap, CACTUS, WALL } = await import(R + 'things.ts');
const { plan, pace, spot } = await import(R + 'plan.ts');
const { BLOCK, TRAY } = await import(R + 'bench.ts');
const { DEFAULTS, SETUPS, around, thingsOf } = await import(R + 'settings.ts');
const { dice } = await import(R + 'random.ts');
mkdirSync(OUT, { recursive: true });

const INK = 'var(--color-ink)', SOFT = 'var(--color-stone)', RULE = 'var(--color-stone-light)', ACCENT = 'var(--color-accent-hover)', PAPER = 'var(--color-cream)', FILL = 'var(--color-cream-dark)';
type P = [number, number];
const n = (x: number) => String(+x.toFixed(1));
const line = (a: P, b: P, o = '') => `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" ${o}/>`;
const path = (ps: P[], o = '') => `<path d="M${ps.map((p) => `${n(p[0])} ${n(p[1])}`).join('L')}" fill="none" stroke-linejoin="round" stroke-linecap="round" ${o}/>`;
const dot = (p: P, r: number, o = '') => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(r)}" ${o}/>`;
const text = (p: P, t: string, o = '') => `<text x="${n(p[0])}" y="${n(p[1])}" ${o}>${t}</text>`;
const cross = (p: P, r = 6) => `<path d="M${n(p[0] - r)} ${n(p[1] - r)}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
/** An arc around c from angle a to b (degrees, counter-clockwise, 0 to the right). */
const arc = (c: P, r: number, a: number, b: number, o = '') => {
	const at = (d: number): P => [c[0] + r * Math.cos((d * Math.PI) / 180), c[1] - r * Math.sin((d * Math.PI) / 180)];
	const [s, e] = [at(a), at(b)];
	return `<path d="M${n(s[0])} ${n(s[1])}A${n(r)} ${n(r)} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 0 : 1} ${n(e[0])} ${n(e[1])}" fill="none" ${o}/>`;
};
const save = (name: string, w: number, h: number, body: string[]) =>
	writeFileSync(
		`${OUT}${name}.svg`,
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-size="14" fill="${INK}">\n\t<g paint-order="stroke" stroke-linejoin="round">\n\t\t${body.join('\n\t\t')}\n\t</g>\n</svg>\n`
	);
const HALO = `stroke="${PAPER}" stroke-width="5"`;
const mid = `text-anchor="middle"`;
const end = `text-anchor="end"`;

// ---- the worked example: the block of the default mat
const at = around(-38, 0.43, BLOCK / 2);
const arm = bones((-38 * Math.PI) / 180, 0.43, BLOCK / 2, l)!;
const flat = (p: any): P => [Math.hypot(p.x, p.z), p.y];
const [q2, q3] = fold(0.43, BLOCK / 2 + l.tool - l.shoulder, l)!.map((a: number) => (a * 180) / Math.PI);

// 1. the arm from the side
{
	const k = 560, ox = 62, oy = 300;
	const to = ([x, y]: P): P => [ox + x * k, oy - y * k];
	const [S, E, W, T] = [arm.shoulder, arm.elbow, arm.wrist, arm.tip].map((p) => to(flat(p)));
	const B = to([0, 0]);
	const limb = `stroke="${RULE}" stroke-width="22" stroke-linecap="round"`;
	const num = (p: P, t: string) => dot(p, 10.5, `fill="${PAPER}" stroke="${INK}" stroke-width="1.8"`) + text([p[0], p[1] + 4.8], t, `${mid} font-weight="600" font-size="13"`);
	const between = (a: P, b: P, t = 0.5): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
	save('arm', 380, 322, [
		line([10, oy], [370, oy], `stroke="${SOFT}" stroke-width="1.5"`),
		line(B, [S[0], S[1] - 1], limb.replace('round', 'butt')), line(S, E, limb), line(E, W, limb), line(W, T, limb.replace('22', '16')),
		`<rect x="${n(T[0] - (BLOCK / 2) * k)}" y="${n(T[1] - (BLOCK / 2) * k)}" width="${n(BLOCK * k)}" height="${n(BLOCK * k)}" rx="4" fill="${SOFT}"/>`,
		line(B, S, `stroke="${INK}" stroke-width="1.5"`), line(S, E, `stroke="${INK}" stroke-width="1.5"`), line(E, W, `stroke="${INK}" stroke-width="1.5"`), line(W, T, `stroke="${INK}" stroke-width="1.5"`),
		text([B[0] + 20, B[1] - 16], '20 cm', HALO),
		text([between(S, E)[0] - 18, between(S, E)[1] - 8], '34 cm', `${end} ${HALO}`),
		text([between(E, W)[0] + 22, between(E, W)[1] - 6], '30 cm', HALO),
		text([between(W, T, 0.5)[0] + 18, between(W, T, 0.5)[1] + 5], '20 cm', HALO),
		num(between(B, S, 0.42), '1'), num(S, '2'), num(E, '3'), num(between(E, W, 0.56), '4'), num(W, '5'), num(between(W, T, 0.42), '6')
	]);
}

// 2a. from above: the base
{
	const k = 560, o: P = [46, 56];
	const to = (p: any): P => [o[0] + p.x * k, o[1] + p.z * k];
	const b = to(at);
	const m: P = [(o[0] + b[0]) / 2, (o[1] + b[1]) / 2];
	save('base', 340, 260, [
		line(o, [320, o[1]], `stroke="${SOFT}" stroke-width="1.5" stroke-dasharray="4 5"`),
		text([320, o[1] - 10], 'straight to the right, 0°', `${end} fill="${SOFT}"`),
		arc(o, 84, 0, -38, `stroke="${ACCENT}" stroke-width="2.5"`),
		text([o[0] + 94, o[1] + 34], '38°', `font-weight="600" ${HALO}`),
		line(o, b, `stroke="${INK}" stroke-width="2"`),
		text([m[0] - 10, m[1] + 24], '43 cm', `${end} ${HALO}`),
		dot(o, 22, `fill="${RULE}"`), dot(o, 3.5, `fill="${INK}"`),
		`<rect x="${n(b[0] - 14)}" y="${n(b[1] - 14)}" width="28" height="28" rx="4" fill="${SOFT}" transform="rotate(-20 ${n(b[0])} ${n(b[1])})"/>`,
		text([b[0] + 22, b[1] + 5], 'block', '')
	]);
}

// 2b. from the side: the triangle
{
	const k = 560, ox = 44, oy = 292;
	const to = ([x, y]: P): P => [ox + x * k, oy - (y - 0.06) * k];
	const [S, E, W, T] = [arm.shoulder, arm.elbow, arm.wrist, arm.tip].map((p) => to(flat(p)));
	const up: P = [S[0], S[1] - 120];
	const at2 = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
	const dir = (a: P, b: P) => (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI;
	save('triangle', 340, 260, [
		`<path d="M${[S, E, W].map((p) => `${n(p[0])} ${n(p[1])}`).join('L')}Z" fill="${FILL}"/>`,
		line(S, up, `stroke="${SOFT}" stroke-width="1.5" stroke-dasharray="4 5"`),
		text([up[0], up[1] - 8], 'up', `${mid} fill="${SOFT}"`),
		line(S, W, `stroke="${ACCENT}" stroke-width="2.5"`),
		line(S, E, `stroke="${INK}" stroke-width="2.5"`), line(E, W, `stroke="${INK}" stroke-width="2.5"`),
		arc(S, 46, 90, 90 - q2, `stroke="${ACCENT}" stroke-width="2.5"`),
		text([S[0] + 15, S[1] - 58], `${q2.toFixed(1)}°`, `font-weight="600" ${HALO}`),
		arc(E, 30, dir(E, S), dir(E, W) , `stroke="${ACCENT}" stroke-width="2.5"`),
		text([E[0] - 2, E[1] + 54], `${(180 - q3).toFixed(1)}°`, `${mid} font-weight="600" stroke="${FILL}" stroke-width="5"`),
		dot(S, 5), dot(E, 5), dot(W, 5),
		text([at2(S, E, 0.62)[0] - 12, at2(S, E, 0.62)[1] - 8], '34 cm', `${end} ${HALO}`),
		text([at2(E, W, 0.5)[0] + 12, at2(E, W, 0.5)[1] - 2], '30 cm', HALO),
		text([at2(S, W, 0.5)[0], at2(S, W, 0.5)[1] + 22], `${(Math.hypot(0.43, BLOCK / 2) * 100).toFixed(1)} cm`, mid),
		text([S[0], S[1] + 22], 'shoulder', `${mid}`),
		text([E[0] + 4, E[1] - 14], 'elbow', mid),
		text([W[0] + 4, W[1] + 22], 'wrist', mid)
	]);
}

// ---- the blocked route, exactly as the arm meets it on the default mat
const things = thingsOf(SETUPS[1]);
const tray = { at: new Vector3(TRAY.at.x, TRAY.floor + BLOCK / 2 + 0.003, TRAY.at.z), yaw: 0 };
const from = { at, yaw: 0.35 };
const joints = [(-38 * Math.PI) / 180, 0, 0, 0, 0, 0];
const rules = { find: 'set', tries: 12, clear: DEFAULTS.clear, smooth: DEFAULTS.smooth };
const go = (t: any[], r: any, seed = 1) => plan(from, tray, joints as any, l, t, true, { ...rules, ...r }, dice(seed));
const main = go(things, {});
const hit = spot(main.straight, main.verdict.at).at;
const there = bones(Math.atan2(-hit.z, hit.x), Math.hypot(hit.x, hit.z), hit.y, l)!;
const low = there.tip.clone().setY(there.tip.y - 0.03);
const foot = things[0].at.clone(), top = foot.clone().setY(CACTUS.height);

// 3a. three sticks and a fourth, seen at a slant (a parallel projection, so a round stick stays a thick line)
{
	const k = 400, turn = (-24 * Math.PI) / 180, tilt = (32 * Math.PI) / 180;
	const to = (p: any): P => {
		const x = p.x * Math.cos(turn) - p.z * Math.sin(turn);
		const d = p.x * Math.sin(turn) + p.z * Math.cos(turn);
		return [118 + x * k, 172 - (p.y * Math.cos(tilt) - d * Math.sin(tilt)) * k];
	};
	const stick = (a: any, b: any, r: number) => line(to(a), to(b), `stroke="${RULE}" stroke-width="${n(2 * r * k)}" stroke-linecap="round" opacity="0.75"`);
	const bone = (a: any, b: any) => line(to(a), to(b), `stroke="${INK}" stroke-width="1.8"`) + dot(to(a), 3.2) + dot(to(b), 3.2);
	// the nearest points of hand and cactus: both stand upright, so any height they share will do
	const y = 0.2;
	const [a, b] = [there.tip.clone().setY(y), foot.clone().setY(y)];
	save('sticks', 340, 300, [
		stick(there.shoulder, there.elbow, RADIUS.upper), stick(there.elbow, there.wrist, RADIUS.fore),
		stick(there.wrist, low, RADIUS.tool), stick(foot, top, CACTUS.radius),
		bone(there.shoulder, there.elbow), bone(there.elbow, there.wrist), bone(there.wrist, low), bone(foot, top),
		line(to(a), to(b), `stroke="${ACCENT}" stroke-width="3"`), dot(to(a), 4.5, `fill="${ACCENT}"`), dot(to(b), 4.5, `fill="${ACCENT}"`),
		text([to(foot)[0] - 32, to(foot)[1] + 4], 'cactus', `${end} ${HALO}`),
		text([(to(there.shoulder)[0] + to(there.elbow)[0]) / 2 - 24, (to(there.shoulder)[1] + to(there.elbow)[1]) / 2], 'upper arm', `${end} ${HALO}`),
		text([(to(there.elbow)[0] + to(there.wrist)[0]) / 2 + 24, (to(there.elbow)[1] + to(there.wrist)[1]) / 2 - 6], 'forearm', HALO),
		text([to(low)[0] + 34, to(low)[1] + 6], 'hand', HALO)
	]);
	console.log('gap hand-cactus', gap(there.wrist, low, foot, top), 'sideways', a.distanceTo(b));
}

// 3b. the same moment from above
{
	const k = 1080;
	const g = gap(there.wrist, low, foot, top);
	const left: P = [96, 120], right: P = [left[0] + g * k, 120];
	const [rc, rt] = [CACTUS.radius * k, RADIUS.tool * k];
	const y = 226;
	const tick = (x: number) => line([x, y - 5], [x, y + 5], `stroke="${INK}" stroke-width="1.5"`);
	save('gap', 340, 300, [
		dot(left, rc, `fill="${RULE}"`), dot(right, rt, `fill="${RULE}"`),
		line(left, right, `stroke="${ACCENT}" stroke-width="3"`), dot(left, 4.5, `fill="${ACCENT}"`), dot(right, 4.5, `fill="${ACCENT}"`),
		text([left[0], left[1] - 14], 'cactus', mid), text([right[0], right[1] - 14], 'hand', mid),
		line([left[0], y], [right[0], y], `stroke="${INK}" stroke-width="1.5"`), ...[left[0], left[0] + rc, right[0] - rt, right[0]].map(tick),
		text([left[0] + rc / 2, y + 22], '6.2', mid), text([right[0] - rt / 2, y + 22], '6.8', mid),
		text([left[0] + rc + (g * k - rc - rt) / 2, y - 14], `${((g - CACTUS.radius - RADIUS.tool) * 100).toFixed(1)} cm`, `${mid} font-weight="600"`),
		text([(left[0] + right[0]) / 2, y + 48], `${(g * 100).toFixed(1)} cm from middle to middle`, `${mid} fill="${SOFT}"`)
	]);
}

// ---- mats from above
const map = (k: number, ox: number, oy: number) => (p: any): P => [ox + p.x * k, oy + p.z * k];
const mat = (to: (p: any) => P, k: number, t: any[]) => [
	dot(to({ x: 0, z: 0 }), 0.07 * k, `fill="${RULE}"`),
	`<rect x="${n(to(TRAY.at)[0] - TRAY.half * k)}" y="${n(to(TRAY.at)[1] - TRAY.half * k)}" width="${n(2 * TRAY.half * k)}" height="${n(2 * TRAY.half * k)}" rx="5" fill="none" stroke="${SOFT}" stroke-width="1.5"/>`,
	...t.map((x) =>
		x.kind === 'cactus'
			? dot(to(x.at), CACTUS.radius * k, `fill="${FILL}" stroke="${SOFT}" stroke-width="1.5"`)
			: `<rect x="${n(-(WALL.long / 2) * k)}" y="${n(-(WALL.thick / 2) * k)}" width="${n(WALL.long * k)}" height="${n(WALL.thick * k)}" fill="${FILL}" stroke="${SOFT}" stroke-width="1.5" transform="translate(${n(to(x.at)[0])} ${n(to(x.at)[1])}) rotate(${n((-x.yaw * 180) / Math.PI)})"/>`
	)
];
const block = (to: (p: any) => P, k: number) => `<rect x="${n(to(at)[0] - (BLOCK / 2) * k)}" y="${n(to(at)[1] - (BLOCK / 2) * k)}" width="${n(BLOCK * k)}" height="${n(BLOCK * k)}" rx="3" fill="${INK}"/>`;
const thin = (ps: any[], step = 2) => ps.filter((_, i) => i % step === 0 || i === ps.length - 1);

// 4. the list
{
	const k = 350, to = map(k, 190, 166);
	// asked to keep half a metre away, and with something behind the arm too, nothing passes: so it
	// shows every route it has (the one behind is only for this and isn't drawn)
	const all = go([...things, { kind: 'cactus', at: around(90, 0.36), yaw: 0 }], { clear: 0.5 }).tried.map((t: any) => t.way);
	console.log('list', all.map((w: any) => `${w.by} ${w.length.toFixed(2)}`));
	save('routes', 380, 402, [
		...mat(to, k, things),
		...all.slice(1).map((w: any) => path(thin(w.points).map(to), `stroke="${SOFT}" stroke-width="1.2"`)),
		path(thin(main.straight.points).map(to), `stroke="${INK}" stroke-width="2.2" stroke-dasharray="1 6"`),
		path(thin(main.way.points).map(to), `stroke="${ACCENT}" stroke-width="3.5"`),
		block(to, k), cross(to(hit)),
		text([to(things[0].at)[0], to(things[0].at)[1] + 5], 'cactus', `${mid} font-size="13"`),
		text([to({ x: 0, z: 0 })[0], to({ x: 0, z: 0 })[1] + 5], 'arm', `${mid} font-size="13"`),
		text([to(TRAY.at)[0], to(TRAY.at)[1] + 54], 'tray', mid), text([to(at)[0] + 18, to(at)[1] + 8], 'block', ''),
		text([190, 166 - 0.372 * k + 5], 'round the back', `${mid} font-size="13" fill="${SOFT}"`),
		text([190, 166 + 0.64 * k], 'further out', `${mid} fill="${SOFT}" ${HALO}`)
	]);
}

// 5. the free search in the tight corner: one look, its two trees, and what is made of them
{
	const t = thingsOf(SETUPS[4]);
	let seed = 0, tries = 0, raw: any, done: any;
	// a seed whose first find takes a typical number of branches and needs no turn round the back
	for (seed = 1; seed < 400; seed++) {
		tries = 0;
		for (let m = 20; m <= 200; m += 1) { const p = go(t, { find: 'free', tries: m, smooth: 0 }, seed); if (p.way) { tries = m; raw = p; break; } }
		if (tries < 60 || tries > 130) continue;
		done = go(t, { find: 'free', tries, smooth: 3 }, seed);
		if (done.way && raw.way.length > done.way.length * 1.35) break;
	}
	console.log('free search: seed', seed, 'branches tried', tries, 'grown', raw.branches.length / 6, 'raw', raw.way.length.toFixed(2), 'done', done.way.length.toFixed(2), 'straight ok', raw.verdict.ok);
	const k = 290, to = map(k, 170, 150);
	// which tree a branch belongs to: the one it hangs on
	const key = (b: number[]) => b.map((x) => x.toFixed(6)).join();
	const mine = new Set<string>();
	const B: number[][] = [];
	for (let i = 0; i < raw.branches.length; i += 6) B.push(raw.branches.slice(i, i + 6));
	const start = new Vector3(at.x, 0.1, at.z);
	mine.add(key(start.toArray()));
	for (let again = true; again; ) { again = false; for (const b of B) if (mine.has(key(b.slice(0, 3))) && !mine.has(key(b.slice(3)))) { mine.add(key(b.slice(3))); again = true; } }
	const a = B.filter((b) => mine.has(key(b.slice(0, 3)))), z = B.filter((b) => !mine.has(key(b.slice(0, 3))));
	console.log('from the block', a.length, 'from the tray', z.length);
	const tree = (bs: number[][], o: string) => `<path d="${bs.map((b) => { const [p, q] = [to({ x: b[0], z: b[2] }), to({ x: b[3], z: b[5] })]; return `M${n(p[0])} ${n(p[1])}L${n(q[0])} ${n(q[1])}`; }).join('')}" fill="none" stroke-linecap="round" ${o}/>`;
	save('trees', 340, 300, [...mat(to, k, t), tree(z, `stroke="${SOFT}" stroke-width="1.6"`), tree(a, `stroke="${ACCENT}" stroke-width="1.6"`), block(to, k),
		text([to(at)[0] + 14, to(at)[1] + 5], 'block', ''), text([8, 178], 'tray', ''), text([170, 154], 'arm', `${mid} font-size="12"`)]);
	save('tight', 340, 300, [...mat(to, k, t), path(thin(raw.way.points).map(to), `stroke="${SOFT}" stroke-width="1.8"`), path(thin(done.way.points).map(to), `stroke="${ACCENT}" stroke-width="3.5"`), block(to, k)]);
}

// 6. the ironing: the first corner of the straight way, rolled out flat
{
	const k = 1500, ox = 30, oy = 290;
	const roll = (smooth: number) => {
		const w = go([], { smooth }).straight;
		let x = 0;
		return w.points.map((p: any, i: number): P => { if (i) x += Math.hypot(p.x - w.points[i - 1].x, p.z - w.points[i - 1].z); return [x, p.y]; }).filter(([x]: P) => x < 0.2);
	};
	const to = ([x, y]: P): P => [ox + x * k, oy - y * k];
	const [zero, one, three] = [0, 1, 3].map((s) => roll(s).map(to));
	save('iron', 340, 300, [
		path(zero, `stroke="${RULE}" stroke-width="1.5"`), ...zero.map((p: P) => dot(p, 3, `fill="${SOFT}"`)),
		path(one, `stroke="${SOFT}" stroke-width="1.8"`),
		path(three, `stroke="${ACCENT}" stroke-width="3"`), ...three.map((p: P) => dot(p, 3.6, `fill="${ACCENT}"`)),
		...([['as found', SOFT, 1.5], ['averaged once', SOFT, 1.8], ['three times', ACCENT, 3]] as const).flatMap(([t, c, w], i) => [
			line([176, 130 + i * 28], [206, 130 + i * 28], `stroke="${c}" stroke-width="${w}"`), ...(i !== 1 ? [dot([191, 130 + i * 28], i ? 3.6 : 3, `fill="${c}"`)] : []), text([216, 135 + i * 28], t)
		]),
		text([zero[0][0] + 16, oy - 0.028 * k], 'straight up from the block', `fill="${SOFT}"`)
	]);
}

// 7. the speed along the way it takes
{
	const w = main.way, v: number[] = pace(w, DEFAULTS.speed, DEFAULTS.gain);
	const W = 400, x0 = 44, x1 = 384, y0 = 190, y1 = 30;
	const to = (s: number, u: number): P => [x0 + (s / w.length) * (x1 - x0), y0 - (u / 0.45) * (y0 - y1)];
	const grid = [0.2, 0.4].map((u) => line(to(0, u), to(w.length, u), `stroke="${RULE}" stroke-width="1"`) + text([x0 - 8, to(0, u)[1] + 5], u.toFixed(1), `${end} fill="${SOFT}"`));
	save('speed', W, 236, [
		...grid, line([x0, y0], [x1, y0], `stroke="${SOFT}" stroke-width="1.5"`), text([x0 - 8, y0 + 5], '0', `${end} fill="${SOFT}"`),
		path(v.map((u, i) => to(w.along[i], u)), `stroke="${ACCENT}" stroke-width="2.5"`),
		text([x0, 16], 'metres per second', `fill="${SOFT}"`),
		...[0, 0.5, 1].map((s) => text([to(s, 0)[0], y0 + 22], `${s * 100}`, `${mid} fill="${SOFT}"`)),
		text([(to(0.75, 0)[0]), y0 + 22], 'cm along the way', `${mid} fill="${SOFT}"`),
		text([to(0.5, 0.3)[0], to(0, 0.27)[1]], 'slower in both bends', `${mid}`),
		...[0.13, 0.9].map((s) => line([to(0.5, 0)[0] + (s < 0.5 ? -76 : 76), to(0, 0.28)[1]], to(s + (s < 0.5 ? 0.025 : -0.025), 0.305), `stroke="${SOFT}" stroke-width="1.2"`))
	]);
	const bend = v.map((u, i) => [w.along[i], u]).filter(([s, u]) => s > 0.06 && s < w.length - 0.06 && u < 0.419);
	const full = v.findIndex((u) => u >= DEFAULTS.speed - 1e-6);
	console.log('full speed from', w.along[full], 'until', w.along[v.findLastIndex((u) => u >= DEFAULTS.speed - 1e-6)]);
	console.log('slower in bends', bend.slice(0, 1), bend.slice(-1), 'least', Math.min(...bend.map((b) => b[1])), 'secs', w.along.slice(1).reduce((t: number, s: number, i: number) => t + (2 * (s - w.along[i])) / (v[i] + v[i + 1]), 0));
}

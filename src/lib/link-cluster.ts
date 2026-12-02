// Lays out links as a cluster of round bubbles, worked out once at build time:
// each bubble just holds its title, links of a topic gather around one spot, and
// no two bubbles overlap. A few links need no force library, so the relaxation
// is written out here; it is seeded, so every daily rebuild draws the same cluster.

export interface ClusterInput {
	id: string;
	title: string;
	topic: string;
}

export interface Bubble {
	id: string;
	/** Centre and radius, in the layout's own pixels */
	x: number;
	y: number;
	r: number;
	/** The title's size, in the layout's own pixels */
	fontSize: number;
}

export interface ClusterLayout {
	width: number;
	height: number;
	bubbles: Bubble[];
}

// A stable number in [0, 1) from a text (FNV-1a)
function seeded(text: string): number {
	let hash = 2166136261;
	for (const char of text) {
		hash ^= char.charCodeAt(0);
		hash = Math.imul(hash, 16777619);
	}
	return (hash >>> 0) / 2 ** 32;
}

const GAP = 5;

/**
 * A cluster shaped for its size class: wide for a desktop column, tall for a phone.
 * The layout is drawn at a fixed width and scaled to the page, never re-run in the browser.
 */
export function layoutCluster(items: ClusterInput[], size: 'compact' | 'regular'): ClusterLayout {
	const compact = size === 'compact';
	const topics = [...new Set(items.map((item) => item.topic))];
	const radius = (title: string) => (24 + 8.5 * Math.sqrt(title.length)) * (compact ? 0.82 : 1);

	// Topics sit around an ellipse: wider than tall on a desktop, taller than wide on
	// a phone, and only as big as the bubbles need, so a few links still touch
	const reach = topics.length === 1 ? 0 : Math.sqrt(items.reduce((sum, item) => sum + radius(item.title) ** 2, 0));
	const centres = new Map(
		topics.map((topic, index) => {
			const angle = (index / topics.length) * Math.PI * 2 + 0.6;
			const [rx, ry] = compact ? [0.3, 0.8] : [0.9, 0.35];
			return [topic, { x: Math.cos(angle) * rx * reach, y: Math.sin(angle) * ry * reach }];
		})
	);

	const nodes = items.map((item) => {
		const centre = centres.get(item.topic)!;
		const r = radius(item.title);
		return {
			id: item.id,
			r,
			target: centre,
			x: centre.x + (seeded(`${item.id}:x`) - 0.5) * 60,
			y: centre.y + (seeded(`${item.id}:y`) - 0.5) * 60,
		};
	});

	for (let step = 0; step < 300; step++) {
		// Each bubble drifts to its topic, and the topics a little to the middle
		for (const node of nodes) {
			node.x += (node.target.x - node.x) * 0.06 - node.x * 0.01;
			node.y += (node.target.y - node.y) * 0.06 - node.y * 0.01;
		}
		// Then every pair that overlaps is pushed apart, half each way
		for (let pass = 0; pass < 3; pass++) {
			for (let i = 0; i < nodes.length; i++) {
				for (let j = i + 1; j < nodes.length; j++) {
					const a = nodes[i];
					const b = nodes[j];
					const dx = b.x - a.x;
					const dy = b.y - a.y;
					const distance = Math.hypot(dx, dy) || 0.01;
					const overlap = a.r + b.r + GAP - distance;
					if (overlap <= 0) continue;
					const push = overlap / 2 / distance;
					a.x -= dx * push;
					a.y -= dy * push;
					b.x += dx * push;
					b.y += dy * push;
				}
			}
		}
	}

	const left = Math.min(...nodes.map((node) => node.x - node.r));
	const top = Math.min(...nodes.map((node) => node.y - node.r));
	const right = Math.max(...nodes.map((node) => node.x + node.r));
	const bottom = Math.max(...nodes.map((node) => node.y + node.r));

	return {
		width: right - left,
		height: bottom - top,
		bubbles: nodes.map((node) => ({
			id: node.id,
			x: node.x - left,
			y: node.y - top,
			r: node.r,
			fontSize: Math.max(11.5, Math.min(15, node.r * 0.27)),
		})),
	};
}

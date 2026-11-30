import { getCollection, type CollectionEntry } from 'astro:content';
import { postStatus } from './blog';

type Project = CollectionEntry<'projects'>;
type Post = CollectionEntry<'blog'>;

/** A project's place on the projects page. Every project lives there; none has a page of its own. */
export function getProjectUrl(id: string): string {
	return `/projects/#${id}`;
}

/** A project with the published posts that name it, newest first. */
export interface ProjectRecord {
	project: Project;
	posts: Post[];
}

/**
 * Every project with its posts. The project with the newest post comes first;
 * projects without a post follow, by name.
 */
export async function getProjectRecords(): Promise<ProjectRecord[]> {
	const projects = await getCollection('projects');
	// A draft or a scheduled post stays off the page, as on the Writing page
	const posts = (
		await getCollection('blog', ({ data }) => data.project && postStatus(data) === 'published')
	).sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

	// A typo in a post's `project` would drop the post from every entry without a word
	const known = new Set(projects.map((project) => project.id));
	for (const post of posts) {
		if (!known.has(post.data.project!.id)) {
			throw new Error(
				`Post "${post.id}" names the project "${post.data.project!.id}", which has no file in src/content/projects.`
			);
		}
	}

	return projects
		.map((project) => ({
			project,
			posts: posts.filter((post) => post.data.project!.id === project.id),
		}))
		.sort((a, b) => {
			const newest = (record: ProjectRecord) => record.posts[0]?.data.pubDate.valueOf() ?? -Infinity;
			return newest(b) - newest(a) || a.project.data.title.localeCompare(b.project.data.title);
		});
}

/** A link of a project, as the page shows it. */
export interface ProjectLink {
	label: string;
	href: string;
}

// Package registries: the package's page, and where its current version can be asked
const REGISTRIES = {
	npm: {
		label: 'npm',
		page: (name: string) => `https://www.npmjs.com/package/${name}`,
		latest: (name: string) => `https://registry.npmjs.org/${name}/latest`,
		version: (body: any): unknown => body?.version,
	},
	pypi: {
		label: 'PyPI',
		page: (name: string) => `https://pypi.org/project/${name}/`,
		latest: (name: string) => `https://pypi.org/pypi/${name}/json`,
		version: (body: any): unknown => body?.info?.version,
	},
} as const;

const asked = new Map<string, Promise<string | undefined>>();

/**
 * The version a registry serves today, asked once per build. The site is
 * rebuilt daily, so the number follows a release without anyone typing it.
 * No answer (offline, registry down, not published) means no number, never a failed build.
 */
function latestVersion(registry: keyof typeof REGISTRIES, name: string): Promise<string | undefined> {
	const url = REGISTRIES[registry].latest(name);
	if (!asked.has(url)) {
		asked.set(
			url,
			fetch(url, { signal: AbortSignal.timeout(5000) })
				.then(async (response) => {
					if (!response.ok) throw new Error(`${response.status}`);
					const version = REGISTRIES[registry].version(await response.json());
					return typeof version === 'string' ? version : undefined;
				})
				.catch((error) => {
					console.warn(`[projects] No version for ${name} from ${registry} (${error.message}).`);
					return undefined;
				})
		);
	}
	return asked.get(url)!;
}

/**
 * A project's links in the order a visitor needs them: try it, read about it,
 * read its code, install it. A package link carries its current version.
 */
export async function getProjectLinks(links: Project['data']['links']): Promise<ProjectLink[]> {
	const out: ProjectLink[] = [];
	if (links.demo) out.push({ label: 'Demo', href: links.demo });
	if (links.website) out.push({ label: 'Website', href: links.website });
	if (links.docs) out.push({ label: 'Docs', href: links.docs });
	if (links.github) out.push({ label: 'GitHub', href: links.github });
	for (const registry of ['npm', 'pypi'] as const) {
		const name = links[registry];
		if (!name) continue;
		const { label, page } = REGISTRIES[registry];
		const version = await latestVersion(registry, name);
		out.push({ label: version ? `${label} ${version}` : label, href: page(name) });
	}
	return out;
}

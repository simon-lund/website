import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
	loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			description: z.string(),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			heroImage: z.optional(image()),
			draft: z.boolean().default(false),
			tags: z.array(z.string()).optional(),
			// The project this post is about (a file name in `projects`). The one
			// place the two are tied: the post links to the entry, the entry lists the post.
			project: reference('projects').optional(),
		}),
});

/**
 * One file per project: its record, changed in place as the project moves on.
 * Posts stay dated notes and name their project themselves (`project` above),
 * so an entry never lists its posts.
 */
const projects = defineCollection({
	loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			// One line on what it is
			description: z.string(),
			// How far along it is, in a few words ("Early development"). Left out when nothing is claimed.
			state: z.string().optional(),
			links: z
				.object({
					demo: z.string().url().optional(),
					website: z.string().url().optional(),
					docs: z.string().url().optional(),
					github: z.string().url().optional(),
					// Package names, not addresses: the page builds the link and asks
					// the registry for the current version
					npm: z.string().optional(),
					pypi: z.string().optional(),
				})
				.refine((links) => Object.values(links).some(Boolean), {
					message: 'A project needs at least one link.',
				}),
			picture: z.object({ src: image(), alt: z.string() }).optional(),
		}),
});

const links = defineCollection({
	loader: glob({ base: './src/content/links', pattern: '**/*.md' }),
	schema: z.object({
		title: z.string(),
		url: z.string().url(),
		comment: z.string(),
		pubDate: z.coerce.date(),
		tags: z.array(z.string()).optional(),
	}),
});

export const collections = { blog, projects, links };

---
title: 'svelte-board: a kanban board for Svelte'
description: 'A small kanban library for Svelte 5. Cards move by mouse, by touch or with the keys, with undo. It provides the board and the logic; you build the controls in your own design, or adapt the demo.'
pubDate: 'Dec 4 2026'
tags: ['Web', 'AI']
project: svelte-board
---

[Demo](https://docs.klementine.net/svelte-board/demo/) · [GitHub](https://github.com/klementine-net/svelte-board) · [Docs](https://docs.klementine.net/svelte-board/) · [npm](https://www.npmjs.com/package/@klementine/svelte-board)

![The svelte-board demo: a folded Later pill and three columns, To do, Doing and Done. A card is being dragged from To do into Done; a line shows where it would land, and its column is ringed](../../assets/projects/svelte-board/board.png)

After [svelte-draw](/blog/1pjm8rx/svelte-draw-an-infinite-canvas-for-svelte) and svelte-sheet, this is the third library I pulled out of an app I'm building: a kanban board.

It has the same architecture as the other two, TanStack style: a core in plain TypeScript that knows no framework, and a thin Svelte part on top. Columns and cards are plain records in a store, and the editor has a method for everything a person does on a board.

The part I like most: a mouse, a finger and the arrow keys all move a card through the same four methods, `pickUp`, `carryTo`, `drop` and `cancel`. So moving a card with the keyboard is as complete as dragging it, and the tests move cards without a browser. Nothing is written until the drop, and a drop is one undo step.

The board knows nothing about limits. Your app says no at the drop, and the card stays where it was:

```ts
const editor = new Editor({
	allow: (card, to, editor) =>
		to.column !== 'column:doing' || editor.board.cards('column:doing').length < 3
});
```

This is early development, all written with AI: I used Claude to write it. It is tested in Node and in Chrome and nowhere else. I haven't tried it on a real phone or with a screen reader yet. A board is columns and cards; there are no groups inside a column, and no layout of its own for a phone.

The records live in svelte-draw's store, so the two install together:

```sh
npm install @klementine/svelte-board @klementine/svelte-draw
```

If it breaks, [tell me where](https://github.com/klementine-net/svelte-board/issues/new).

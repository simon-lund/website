---
title: 'svelte-sheet: a spreadsheet for Svelte'
description: 'A tiny spreadsheet library for Svelte 5, with formulas, undo and files. It provides the grid and the logic; you build the toolbar in your own design, or adapt the demo.'
pubDate: 'Nov 30 2026'
tags: ['Web', 'AI']
project: svelte-sheet
---

[Demo](https://docs.klementine.net/svelte-sheet/demo/) · [GitHub](https://github.com/klementine-net/svelte-sheet) · [Docs](https://docs.klementine.net/svelte-sheet/)

![The svelte-sheet demo: a sheet of items with units, prices, totals and shares worked out by formulas. The total is selected and the formula bar shows its formula, =SUM(D2:D5), under a toolbar with undo and redo, bold and italic, alignment, a number format and a File menu](../../assets/blog/svelte-sheet/sheet.png)

A couple of days ago I posted about [svelte-draw](/blog/1pjm8rx/svelte-draw-an-infinite-canvas-for-svelte). Today I want to share another library I pulled out of an app I'm building.

Good sheet libraries exist, like Univer, Handsontable and Jspreadsheet, but none of them ships a Svelte component. The Svelte data grids I found (RevoGrid, SvGrid) keep their formula engine in a paid edition. So I built one myself, on the same architecture as svelte-draw, TanStack style: a core in plain TypeScript that knows no framework, and a thin Svelte part on top.

It is not meant for huge workbooks: a sheet holds 1,000 rows by 52 columns. For more than that, look at Univer or IronCalc.

This is [early development](https://github.com/klementine-net/svelte-sheet/blob/main/FEATURES.md), all written with AI: I used Claude to write it from scratch, with Google Sheets as the reference for how a formula behaves. I wanted to share the progress even though the docs aren't finished (also written with AI, and I'm not done reviewing them).

The cells live in svelte-draw's store, so the two install together:

```sh
npm install @klementine/svelte-sheet @klementine/svelte-draw
```

[Type a formula](https://docs.klementine.net/svelte-sheet/demo/). If it breaks, [tell me where](https://github.com/klementine-net/svelte-sheet/issues/new).

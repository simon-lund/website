---
title: 'Say cheese: a moon for every number'
description: 'My camera app needed a moon with bites taken out of it. The bites drawn by hand made a neat triangle, so now some maths throws the craters and I only pick.'
pubDate: 'Dec 03 2026'
tags: ['Design', 'Web']
---

[GitHub](https://github.com/simon-lund/moon-generator)

I'm building a camera app called Moonshot, and its icon is a yellow moon. It has a glow, a shaded side, craters, and little bites out of its outline, so it looks a bit like a cheese. I like that, and it's for a camera after all.

Claude drew the first one for me and placed its three bites by hand. It was pretty good, but the bites formed a neat triangle, and I didn't like that.

![Three moons with the gaps between their bites measured. The one placed by hand has gaps of 110, 110 and 140 degrees. Moon 14 has 33, 88 and 239, moon 20 has 33, 42 and 285](../../assets/blog/moon-generator/triangle.png)

So instead of moving bites around, I asked Claude for a generator. A number goes in, a moon comes out. Here it is, with a moon for every number from 1 to 999,999:

<iframe src="/demos/moon-generator.html#76" title="Moon generator: a hundred moons at a time, with the chosen one large and at icon size" loading="lazy" style="width:100%;height:420px;border:1px solid var(--color-stone-light);border-radius:0.6rem;"></iframe>

## How unlikely is a triangle?

The gaps between those three bites were 110°, 110° and 140°. If you drop three points on a circle at random, how often do they come out that even?

The widest gap always has at least a third of the circle, 120°. It stays at 140° or less with a probability of

```
(3 · 140/360 − 1)² = (1/6)² = 1/36
```

Three gaps that add up to 360° are a point in a triangle: each corner is one gap taking everything, and the middle is all three equal. The points where no gap is over 140° form a smaller triangle around that middle. Its sides are a sixth as long, so it has a 36th of the area. A simulation with 400,000 tries agrees.

So the bites that were meant to look random were in the most even 3 % of all the ways they could have fallen. That's a known trap. [Most of us think of randomness as well spaced](https://behavioralscientist.org/yates-expect-unexpected-why-randomness-doesnt-feel-random-sense-patterns/), while real randomness has clumps and wide gaps. On average, the widest of three random gaps takes up 220° of the circle.

That gave the rule against triangles: the widest gap has to be at least half of the outline. With three random points it is three times out of four anyway, so the rule mostly keeps what chance gives you.

## Craters and bites are the same thing

There's no separate method for the bites. A bite is just a crater that landed on the edge. So the generator throws circles at a disc slightly larger than the moon. What lands on the face is a crater, what lands on the outline is a bite.

Throwing evenly at a disc has one catch. If you pick a random angle and a random distance from the middle, the craters crowd in the centre, because a ring twice as far out has twice the area to fill. A square root fixes that:

```js
const d = radius * Math.sqrt(random());
const angle = random() * 2 * Math.PI;
```

## Many small ones, few big ones

The sizes are borrowed from the real Moon. Among its small craters, [the number with a radius larger than r falls with r⁻²](https://arxiv.org/abs/1902.07746): for every four craters larger than some size, only one is larger than twice that size.

To draw sizes like that, you turn the formula around, so that an even random number between 0 and 1 goes in and a radius comes out:

```js
function craterRadius(random, [low, high], slope = 2) {
	const a = low ** -slope;
	const b = high ** -slope;
	return (a - random() * (a - b)) ** (-1 / slope);
}
```

It's an icon, not a map, so the Moon only gets a say here. Six to nine craters are far too few for statistics, and the rules below throw a lot of them away.

## Drawing it with nothing but circles

Every line in the moon is part of a circle: the outline, the bites and the craters. Even the light is a circle, as big as the moon and pushed to the top left, and what it doesn't cover is in the shade. That makes each shape a sentence about circles. The bright part is everything that's *inside the moon and inside the light, but not inside a crater*.

![A moon in four steps: the circles it's made of, the moon without its bites, the lit part without its craters, and the glow around it](../../assets/blog/moon-generator/steps.png)

To get the outline of such a shape, cut every circle where another one crosses it. Then take the middle of each piece and check the sentence: is it inside all the circles I keep, and outside all the ones I cut away? If so, the piece is part of the outline. Join the pieces end to end, and you have a path made of real arcs, which stays sharp at any size and works as an SVG and as an Android icon.

There was a nice bug in there. A check of the finished paths in the browser, 300 moons and almost three million points, found 1,632 points on the wrong side of a line. An SVG arc is written down as its end point and its radius, and the browser works out where the middle must be. For a half circle that's very touchy: round the radius by 0.005, and the middle moves by about 0.2, on a moon that is 50 wide. Drawn in pieces of a third of a turn, the same craters had no wrong points at all.

## Throw, look, throw again

Most throws aren't good icons. So there are a few rules, and when a throw breaks one, the generator throws again:

- Two to four bites, and the widest gap is at least half of the outline.
- The biggest bite is clearly bigger than the smallest, so they don't look like a set.
- One big crater and one big bite, so there's something to see on a home screen.
- Nothing touches. A small crater that touches the shade has the same colour and looks like a bump.

Most of these came from looking at a hundred moons and asking what was wrong with them. The first hundred had bites so small they looked like dirt. The next had the bumps.

The first hundred moons that follow the rules took 11 throws each on average, and the unluckiest took 50. All hundred together take about 20 milliseconds on my laptop. The random numbers start from the moon's own number, so moon 14 is the same moon today, tomorrow and on your computer.

![A hundred generated moons in a ten by ten grid, numbered from 1 to 100](../../assets/blog/moon-generator/hundred.png)

## Which one?

The rules get rid of the bad ones. They can't tell me which one is the best. For that I still have to look.

I picked number 76. It has one big bite that you can still see when the icon is small, and it isn't a triangle.

![Moon 76, large and at two icon sizes, in colour and in the single colour that phones use for themed icons](../../assets/blog/moon-generator/winner.png)

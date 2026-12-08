---
title: 'Drawing fabric with a turtle'
description: 'Python ships with a turtle that draws lines. It is usually used for teaching, but it can also draw patterns for fabric: 49 repeats, from houndstooth and tartan to threads following a flow field.'
pubDate: 'Dec 06 2026'
tags: ['Python', 'Design']
---

[GitHub](https://github.com/simon-lund/turtle-patterns)

Python ships with a turtle. Nobody remembers ordering one. It arrived to teach children programming, and it has been patiently drawing squares ever since. The idea comes from Logo: you tell the turtle to go forward, turn left and put its pen down, and it draws a line behind it.

<video src="/media/turtle-patterns/classroom.mp4" poster="/media/turtle-patterns/classroom.jpg" title="The Python turtle draws a square, then seven more, each turned a little further" controls muted loop playsinline preload="metadata" style="display:block;width:100%;max-width:520px;margin:1.5em auto;border:1px solid var(--color-stone-light);border-radius:0.6rem;"></video>

But beyond that, you can also do really cool things with the turtle, like creating patterns for fabric. That was my idea, and I built it with AI: 49 tiles made to repeat across cloth, from houndstooth and tartan to threads following a flow field.

![Fifteen of the fabric tiles side by side: flowing threads, Truchet ribbons, tumbling blocks, houndstooth, tartan, Voronoi cells and more](../../assets/blog/turtle-patterns/tiles.png)

## A tile only works if its edges meet

Whatever leaves a tile on the right has to come back on the left at the same height, or the seam shows in every repeat. Two things take care of that.

First, every motif's period divides the tile. The threads above follow a flow field made of sines whose wavelengths divide the tile, so the field repeats by construction:

```python
def angle(x, y):
    a, b = 2 * math.pi * x / W, 2 * math.pi * y / H
    v = (math.sin(2 * a) + math.cos(3 * b + 0.5)
         + 0.8 * math.sin(a + 2 * b) + 0.6 * math.cos(3 * a - b + 1.0))
    return v * 1.1
```

Second, the drawing treats the tile as a torus. When a line crosses an edge, the turtle draws up to that edge, lifts its pen, jumps to the opposite edge and carries on. Here is the same tile four times, and you shouldn't be able to find the joins:

![One tile of flowing threads repeated two by two, with no visible seam](../../assets/blog/turtle-patterns/repeat.jpg)

Eight of the 49 don't try. A Penrose medallion or an Apollonian gasket is a self-contained block, so the block repeats and its border shows.

## Rules instead of drawings

Most of the tiles come from a rule, not a drawing. Houndstooth comes out of the 2/2 twill weave rule. Hitomezashi, a Japanese sashiko stitch, comes from two random bit strings, one bit per row and column, and the regions it encloses can always be coloured with two colours. Others are a domino tiling, an Ulam prime spiral, or raindrops running downhill until they converge.

The generated ones are a rule plus a seed, so changing the seed gives a new tile.

## The one gotcha: getting the picture out

The turtle draws into a Tk window, and the way out of a Tk canvas is PostScript, which Ghostscript then turns into a PNG. That export has two quirks. It ignores the background colour, so the background gets painted as a shape. And Tk pads the bounding box by one point on the top and right, so the export moves the lower-left corner onto the origin of a fixed-size page. One point doesn't sound like much, but a tile that has to meet itself has no slack.

Notebooks have no Tk window at all. So the ten notebooks draw with a small stand-in that takes the same commands and shows the drawing inline.

## Printing it

Print-on-demand fabric services take a PNG tile at 150 dpi, so a 1600 px tile prints as a 27 cm repeat. The source is vector, so a larger repeat is just a higher resolution:

```bash
xvfb-run -a python3 fabric_vortices.py --save out/fabric_vortices_3200.png --dpi 288
```

That gives a 3200 px tile and a 54 cm repeat. At 27 cm the thread patterns' lines are about 0.45 mm, the limit of what digital fabric printing resolves on smooth cloth. Order a test swatch first: gold prints as ochre, and every colour comes out a little duller than on screen.

## Try it

The code is MIT-licensed, and the scripts need nothing beyond Python. The ten notebooks build their pattern in steps, with a picture after each one and things to try at the end, and GitHub shows them with their pictures, so you can read them without running anything.

```bash
git clone https://github.com/simon-lund/turtle-patterns
cd turtle-patterns
python3 fabric_current.py
```

Then change `SEED` at the top of the file, and you have a tile nobody has seen.

Or change the seed right here. This runs the same Python files in your browser:

<iframe src="/demos/turtle-patterns.html" title="Turtle patterns: pick a pattern and a seed, and Python draws the tile in the browser" loading="lazy" style="width:100%;height:520px;border:1px solid var(--color-stone-light);border-radius:0.6rem;"></iframe>

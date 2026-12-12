# EVER spatial and motion system

This document describes how the EVER website uses space, type, shape, depth and motion today, measured from the code of the current site, and sets out the system it should move to. It is written for whoever builds the next version, whether a person or an AI agent, and every site it refers to is linked so it can be opened and experienced as a visitor would.

The measurements were taken on 12 December 2026 from `css/site.css`, `css/extras.css`, the inline styles in `index.html` and the scripts in `js/`, and checked in Chrome on a 1470 pixel wide window. The two benchmark sites were measured the same way.

## Sites referred to

| Site | What to look at |
|---|---|
| [Current EVER site (v2.9)](https://rachel28042000.github.io/ever-preview/) | The subject of this study |
| [Every earlier version](https://rachel28042000.github.io/ever-preview/designs/) | Thirty earlier versions and directions, each working in the browser |
| [v2.8, photographic globe](https://rachel28042000.github.io/ever-preview/designs/v2-8/) | The version before the dive mask opening |
| [v2.7, the opening dive](https://rachel28042000.github.io/ever-preview/designs/v2-7/) | Scroll-driven camera movement, the closest earlier attempt at a continuous scene |
| [v2.4, world map](https://rachel28042000.github.io/ever-preview/designs/v2-4/) | The calmest of the versions, useful as a baseline for restraint |
| [Look closer](https://rachel28042000.github.io/ever-preview/designs/look-closer/) | The dive mask scroll story that the current opening grew from |
| [Flagship](https://rachel28042000.github.io/ever-preview/designs/flagship/) | One Three.js scene behind the whole page |
| [Oblò](https://agneseb19.github.io/oblo/) | Benchmark for spacing discipline and scroll choreography |
| [Igloo Inc.](https://www.igloo.inc/) | Benchmark for a single immersive scene and the economy of its interface |

The benchmarks are studied for the principles behind them. EVER should arrive at its own answers in its own voice rather than borrowing their layouts, type or effects.

## Summary

The site already has the right ingredients: a confident palette, a good pairing of Inter with Instrument Serif, generous section breaks, a custom easing curve and Lenis smooth scrolling. What holds it back from feeling fully premium is that these ingredients are applied value by value rather than drawn from a system. The code contains around forty distinct padding values, around forty font sizes, more than twenty corner radii, a dozen shadows and five breakpoints, and the motion mixes a tuned curve with the browser's default `ease` and with `linear`. Each value was chosen sensibly in isolation, but together they produce a rhythm that the eye reads as slightly uneven, which is the difference between a site that looks good and one that feels inevitable.

Oblò reaches its calm with very few values: a thirteen-step spacing scale on a 4 pixel base, seven type sizes, three radii, one shadow, one easing curve and two durations. Igloo reaches its intensity with almost no interface at all, letting a single 3D scene carry the experience while a small monospaced layer sits quietly at the edges. Both prove that a premium feel comes from fewer, more deliberate decisions applied consistently.

## 1. Spacing and rhythm

### What the site does now

Section padding varies widely from block to block. Measured top and bottom values include 56/8 for the search block, 72/40 for the dives, 64/110 for the list, 0/110 for the month block, 90/10 for how it works, 110/110 for ways to go, 40/110 for why EVER, 0/110 for the gift, training and founders blocks, and 40/30 for the footer. Some sections rely on the padding of their neighbour for the gap above them, and two use negative margins (−110 and −66 pixels) to pull content back into place. Inside components, padding runs from 2 to 120 pixels across roughly forty values, including 7, 9, 11, 13, 15, 22, 26, 34 and 70, none of which sit on a common grid. Gaps between items run from 2 to 96 pixels.

The horizontal gutter is a single fluid value, `--g: clamp(20px, 3.2vw, 48px)`, which works well and should be kept.

### Why it matters

People rarely notice spacing consciously, but they feel it. When every gap is a multiple of the same base unit, edges line up across sections, text blocks sit on a shared baseline rhythm, and the page reads as composed. When gaps drift by a few pixels, the eye senses that something is slightly off without being able to say what, and the result feels assembled rather than designed. The negative margins are a symptom of the same issue: content is being corrected after the fact rather than placed on a grid in the first place.

### The standard

Adopt one spacing scale on a 4 pixel base and use nothing outside it:

| Token | Value | Typical use |
|---|---|---|
| `--s-1` | 4px | Icon to label, hairline offsets |
| `--s-2` | 8px | Tight groups, chip padding |
| `--s-3` | 12px | Label to value, small stacks |
| `--s-4` | 16px | Default inner padding |
| `--s-5` | 24px | Card padding, paragraph spacing |
| `--s-6` | 32px | Between related blocks |
| `--s-7` | 48px | Between a heading and its content |
| `--s-8` | 64px | Between groups within a section |
| `--s-9` | 96px | Section padding on phones |
| `--s-10` | 128px | Section padding on desktop |
| `--s-11` | 160px | Breathing space around the opening and the closing scenes |

Give every section the same vertical padding by default, `clamp(96px, 10vw, 160px)` top and bottom, and let a section deviate only when the deviation is intentional and documented, for example when two sections are meant to read as one continuous scene. Remove the negative margins once sections own their own spacing. Keep `--g` for the horizontal gutter and cap the content width at a single value, around 1280 to 1360 pixels, so line lengths and image edges align from section to section.

### What Oblò and Igloo show

Oblò uses exactly the scale above in spirit: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 and 128 pixels, a 40 pixel gutter on desktop and 20 on phones, and a maximum width of 1360 pixels. Its sections are full-height scenes, so vertical rhythm is created by the viewport itself rather than by padding, which is why it never feels crowded. Igloo pins a small amount of interface to the corners of the screen with a consistent margin of about 50 pixels at desktop width, and leaves everything between those margins to the 3D scene. The lesson from both is that generous, repeated, predictable space is what reads as luxury. EVER can express the same idea in its own way by giving each dive photograph and each headline more room than feels necessary, and by keeping that room identical across the page.

## 2. Type scale and line height

### What the site does now

The site uses around forty distinct font sizes, including half-pixel values such as 10.5, 11.5, 12.5, 13.5 and 14.5, and a large number of `clamp()` expressions. The most common sizes are 14 and 13 pixels (51 uses each) and 12 pixels (46 uses). The opening headline, DIVE THE WORLD, renders at about 76 pixels with a weight of 300 and 15.3 pixels of letter spacing to match the logo. Section headings render at about 65 pixels at weight 200 with −2.9 pixels of tracking, and subheadings at 46 pixels at weight 200. Body text is 16 pixels with `line-height: normal`, which most browsers interpret as roughly 1.2. Across the stylesheet there are nineteen distinct line heights, from 0.74 to 1.75, and twenty distinct letter-spacing values. Weight 600 appears 82 times, mainly on small labels.

### Why it matters

Body copy at a line height of 1.2 feels cramped, and cramped text undermines a premium impression faster than almost anything else. The many small sizes between 10.5 and 14.5 pixels create labels that are visually almost identical yet not quite the same, which adds noise without adding hierarchy. Weight 600 on so many small labels makes the supporting text compete with the headlines, whereas the luxury of the light display weights depends on everything around them being quiet.

### The standard

Define seven sizes and let every piece of text use one of them:

| Token | Size | Line height | Tracking | Use |
|---|---|---|---|---|
| `--t-display` | clamp(56px, 7vw, 112px) | 1.0 | logo spacing in caps, −0.03em otherwise | The opening headline only |
| `--t-h2` | clamp(40px, 5vw, 72px) | 1.05 | −0.03em | Section headings |
| `--t-h3` | clamp(28px, 3vw, 40px) | 1.15 | −0.02em | Card and dive titles |
| `--t-lead` | 20px | 1.5 | −0.01em | Introductions under headings |
| `--t-body` | 17px | 1.6 | 0 | Running text |
| `--t-small` | 14px | 1.5 | 0 | Captions, meta, prices |
| `--t-label` | 12px | 1.4 | 0.14em, uppercase | Eyebrows and small labels |

Use weights 200 to 300 for display sizes, 400 for body, and 500 for emphasis in small text, keeping 600 for the rare case where a number or a button needs to hold its own. Reserve Instrument Serif for a few moments of voice, such as a pull quote or a single emphasised word in a heading, so that it keeps its sense of occasion. Remove every half-pixel size.

### What Oblò and Igloo show

Oblò uses seven type tokens (120, 72, 40, 20, 17, 14 and 12 pixels) and sets its body at 17 pixels with a line height of 1.6, which is a large part of why it reads as unhurried. It pairs a characterful serif display face with a plain sans for everything else and a monospace for small technical labels, and never mixes more than two of them in one view. Igloo keeps all interface text in a single small monospace size, which makes the 3D scene the only loud thing on the screen. EVER's own pairing already supports this kind of restraint; it simply needs fewer sizes and more air between lines.

## 3. Shape and corner radii

### What the site does now

The stylesheet contains more than twenty corner radius values: 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 21, 22, 23, 24, 27 and 28 pixels, 50 percent for circles, several mixed-corner values, and a number of elements with a radius of 0, which render as sharp corners beside softer neighbours.

### Why it matters

Corner radius is one of the strongest signals of a product's character. A consistent soft radius across photographs, cards, panels and buttons makes the whole page feel like one object, which is what "no sharp edges" means in practice. When a 12 pixel card sits beside a 14 pixel panel and a square image, the difference is small but the inconsistency is felt as a lack of care.

### The standard

| Token | Value | Use |
|---|---|---|
| `--r-sm` | 10px | Inputs, small chips, thumbnails |
| `--r-md` | 16px | Cards, panels, menus |
| `--r-lg` | 28px | Large photographs and full-width media |
| `--r-full` | 999px | Buttons and circular elements |

Nothing on the page should have a radius of 0 unless it runs edge to edge across the viewport. Nested elements should use a smaller radius than their container, ideally the outer radius minus the inner padding, so that curves stay concentric.

### What Oblò and Igloo show

Oblò uses three radii (999 pixels for buttons, 14 for cards and 28 for photographs) and nothing else. Igloo avoids the question almost entirely by having very few boxed elements; its interface is text and hairlines laid over the scene. EVER's photography is its strongest asset, so the large radius on images matters most and should be applied everywhere a dive photograph appears.

## 4. Elevation and layering

### What the site does now

There are around twelve different shadow definitions, and stacking order is set with values of 0 to 5, 40, 42, 45, 46, 60, 90, 150 and 200 without a documented order.

### The standard

Use two shadows and a fixed set of layers:

| Token | Value |
|---|---|
| `--shadow-1` | 0 2px 8px rgba(5, 15, 51, .06), for resting cards |
| `--shadow-2` | 0 18px 48px rgba(5, 15, 51, .14), for raised elements such as menus, the booking panel and hovered cards |

| Layer | z-index |
|---|---|
| Background scene (globe, WebGL) | 0 |
| Page content | 10 |
| Sticky header | 100 |
| Overlays and drawers | 200 |
| Modals and the chat | 300 |
| Toasts | 400 |

Shadows should be tinted with the deepest brand blue rather than black so that they read as depth in water rather than as grey smudges.

Oblò uses a single lift shadow, `0 18px 40px` at low opacity, tinted to its palette. Igloo relies on light and depth inside the 3D scene rather than on CSS shadows at all.

## 5. Motion

### What the site does now

The site defines a good custom curve, `--ease: cubic-bezier(.2, .7, .1, 1)`, and a second curve, `cubic-bezier(.65, 0, .2, 1)`. Alongside them, the browser default `ease` is used 24 times and `linear` 20 times. Transition durations range from 0.15 to 1.4 seconds without a pattern. There are eight keyframe animations (`vin`, `cue`, `ping`, `cin`, `cap`, `curt`, `wping` and `mfade`). Smooth scrolling runs through Lenis with `lerp: .09`, and the globe runs its own render loop in Three.js. Reduced motion is respected in one CSS block and four checks in the scripts, which covers the main animations but not every transition.

### Why it matters

Smoothness is less about speed than about consistency. When every element accelerates and settles with the same curve, the page feels as though it obeys one set of physics, the way water does. The default `ease` curve starts and stops more abruptly than EVER's custom curve, so mixing the two makes some movements feel mechanical beside others that feel fluid. `linear` is right for continuous ambient motion such as a slowly turning globe, but wrong for anything that starts and stops. Separate loops for Lenis and Three.js can drift by a frame against each other, which shows as a slight shimmer between the scrolling page and the 3D scene.

### The standard

| Token | Value | Use |
|---|---|---|
| `--ease-out` | cubic-bezier(.2, .7, .1, 1) | Everything that enters, appears or responds to a tap |
| `--ease-in-out` | cubic-bezier(.65, 0, .35, 1) | Elements that move from one place to another, scene transitions |
| `--dur-fast` | 200ms | Hover, press, small state changes |
| `--dur-base` | 450ms | Cards, panels, menus, reveals |
| `--dur-slow` | 900ms | Section transitions, the opening sequence, image reveals |

Remove every use of plain `ease`. Keep `linear` only for continuous loops and for scroll-scrubbed motion, where the scroll position already provides the easing. Reveal content with a combination of opacity and a short upward movement of 16 to 24 pixels rather than larger slides, staggered by 60 to 80 milliseconds within a group.

Run Lenis, GSAP ScrollTrigger (if adopted) and the Three.js render from one shared `requestAnimationFrame` loop, so that the scroll position, the scroll-linked animations and the 3D camera update in the same frame. Tie scroll-linked scenes to scroll with a small amount of smoothing (a scrub of about 1 second) so that they glide rather than snap.

Extend reduced motion to every transition and animation: when a visitor has asked for less motion, scroll-linked scenes should show their final state, reveals should be instant, and the globe should hold still or rotate very slowly.

### What Oblò and Igloo show

Oblò uses one easing curve, `cubic-bezier(.45, 0, .55, 1)`, with two durations of 0.25 and 0.6 seconds for interface motion. Its scroll scenes are driven by GSAP ScrollTrigger with pinned sections and `scrub: 1`, using linear easing on scrubbed timelines and `power2.inOut` for transitions between states. Lenis runs with `lerp: 0.08`, smooth wheel scrolling and a slightly reduced wheel multiplier of 0.9, which makes each scroll gesture travel a little less far and feel more controlled. It respects reduced motion.

Igloo takes the idea further. The page is a single WebGL canvas, and scrolling drives a virtual timeline rather than moving a document, so every gesture advances the camera through one continuous scene. Its motion vocabulary is small and consistent: linear on scrubbed timelines, `sine.out` and `power2.out` for things settling, `power2.inOut` for transitions, with short interface durations of 0.2 to 0.4 seconds and long ambient loops of several seconds. Sound accompanies the motion but is off until the visitor chooses it. It does not appear to offer a reduced motion alternative, which EVER should not copy.

The principle to take from both is one physics for the whole page. EVER's version of that physics should feel like water: slightly slower to settle than a typical website, never bouncy, and always continuous from one scene to the next.

## 6. Breakpoints

The site currently changes layout at 640, 700, 760, 900 and 1100 pixels. Five breakpoints this close together create layouts that exist for only a narrow band of widths and are rarely tested. Reduce them to three: 600 pixels for phones, 900 for tablets and small laptops, and 1280 for wide screens, with fluid `clamp()` values handling everything between. Oblò works with four main breakpoints and adds queries for aspect ratio and short screens, which is worth adopting for the full-height opening scene so that it never crops awkwardly on a laptop with a short viewport.

## 7. Where the current site falls short

In order of impact on how premium the site feels:

1. **Body line height.** Running text uses the browser's normal line height, around 1.2. Moving to 1.6 at 17 pixels would make the whole site feel calmer at once.
2. **Mixed easing.** Twenty-four transitions use the default `ease` curve beside the custom one, so some movements feel mechanical. A single pair of curves fixes this.
3. **Uneven section spacing.** Section padding ranges from 0 to 110 pixels with negative margins to compensate. A single section rhythm would make the page read as one composition.
4. **Too many corner radii, including square corners.** More than twenty values, with some sharp edges, work against the soft, continuous feel the brand wants.
5. **Too many type sizes.** Around forty sizes, including half pixels, blur the hierarchy. Seven sizes would make every heading and label feel deliberate.
6. **Separate animation loops.** Lenis and the globe run independently. One shared frame loop removes the slight shimmer between scroll and scene.
7. **Off-scale spacing values.** Around forty padding values outside any grid. A 4 pixel scale makes edges line up across the page.
8. **Ad hoc layering and shadows.** Twelve shadows and an undocumented stacking order. Two shadows and six layers are enough.
9. **Five breakpoints.** Three, with fluid values between them, would be easier to test and more consistent across devices.
10. **Partial reduced motion.** The main animations respect it, but not every transition does.

None of these requires a redesign. They can be addressed by introducing the tokens above in one place, replacing the existing values with the nearest token, and reviewing each section in the browser as it changes.

---
name: OFF CAMPUS
description: Lo que el campus no cuenta. A confidential report portal drawn as a folded note passed in class.
colors:
  ember: "#c4401a"
  ember-deep: "#a9360f"
  flame: "#dc5a22"
  tangerine: "#f08c2c"
  gold: "#f7c23c"
  paper: "#fffbf5"
  paper-2: "#fbefe2"
  grid: "#f2dccb"
  crease: "#ead2bf"
  ink: "#2a140b"
  ink-soft: "#6a4433"
  ink-faint: "#8a6352"
  cream: "#fff6ee"
  night: "#5e1d0a"
  ok: "#2f7d4f"
  warn: "#a35c00"
  bad: "#b42318"
typography:
  display:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "4.1rem"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.025em"
    fontVariation: "'opsz' 96"
  headline:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.9rem"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.4rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.08rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 600
    lineHeight: 1.4
  hand:
    fontFamily: "Kalam, Comic Sans MS, cursive"
    fontSize: "1.35rem"
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "0em"
rounded:
  note: "6px"
  control: "12px"
  container: "16px"
  pill: "9999px"
spacing:
  gutter-mobile: "20px"
  gutter: "32px"
  grid-cell: "22px"
  section: "96px"
  section-lg: "112px"
components:
  button-primary:
    backgroundColor: "{colors.ember}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.ember-deep}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  button-light:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-outline-light:
    backgroundColor: "transparent"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-outline-light-hover:
    backgroundColor: "#ffffff"
    textColor: "{colors.ember}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 14px"
    height: "48px"
  note:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.note}"
    padding: "56px 48px 48px"
  callout-info:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  admin-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.container}"
    padding: "24px"
  admin-sidebar:
    backgroundColor: "{colors.ember}"
    textColor: "#ffffff"
    width: "16rem"
---

# Design System: OFF CAMPUS

## Overview

**Creative North Star: "The Folded Note"**

Telling OFF CAMPUS what happened is passing a folded note in class: a paper only the right person reads. The world is a drenched ember-orange field taken from the UNFV Innovation Challenge artwork, with cream grid-paper notes lying on it. The notes carry everything that has to be read closely (the hero, the report form, the tracking result, legal text) in ink-brown on cream. The field carries short, large statements in white and cream. Small gold four-point sparks are the only ornament, and white handwritten margin notes with drawn arrows speak to the visitor the way a classmate scribbles beside a note.

The system is youthful and simple, never loaded. Density is low on public pages: one note per viewport, generous field around it, few elements per section. The paper is physical: it has a soft offset shadow, a fold crease, a dog-eared corner, a slight tilt, and it unfolds into the form and folds back around the private code. Two modes share the world. The public portal (Persuade and Read) lives on the orange field. The admin panel (Operate) flips the ratio: a cream paper ground with an ember sidebar, quiet bordered panels, and single-series ember charts.

The world rejects the category default of a centred headline over a row of category cards on a white page, and it rejects an old institutional look. It never shows invented report data, testimonials or statistics on public pages.

**Key Characteristics:**
- Orange is the ground, not an accent: flat ember, with tangerine only as a glow behind the hero note.
- Cream grid paper carries long or detailed content; ink-brown text on it.
- One folded note per moment, tilted about -1.2deg, with crease and dog-ear.
- Gold sparks are the sole ornament; Kalam handwriting is the sole informal voice.
- Pill buttons, softly rounded controls, dashed "cut here" rules between steps.
- Numbered sequences: current step solid ember, done steps ink, future steps dashed.

## Colors

A warm single-family palette: ember field, cream paper, ink-brown text, gold spark, with three muted status hues.

### Primary
- **Ember Field** (ember): the page ground for every public route, the admin sidebar, the primary button fill, links on paper, chart bars, the current step. White text on it passes at 5.1:1 and ember text on paper at 5.0:1.
- **Deep Ember** (ember-deep): hover state of the primary button only.
- **Flame** (flame): the outer triangle of a note's dog-ear on the field, and the text caret in inputs. Not a text or surface color.
- **Tangerine Glow** (tangerine): only as the radial glow behind the hero note (about 42% by 46% of the first viewport). White on tangerine is 2.5:1, so no text ever sits on it.

### Secondary
- **Spark Gold** (gold): four-point sparks, the focus ring on the field, text selection. Never a fill for surfaces or text.

### Neutral
- **Note Cream** (paper): note surfaces, input fills, the admin ground, the light button.
- **Folded Cream** (paper-2): info callouts, message bubbles, tinted rows.
- **Grid Line** (grid): the 22px squares printed on grid paper.
- **Crease** (crease): the inner triangle of the dog-ear, dashed dividers on paper, admin panel borders.
- **Ink Brown** (ink): headings and body text on paper (16.9:1), the focus ring on paper, done steps.
- **Soft Ink** (ink-soft): secondary text on paper (8.2:1).
- **Faint Ink** (ink-faint): metadata, placeholders, future-step labels (5.1:1).
- **Field Cream** (cream): secondary text on the ember field (4.8:1) and footer text.
- **Night Ember** (night): the footer ground and the hue of every shadow.
- **Status hues** (ok, warn, bad): callout borders and text, error messages, the danger button. Callouts tint their ground pale and darken their text; they never fill solid.

### Named Rules
**The Deep Field Rule.** Text sits only on flat ember (or night). The tangerine glow is atmosphere behind paper, never a text ground.

**The One Spark Rule.** Gold appears only as sparks, focus rings and selection. If gold is filling a shape larger than a spark, it is wrong.

**The Paper Carries the Reading Rule.** Anything longer than a few lines, any form, any document goes on cream paper in ink. The field holds headlines, short cream paragraphs and lists divided by white hairlines.

## Typography

**Display Font:** Bricolage Grotesque (with ui-sans-serif, system-ui), loaded with its optical-size and width axes.
**Body Font:** Figtree (with ui-sans-serif, system-ui).
**Handwriting Font:** Kalam 400 (with Comic Sans MS, cursive).

**Character:** Bricolage brings a chunky, slightly quirky grotesque at extra-bold weights, tightened to -0.025em, so headlines feel youthful without shouting. Figtree is round and calm for reading. Kalam is the classmate's pen: margin notes, short asides, nothing structural.

### Hierarchy
- **Display** (800, 2.65rem mobile to 4.1rem, 0.98, optical size 96): the hero headline on the note. One per page.
- **Headline** (800, 2.2rem mobile to 2.9-3.2rem, 1.02): section statements on the field or on a full paper sheet. Form and page headings run smaller (2rem to 2.5rem, 1.05).
- **Title** (700, 1.2rem to 1.45rem, about 1.2): step titles, promise titles, category names, admin panel titles (1.15rem).
- **Body** (400, 1rem to 1.15rem, 1.625): descriptions, kept to about 34rem on the note and 68ch in read pages (1.05rem, 1.7).
- **Label** (600, 0.95rem): form labels, nav items, buttons. Hints and metadata at 0.875rem in soft or faint ink.
- **Hand** (Kalam 400, 1.25rem to 1.4rem, rotated about -2deg): margin notes on the field in white, a single aside on paper in ember.

Admin numbers use the display face at 2rem extra-bold with tabular figures. Codes and references use a monospace face, uppercase with wide tracking, because they are typed back.

### Named Rules
**The No Kicker Rule.** No eyebrow or kicker labels above headings. A heading stands alone; context goes in the sentence under it.

**The Pen Is a Whisper Rule.** Kalam is never a heading, a button or a label. It annotates; it does not structure.

## Layout

Content sits in a centred container of 72rem with 20px gutters on phones and 32px from small screens up. Public sections are separated by large bottom padding (96px to 112px) rather than dividers. The hero note is about 44rem wide and centred; margin notes hang outside it on extra-large screens and collapse into an inline handwritten list with sparks below it on smaller ones. Field sections use asymmetric two-column grids (about 0.9fr to 1.1fr) on large screens, stacking on mobile. Three-step sequences sit in a three-column row joined by dashed rules from medium screens up.

The report form is one long note, single column, with a stepper on top and a dashed rule above the footer actions (back on the left, continue on the right; on phones both share one row pinned to the bottom edge while the step scrolls, with the primary action filling the width; the last step is not pinned, so the summary and declarations come first). Each step is one browser-history entry: the back gesture returns to the previous step.

The admin panel is a 16rem sticky ember sidebar beside a cream main column (max 72rem, 32px gutters). On smaller screens the sidebar becomes a top bar with a menu button, and the reports list becomes cards (below 1024px), as does the change history (below 640px). Dashboard metrics sit in a seamless tile grid (2, 4 or 7 columns) separated by 2px crease gaps; panels below run two columns on large screens.

## Elevation & Depth

Depth is physical paper on a flat field, not a layered UI. Only paper casts shadows, always tinted with night ember, never neutral gray. The field and admin panels are flat; admin panels separate with 2px crease borders instead of shadows.

### Shadow Vocabulary
- **Note lift** (`0 1px 2px rgb(94 29 10 / 0.18), 0 18px 40px -12px rgb(94 29 10 / 0.45)`): every folded note.
- **Dog-ear** (`-2px 2px 4px rgb(94 29 10 / 0.15)`): the folded corner.
- **Pill press** (`0 6px 14px -6px rgb(94 29 10 / 0.7)`, hover `0 8px 18px -6px rgb(94 29 10 / 0.75)`): the primary button; the light button uses `0 6px 16px -8px rgb(60 15 0 / 0.6)`.
- **Step token** (`0 8px 18px -10px rgb(60 15 0 / 0.8)`): numbered paper discs on the field.

### Named Rules
**The Only Paper Casts Rule.** If it is not paper (a note, a paper button, a paper disc), it has no shadow.

## Shapes

Notes are nearly square-cornered (6px) so they read as paper. Controls and callouts are gently rounded (12px); containers like mode cards, drop zones, summary lists and admin panels are rounder (16px). Every button, badge, step marker and icon disc is a full pill or circle. Borders are 2px throughout. Dashed lines carry meaning: a dashed 2px rule is the "cut here" line between steps and between list items on paper, a dashed outline marks a future step or an empty drop zone. Notes on the field carry a horizontal fold crease at mid-height; long notes move the crease high (5.5rem from the top) and drop its highlight so it never cuts through a field.

## Components

### Buttons
Pills that feel pressable: semibold, short, with a 1px nudge on press.
- **Shape:** full pill (9999px); heights 36px, 44px and 52px. The 36px size grows to 44px on touch screens (`pointer-coarse`); nothing meant for a finger is smaller than 44px.
- **Primary (on paper):** ember fill, white text, night-tinted press shadow; hover deepens to deep ember.
- **Outline (on paper):** 2px ink border, ink text; hover fills ink with cream text.
- **Light (on the field):** cream fill, ink text; hover goes pure white.
- **Outline light (on the field):** 2px white border, white text; hover fills white with ember text.
- **Ghost and danger:** ghost is soft ink with a faint ink tint on hover; danger is bad-red fill.
- **Focus:** 3px gold outline offset 3px on the field, ink outline on paper. Disabled drops to 55% opacity.

### Inputs / Fields
- **Style:** cream fill, 2px border at 15% ink, 12px radius, 48px tall; textareas start at 10rem.
- **Hover / Focus:** border darkens to 30% ink; focus turns the border ember with a 4px ember halo at 15%.
- **Error / Disabled:** invalid fields take a bad-red border with a plain-language message below; disabled at 60% opacity.
- **Choice cards:** report mode and category choices are 16px-rounded cream cards with a 2px border; selected turns the border ember, tints the ground warm and adds a 3px ember halo.

### Callouts
Rounded 12px boxes with a 2px tinted border: info on folded cream, warn, bad and ok on pale tints of their hue with darkened text. Always paired with an icon on warnings.

### Navigation
Public header: white wordmark with a gold spark at top left, white text links as pills that tint white at 12% on hover, and a light pill button "Reportar una situación". Below 768px the text links move into a menu button. The current section is underlined in gold (tinted in the menu). Admin sidebar: ember ground, wordmark, 12px-rounded nav items in white with icons; the active item becomes a cream chip with ink text.

### Folded Note (signature)
A cream sheet, plain or grid-printed at 22px, with 6px corners, the note-lift shadow, a horizontal crease and a 34px dog-eared top-right corner (flame over crease on the field, ember over crease on a paper ground). It tilts about -1.2deg on landing. Motion: the hero note lands (800ms, rotate from -6deg and drop 18px); the form note unfolds from the top edge (900ms, rotateX from -78deg) and folds away on success. All use an expo ease-out; reduced motion removes the animation and keeps the resting tilt.

### Stepper and Progress
Numbered circles joined by dashed rules: current step solid ember with white number, done steps ink with a check, future steps dashed-outline in faint ink. The tracking view shows all six report stages as a strip: done bars ink, current bar ember, future stages a dashed hairline.

### Status Badge (admin)
Small pill, 0.8rem semibold, on a pale tint per stage (warm for received, amber for review, rose for needs information, blue for referred, green for resolved, faint ink for closed).

### Charts (admin)
Plain HTML, one series each, one color: ember bars on a 6% ink track, values as tabular ink text, no legend. Values are always written, never hover-only; the lists double as the table view.

### Sparks and Margin Notes
Four-point gold sparks mark list items, cluster above the hero note and hide the wordmark's corner; a few gently pulse (3.2s). Margin notes are white Kalam with a hand-drawn arrow stroke, pointing at the note.

## Do's and Don'ts

### Do:
- **Do** set every public route on flat ember and put long reading on cream paper in ink.
- **Do** keep the tangerine glow behind the hero note only, with no text over it.
- **Do** use cream (4.8:1) for secondary text on ember and white for headlines; use soft ink (8.2:1) for secondary text on paper.
- **Do** use the long-note variant (crease set high, no highlight) for forms and documents.
- **Do** tint every shadow with night ember and give shadows only to paper.
- **Do** number sequences that carry order, with current solid, done ink and future dashed.
- **Do** keep admin charts single-series ember with values written as text.
- **Do** use gold for sparks, the focus ring on the field and selection only.

### Don't:
- **Don't** put eyebrow or kicker labels above headings.
- **Don't** put white or cream text on tangerine or on the glow.
- **Don't** draw a centred headline over a row of category cards on a white page.
- **Don't** use Kalam for headings, buttons or labels.
- **Don't** use neutral gray shadows or shadows on non-paper surfaces.
- **Don't** add multi-color chart palettes or legends in the admin panel.
- **Don't** show invented report counts, testimonials or statistics on public pages.
- **Don't** use the UNFV crest or anything that implies an official channel.

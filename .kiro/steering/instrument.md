---
inclusion: fileMatch
fileMatchPattern: ["src/ui/**", "site/index.html", "site/styles.css"]
---

# Instrument steering — one handheld device

UNSEEN is **one instrument**, not a website with pages. Every view lives on a single faceplate, like a field device held in one hand.

## Faceplate
- Portrait, about 9:16 on phones and centred at up to 440 px wide on desktop. A matte charcoal body (`#1b1d1f`) with a brass bezel (`#b08d57`) and four screw heads. A small phosphor display window holds the text (`#7dff9b` on `#0a110c`, passing AA).
- **Mode dial** at the top: METER · LISTEN · SWEEP · LOG · BESTIARY. It rotates with a click detent sound (when sound is on) and is operated by arrow keys or tap. The current mode is mirrored in the URL hash.
- **Big hold button** at the bottom for LISTEN and SWEEP. Space bar does the same.
- **Status strip**: place name, data time and a "recorded <date>" badge in fixture mode.

## Signals (never colour alone)
| Band | Colour | Shape | Word |
|---|---|---|---|
| 0 | `#7dff9b` | circle | quiet |
| 1 | `#c6f26b` | square | stirring |
| 2 | `#ffb547` | triangle | restless |
| 3 | `#ff7a45` | diamond | haunting |
| 4 | `#ff4d4d` | cross | screaming |
| null | outline only | dash | no reading |

## Sound design (Web Audio only, opt-in)
- LISTEN: clicks (8 ms noise bursts, band-pass at 3.2 kHz) at `clickRate(band)`.
- SWEEP: tuned static (pink-ish noise through a moving band-pass). When locked, it plays a two-note "station found" tone and then, if speech is allowed, speaks the sentence at a lowered rate with a slight band-pass, like a voice through a radio.
- The master volume never exceeds −12 dBFS. Everything stops within 100 ms of release.

## Motion
- The needle uses a critically damped spring, and the dial snaps with a short overshoot. All of this is off under reduced motion.
- No flashing. Display flicker happens at most once per 5 s and never under reduced motion.

## Copy
Field-manual tone, short and literal. Every spooky line is followed by the number: "Soot Wraith — restless — past 24-hour average ×1.8 the WHO 24-hour guideline (27 µg/m³)".

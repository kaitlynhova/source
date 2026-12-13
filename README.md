# The Source

Open [index.html](index.html) to view the landing page. Full-width sections alternate between torn newsprint and white, with black halftone illustrations and interactive clippings. All fonts and artwork are local. For an HTTP preview, run `python3 -m http.server 4173` in this directory and open `http://localhost:4173/`.

## Animated spreads

Select a source to trace its contribution to a news thread. The “How it works” section walks through an Atlanta transit question.

A moving stretch of ink sweeps beyond the page edges and returns at each numbered step of the Atlanta walkthrough. Scrolling down advances the ribbon and scrolling up rewinds it. Each scene can be replayed independently. Reduced motion switches between stationary arcs. All four examples can also be read with JavaScript disabled.

## Waitlist

The form sends first name, last name, email, and the spam-trap field to the existing same-origin `/api/waitlist` service. A registered Netlify form named `waitlist` handles backup submissions. A standalone preview offers the live signup link when it cannot save an entry.

## Artwork

The [artwork notes](assets/art/ARTWORK.md) list the local ImageGen illustrations, responsive exports, and generation prompts. Font licenses are included in [assets/fonts](assets/fonts/).

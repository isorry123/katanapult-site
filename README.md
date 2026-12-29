# katanapult.com

The page of **Katanapult**. A plain website without a build step: GitHub Pages serves the `main` branch, and `CNAME` holds the domain.

- `ITCH` at the top of `main.js` is the link to itch.io, for the free demo. "Buy now" goes to `/purchase` under it. While it's empty, no buttons show.
- `toy.js` is the road at the top (three.js). Everything in it is made in code or our own; none of the game's bought models are used. `loot.js` has the finds for the chest.
- `sound/` has the game's own noises. Nothing plays until a visitor turns the sound on.
- `media/sign.webp` is the logo, and `media/sign-plain.webp` the one without him, for phones and low windows.
- The trailer under the toy is on YouTube, and its id is in `index.html` and `main.js`. `media/trailer.webp` stands there until the click.
- `media/toy.webp` stands in where 3D can't run.
- `media/` has pictures and films from the game.
- `itch/` has the pictures that the itch.io page loads. They keep their names, or they go missing there.
- To look at it here: `python -m http.server 8766` in this folder, then http://localhost:8766.
- Visits are counted at https://katanapult.goatcounter.com, and so are clicks on the itch.io button.

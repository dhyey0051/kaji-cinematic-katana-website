# KAJI — Four Elements

A cinematic interactive portfolio experience exploring four Japanese-inspired katana designs through original video sequences, editorial typography, and elemental transitions.

**[View the live experience](https://kaji-motion-proof.festivegnome64.chatgpt.site)**

## The four elements

The gallery shows the approved opening compositions, built from actual frames of the four original sword films. The live website adds motion, interaction, and the Japanese selector.

| Kagerō · Fire | Shiosai · Water |
| --- | --- |
| ![Kagerō fire composition](docs/gallery/kagero.jpg) | ![Shiosai water composition](docs/gallery/shiosai.jpg) |
| **Iwa · Earth** | **Hayate · Wind** |
| ![Iwa earth composition](docs/gallery/iwa.jpg) | ![Hayate wind composition](docs/gallery/hayate.jpg) |

## Experience

- **Kagerō (陽炎)** — Fire
- **Shiosai (潮騒)** — Water
- **Iwa (岩)** — Earth
- **Hayate (疾風)** — Wind

Select a sword using the Japanese names at the opening; its elemental color responds to hover. Scroll to begin the camera journey, then continue through the guard, blade pattern, point, and scabbard chapters. Each chapter reveals Japanese text that rolls into English. Scroll upward to revisit the journey, or press Home to return to the opening.

## Design highlights

| Detail | Interaction |
| --- | --- |
| Cinematic opening | Each sword's real ambient film runs independently; the foreground guard occludes the large live title. |
| Element selection | Four Japanese names with fire, water, earth and wind hover shades. Selection locks and disappears during the tour. |
| Camera chapters | Scroll initiates actual video motion; the guard, blade pattern, tip and sheath have separate story checkpoints. |
| Kinetic typography | Japanese text enters before rolling character-by-character into English. Captions leave through motion rather than a simple disappearance. |
| Elemental reveals | A rising organic crest exposes incoming footage directly, while the outgoing scene remains visible beyond the wave. |

## Implementation

Built from a deliberately small, dependency-free HTML, CSS and JavaScript front end. The hero footage plays in a seamless forward/reverse idle loop. Intentional scrolling starts real camera playback between story checkpoints. CSS foreground mattes place the editorial titles behind the sword. Canvas-assisted elemental wave transitions reveal preloaded incoming footage; a state machine prevents switching mid-tour.

This is the approved V7 presentation. It is a visual design and interaction demonstration, not a store or an interactive 3D model.

## Run locally

Serve this directory with any static web server. For example:

```sh
python -m http.server 8000
```

Then open http://localhost:8000. A modern browser with H.264 MP4 playback is recommended; the site uses Fontshare-hosted typography.

## Structure

- `index.html` — presentation and typography
- `motion.js` — video loading, camera chapters, and selection state
- `transition.js` — elemental wave reveals
- `assets/` — final presentation footage, posters, and title matte
- `docs/gallery/` — approved opening composition images

The repository contains only the final website files, not development credentials, personal information, or reference footage.

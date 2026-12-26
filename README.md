# Device Mockup

Wrap screenshots into clean phone, laptop, tablet, browser, laptop+phone combo, and dual-phone frames with directional shadows and editorial gradient backdrops. Built for phones, tablets, and desktop browsers — 100% client-side, free, watermark-free, and offline-ready.

Live site (pending publication): `https://peterkuo.github.io/device-mockup/` · Directory: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)

## Features

- **Ready on open**: Built-in minimalist sample screens load immediately so you can test frames, lighting, and exports in one click.
- **6 device layouts & 3 finishes**: Phone, Laptop, Tablet, Browser window, Laptop + Phone combo, and Dual staggered phones in Graphite, Silver, or Warm Sand.
- **Upload, drop, or paste**: Load PNG/JPG/WebP via file picker, drag & drop onto the preview stage, or paste (`Ctrl+V` / `⌘V`). Combo and Dual modes support an optional second screenshot.
- **Directional shadow studio**: Drag the interactive circular angle dial or sliders to steer key light direction (`0°–360°`), shadow depth, and framing scale.
- **Gradients & transparency**: 7 curated editorial gradients, true alpha transparent PNG export, and a custom two-stop gradient editor.
- **Cover / Contain & aspect ratios**: `16:10`, `4:3`, `1:1`, `16:9`, and `9:16` canvas presets with `1×` and `2× HD` export (safely capped for iOS Safari memory limits).
- **Safe style sharing**: Share copies only non-private framing parameters in the URL hash (`#device=...&bg=...`) — never your image bytes.
- **Undo protection & persistence**: Reset and clear actions offer a 4-second Undo toast. Preferences persist locally via schema-versioned `localStorage`.
- **18 languages & RTL support**: Follows `?lang=`, saved manual selection, browser primary language (`navigator.languages[0]`), or English fallback.

## Privacy & page views

All screenshot decoding, rendering, and PNG exporting run strictly inside your browser using Canvas 2D. Images are never uploaded or stored on any server, and never saved into `localStorage` or URLs.

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page views under the fixed path `/device-mockup/` with a fixed title and random cache buster. URL parameters, fragments, user images, and actions are excluded. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

Browser tabs check for a new release when opened or reloaded. An installed home-screen app keeps a separate copy and only updates when you choose **? → Check for updates and install** (it waits if a custom screenshot is currently loaded).

Use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone fixed-version copy that works offline without updating automatically.

For iPhone and iPad, use Safari’s Share menu → **Add to Home Screen**. For Android, open Chrome’s menu → **Install** or **Add to Home screen**.

## Version history

Open **?** and expand **Version history** while online to open or download archived fixed releases. Each archived release isolates its local preferences.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Build and preview checks confirm `offline.html`, 18-locale completeness, GoatCounter isolation, Service Worker precache consistency, and `tools/directory-names.json`.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)

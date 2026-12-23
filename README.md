# Party Cards

A configurable, host-authoritative, peer-to-peer card party game. All default
cards are original and included in the repository; no Cards Against Humanity
card text or artwork is used.

**[Play Party Cards](https://customjack.github.io/party_cards/)**

## Run locally

```bash
npm install
npm run dev
```

This starts Vite and a local PeerJS signaling server on port 9000. Open the
Vite URL in several tabs, host in one, then join with **Dev client** checked
in the others. Each join gets a new seat. Clear the checkbox to test recovery
across reloads.

To also expose Vite on your local network, run

```bash
npm run dev:full
```

## How it works

- The host owns the deck, hands, timers, phase changes, validation, and scores.
- Clients only receive their own private hand.
- Rooms reconnect using a stable browser player ID.
- Card packs and saved rules live in browser local storage and can be imported
  or exported as JSON.
- Built-in packs and rules use the same JSON format as user exports.

## Editing large card packs

Open **Editor → Card packs** and choose a pack. Built-in packs are read-only.
**Duplicate pack** makes an editable draft, or select just the cards you want
and choose **Copy to…**.

- **Prompts** and **Responses** have separate searches. Type a page number
  and press Enter to jump. The checkbox beside the count selects every match
  across pages. Changing the search or filter clears the selection.
- **Paste list** adds one card per non-empty line. Use `____` for each
  response a prompt needs. Open a card to add an image or preview it.
- **Merge packs** adds prompts, responses or both from another pack into the
  open draft. Repeated cards stay in the deck. The source stays unchanged.

Use **Save** to keep a draft in this browser. Save before copying cards to
another pack. **Export** downloads a JSON backup.

## Deploy

Enable **GitHub Actions** as the Pages source in **Settings → Pages**, then push
to `main`. The included workflow builds and deploys `dist` automatically.

## Licensing

The application code is MIT licensed. The original built-in card text is
released under CC0 1.0; see `CONTENT-LICENSE.md`. Imported packs keep whatever
license their authors assign to them.

# Signflow

A personal, noncommercial English-to-ASL clip player. It includes 2,913 distinct silent videos of human signers (2,147 words, 629 phrases, 111 numbers and 26 letters), thumbnails, a manifest, and a local font. Playback and mapping work offline.

The hosted static version is live at [signflow-bmz.pages.dev](https://www.google.com/search?q=https://signflow-bmz.pages.dev) (deployed to Cloudflare Pages).

## Use offline

**On a computer**, download the [portable ZIP](https://github.com/simon-levy01/Signflow/archive/refs/tags/offline-v1.1.0.zip) and extract the entire archive. GitHub also lists it as **Source code (zip)** on the [offline release page](https://github.com/simon-levy01/Signflow/releases/tag/offline-v1.1.0). Open **Signflow.html** in a modern browser with H.264 support. Keep the **Media** folder next to it. You can move the entire folder to a USB drive. This edition requires no server or installation and omits SignASL lookup.

**On a phone or tablet**, open the hosted app over HTTPS while online. In Safari choose Share → Add to Home Screen. In Chrome use the menu → Install app or Add to Home screen. *(Note: the **Save offline** button is currently hidden in the hosted build.)* Test it in airplane mode before traveling. Clearing site data or running out of space can remove saved files. Use the same installed app or browser profile each time.

## Run from source

Use Node.js 18+ and a modern browser with H.264 MP4 support. From the folder containing this README, run

```sh
npm start

```

Open [localhost:3000](http://localhost:3000). No package installation, API key, database or FFmpeg is needed to run the app. The included static server supports byte ranges and listens on all interfaces. Set `PORT` to change its port. The optional SignASL lookup needs the included Node server and internet access. The installable app needs HTTPS or localhost and the server’s offline download routes. Use the portable build to open files directly.

Try **We visited a museum two weeks ago.** or **My sister rides a bicycle.** Select Translate or press Ctrl/⌘ + Enter. Clicking a **Try** example plays it and rotates in a new random suggestion. You can also drag and drop the **English text**, **video player**, and **Sign breakdown** panels to reorder them; your layout is saved in `localStorage`. Select any gloss to play from it, and use **⇄ Switch** when a sign has multiple variants. The top-left video label links to the current source entry, and the **?** button beside regular (non-fingerspelled) signs links to [Lifeprint](https://www.lifeprint.com/). **Clips by ASL Signbank** shows all entries for the current sequence. The last 20 translations stay in tab memory until cleared or reloaded. The app makes no external requests during translation or playback.

Run `npm test` to check mapping, fallbacks, search, the online lookup parser, manifest consistency, duplicate media, byte ranges and every packed video and thumbnail. Tests run offline.

### Build the portable folder

Run `npm ci` and `npm run portable` from the project directory. The build uses esbuild to bundle the scripts and embeds the catalogue, styles, poster, logo and font in `dist/Signflow/Signflow.html`. Zip the entire `dist/Signflow` folder for distribution. Only the build needs development dependencies.

For the installed app, `packs.js` groups 24 signs per download. The service worker reads byte ranges from each saved group, so the same video player can seek offline. When you change the site, bump `SHELL_CACHE` in `public/offline-config.js` and update the file list if needed. When changing clips, thumbnails or group layout, also increment the media cache and both media URL versions, restart the server and save the new library. Rebuild the portable folder separately.

## Find more signs

Open **Sign library** to search by word, number, phrase or synonym. Filter by category and use the arrow buttons to move between pages. Select a result to play it, or press Enter in the search box to play the first match.

For other meanings and recordings, use **Look up this term on SignASL online** after typing a query. A fingerspelled word also has a lookup button under the sequence. This opt-in action sends the selected term through the server to SignASL. Its [official widget](https://www.signasl.org/about) shows individual videos separately in a sandboxed frame, with previous and next controls when multiple recordings are available. The app stores no SignASL video files. Network restrictions, missing entries or changes to SignASL’s website can prevent an embed from loading. A direct dictionary link remains available.

The online dictionary’s advertised 40,000+ videos include alternate recordings and overlap with other sources. The local count includes only distinct bundled MP4 files. The offline collection groups related ASL Signbank ID gloss variants, excludes unavailable entries and uses a teal-background check to screen out drafts.

## How it works

* `public/translate.js` normalizes text, expands common contractions, matches the longest available phrase (up to six words) before single words, omits selected function words and handles some inflections. It mostly preserves English order. Uppercase labels are lookup keys. The original Signbank ID gloss can differ.
* Unknown English words play as individual letters marked **FS**. When a recording exists, numbers like 23 and phrases like “2 weeks ago” play as one sign. Other numbers play digit by digit. Unsupported symbols and unavailable clips are reported. **Sign library** lets you search and play a single clip.
* `public/player.js` alternates between two muted video elements to preload the next clip. One timeline supports seeking, replay, speed changes and looping. Output is an in-browser sequence, with no MP4 export.
* `public/app.js` prefers variants from the most common signer in the current sequence, offers **⇄ Switch** when alternate clips exist, and persists drag-and-drop panel order in `localStorage`.
* ASL Signbank is an annotation resource. Matching glosses cannot resolve every meaning or reproduce ASL grammar, facial expressions, spatial reference or natural transitions. Signers change between clips. Fingerspelling uses separate poses at a deliberate pace. This prototype is unsuitable for interpreting or safety-critical communication.

## Add vocabulary

1. Choose a public, non-draft teal-background recording whose meaning and reuse terms you have checked. Save the video from its [ASL Signbank entry](https://aslsignbank.haskins.yale.edu/signs/search/). Record the numeric entry ID and exact ID gloss.
2. Add a silent, fast-start H.264 MP4 as `public/clips/KEY.mp4` and a representative JPEG as `public/thumbs/KEY.jpg`. Use uppercase letters and hyphens. The existing videos are 656 × 370. To measure seconds, use `ffprobe -v error -show_entries format=duration -of csv=p=0 public/clips/KEY.mp4`.
3. Add the key and metadata to `public/clips.json`. An existing example is `"HELLO": {"id": 482, "gloss": "HELLO", "duration": 1.876875}`. The UI builds the source link from the ID. Hyphenated keys such as `HIGH-SCHOOL` automatically match space-separated phrases. Add synonyms to `aliases` or alternative expressions to `phrases` in `public/vocabulary.js`. Update the source attribution and link logic if using another collection.
4. Run the tests and preview the result in the sign library. Verify the hand movement remains visible through the entire sign.

## Credits and terms

Videos and derived stills (ASL Signbank, 2026) were obtained from the public entries on [ASL Signbank](https://aslsignbank.haskins.yale.edu/). For example, [HELLO](https://aslsignbank.haskins.yale.edu/dictionary/gloss/482.html) is entry 482. Each manifest ID links in the app to `[https://aslsignbank.haskins.yale.edu/dictionary/gloss/](https://aslsignbank.haskins.yale.edu/dictionary/gloss/){id}.html`. The recordings were trimmed, muted, scaled and re-encoded, with stills extracted for previews. The media and assembled sequences are shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Retain attribution, entry links and share-alike terms. See the [source conditions](https://aslsignbank.haskins.yale.edu/about/conditions/). The source does not endorse this app.

Hochgesang, J. A., Crasborn, O., & Lillo-Martin, D. (2017–2026). *ASL Signbank*. [https://aslsignbank.com](https://aslsignbank.com) · [doi:10.6084/m9.figshare.9741788](https://doi.org/10.6084/m9.figshare.9741788).

DM Sans is distributed under the [SIL Open Font License](https://www.google.com/search?q=public/fonts/OFL.txt).

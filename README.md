# RichaGandhi.com

Static mehendi gallery. `index.html` + `assets/app.css` + `assets/app.js`, plus a generated
`data/manifest.json` that lists every photo. No framework, no build step at deploy time.

Deploy = push to `main`. GitHub Pages is set to `main` / root.

```
Images/<Category>/                 originals, full size - shown in the lightbox
Images/<Category>/thumbs/*.png     generated 600px thumbnails - shown in the grid
Images/<Category>/.gitkeep         keeps an empty category alive (auto-created/deleted)
data/manifest.json                 generated index of categories + photos
Build.command                      the generator (double-click, or `bash Build.command`)
Tools/Covers.command               optional: generate the AI intro image for a category
```

---

## 1. When you add photos

**Step 1 — drop the files into a category folder**

```
Images/Bridal/
Images/Arabic/
Images/AestheticDesigns/
Images/FigureDesigns/
Images/Kids/
Images/KarvaChauth/
```

- The folder name becomes the category name. **A brand new folder becomes a new category
  automatically** — it shows up on the home page and in the hamburger menu after a rebuild.
- **The cover photo** (the tile on the home page) is the file starting with `index_`,
  for example `index_bridal.jpg`. No `index_` file? The first photo alphabetically is used.
  The cover also leads its own gallery, so it opens the category.
- Keep filenames **ASCII, no spaces, no quotes** — e.g. `bridal_hand_01.jpg`. The camera-dump
  names currently in the repo (`IMG_4542 2.jpg`) do contain spaces; they work because the
  front-end percent-encodes each path segment, but they are untidy and break naive shell
  commands. Renaming is safe — do it before a rebuild, not after.
- Accepted: `.jpg .jpeg .png .webp`. **HEIC is skipped** (browsers cannot display it). Convert first:

  ```
  sips -s format jpeg photo.heic --out photo.jpg
  ```

  Or set iPhone → Settings → Camera → Formats → **Most Compatible**.
- Recommended: export at ~1600px on the long edge. Anything over 1.5 MB slows the lightbox
  down and the build prints a warning for it.

**Step 2 — run the generator**

```
bash Build.command            # only builds what changed
bash Build.command --force    # rebuild every thumbnail
```

It converts every original to a PNG thumbnail (600px longest side, macOS `sips`), deletes
thumbnails whose source is gone, and rewrites `data/manifest.json`. Read the summary it
prints — the warnings are worth fixing.

**Step 3 — preview**

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Check the new tile and its gallery, then press Ctrl-C.

**Step 4 — publish**

```
git add -A && git commit -m "Add <category> photos" && git push
```

Live in about a minute.

> Empty categories stay visible on purpose, with a "Photos coming soon" gallery, so the menu
> is complete before the shoot. They render a placeholder tile instead of a photo.

---

## 2. When the registrar DNS records are done

Point `richagandhi.com` at GitHub Pages. **Order matters:** the DNS records come first and
the `CNAME` file comes last, because GitHub Pages starts redirecting the
`iharshgandhi.github.io/RichaGandhi/` preview to the custom domain as soon as that file
exists. If DNS is not live yet, the preview breaks.

**Step 1 — add the records at your registrar**

Four `A` records for the apex `richagandhi.com` (an apex cannot use a CNAME):

```
185.199.108.153
185.199.109.153
185.199.110.153
185.199.111.153
```

Four `AAAA` records for the same apex:

```
2606:50c0:8000::153
2606:50c0:8001::153
2606:50c0:8002::153
2606:50c0:8003::153
```

One `CNAME` record for `www` pointing at `iharshgandhi.github.io`.

Confirm the current addresses in GitHub Docs → *Managing a custom domain for your GitHub
Pages site*. GitHub has changed these before.

**Step 2 — wait for propagation**

```
dig +short richagandhi.com
```

You should see the four addresses. This can take minutes to a few hours.

**Step 3 — create the `CNAME` file**

Create a file named `CNAME` in the repo root (no extension) containing exactly one line:

```
richagandhi.com
```

Commit and push it.

**Step 4 — set the domain in GitHub Pages**

Repo → Settings → Pages → Custom domain → `richagandhi.com` → Save. Wait for the DNS check to
report success, then tick **Enforce HTTPS** (the certificate can take up to ~24 hours).

**Step 5 — check it**

Open <https://richagandhi.com> and <https://www.richagandhi.com>. Then confirm:
- Every thumbnail loads (this proves the relative paths survive the move to the apex domain).
- The hamburger menu, back button and lightbox work.
- WhatsApp opens a chat to +91 97672 20055.

`index.html` already carries `https://richagandhi.com/` in `<link rel="canonical">`,
`og:url` and the JSON-LD block, so there is nothing to edit after cutover.

---

## 3. Thumbnail format

Thumbnails are PNG, which is lossless — no ringing artifacts on fine henna lines. Measured on
a 600px-wide mehendi photo:

| Format | Size |
| --- | --- |
| PNG | 386 KB |
| JPEG quality 85 | 111 KB |
| JPEG quality 72 | 87 KB |

PNG is about 3.5× the bytes. A 60-photo gallery is roughly 23 MB as PNG vs 6 MB as JPEG. If
the gallery ever feels slow on mobile data, change two lines near the top of `Build.command`:

```python
FORMAT = "jpeg"
FORMAT_OPTIONS = "85"
```

Then run `bash Build.command --force` — it rebuilds every thumbnail and deletes the old PNGs.
Nothing else changes; the manifest records the format.

---

## 4. AI intro covers

`Tools/Covers.command` generates the `index_1.jpeg` intro image for a category. It is a
placeholder-maker: run it while a category has no real photos, then **overwrite the file with a
real photo whenever you have one** — the site needs no other change.

```
bash Tools/Covers.command                     # fill in the covers that are missing
bash Tools/Covers.command --force             # regenerate all six
bash Tools/Covers.command --only bridal       # one category, for prompt tuning
bash Tools/Covers.command --only bridal --model google/gemini-3-pro-image
```

- Needs `OPENROUTER_API_KEY` in the environment, or it asks for the key. **The key is never
  written to disk** — do not paste it into any tracked file.
- Model is `bytedance-seed/seedream-4.5` (3:4, ~1200x1600, about $0.04 an image).
  `meta/muse-image` is the prettier model but answers *403 not available in your region* from
  here, so it is not the default.
- The prompts live in a table at the bottom of the script, one per category. Edit the text, then
  rerun with `--only <category> --force`. The shared tail in `HOUSE` holds the house style:
  palette, full-bleed, no text/watermark, hands only, clean bottom fifth (the tile's label chip
  sits there).
- Output is always a 1600px-long-edge JPEG under 1.5 MB; the script centre-crops to 3:4 if the
  model ignores `aspect_ratio`. Run `bash Build.command` afterwards.

---

## 5. Other notes

- `.nojekyll` tells GitHub Pages to serve the files as-is instead of running Jekyll.
- `Images/Sample/` is git-ignored. It is the brand sheet, not gallery content.
- Routing is hash-based (`#/bridal`), so deep links work under the `/RichaGandhi/` subpath
  without a `404.html`. All asset paths stay relative for this reason.
- The hamburger menu, cover tiles and the "empty category" placeholders are all generated from
  `data/manifest.json`. If the site looks stale after a push, run `bash Build.command` and
  check that `data/manifest.json` was committed.

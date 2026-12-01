# SellerKit Global

Five seller tools in one single-file web app for Etsy / Shopify / eBay sellers and Korean sellers shipping abroad.
`index.html` is the whole product: no build step, no CDN, no server, no account.

- **Live site:** <https://0227kkot-dev.github.io/sellerkit-global/>
- **Live checkout (Gumroad):** <https://kkotthreads.gumroad.com/l/sellerkit-global> — $19 USD, one payment, 30-day money-back guarantee
- **Free lead magnet (Gumroad):** <https://kkotthreads.gumroad.com/l/free-seller-tools> — $0 / pay what you want, points at the two free tools and upsells the launch pass
- **Live file:** `index.html` (single file, ~405 KB, fonts embedded as base64)
- **Source parts:** `parts/` → assembled by `build.py`
- **Tests:** `test/round1.py`, `test/round2.py`, `test/round3.py`, `test/checkout_faq.py` (Playwright + Chromium headless)

## The five tabs

| Tab | Free | Launch pass (PRO) |
|---|---|---|
| **Print pack** — 5 print ratios at 300 DPI, crop offset per ratio, watermarked preview, framed room mockup | 2:3 file, preview + mockup on screen | all five files + 7-file ZIP |
| **CSV Bridge** — eBay/Etsy export → Shopify product CSV | every row, unlimited | same (free for everyone) |
| **Shop QR & thank-you card** — A6 card or 4×6 thank-you card / packing slip, discount code | one card or 4×6 | order CSV → A4 4-up sheets or a 4×6 card per order |
| **Size & care card** — inch ↔ cm, care symbols, three themes, 1080×1080 | every theme, unlimited | same (free for everyone) |
| **Batch photo sorter** — rotate, mosaic over price tags, item groups, rename | 8 photos | 30 photos + ZIP, 2000/1500/original px, JPG quality |

## Facts the UI must keep true

- **No network at runtime.** No fetch, no CDN, no analytics, no external font or image. The only data URIs are the embedded fonts and the favicon. `test/round1.py` fails if any request leaves the page.
- **PRO key:** `SELLER-PRO-26`, saved in `localStorage` (`sellerkit.pro`). The hint only appears with `?demo=1`.
- **Checkout button is live.** `#checkoutBtn` in the PRO window opens the Gumroad product in a new tab (`CHECKOUT_URL` in `parts/04_app_core.js`), in both languages, and prints the URL as a fallback link. Nothing is charged inside the page.
- **Price message:** "Launch Price $19 · Regular $39 (Price increasing soon)" in both languages — "런칭 특가 $19 · 정가 $39 (곧 인상 예정)". One payment, no subscription. Checkout is Gumroad only (USD $19, converted by the card issuer); there is no KRW/Littly price any more.
- **Three clarifications kept in the FAQ** (added after review): 300 DPI is a file tag and does not add pixels; the 4×6 layout is a thank-you card / packing slip, not a carrier shipping label; "unlimited" means no row or export limit, bounded only by the browser's memory.
- **Print exports carry 300 DPI** in the JFIF APP0 header (`art_2x3_24x36in_300dpi.jpg`).
- **Sample artwork:** `#t1Sample` ("Try sample artwork" / "샘플 그림으로 해보기") draws a 2400 × 3600 botanical poster on an in-page canvas — no bundled photo, no network — so a first-time visitor can try all five ratios, the crop offset, the 2:3 download and the mockup without a file.
- **Framed room mockup:** `draw1Mockup()` paints a 2000 × 2000 living-room scene (warm wall, floating shelf, books, ceramic vase, soft shadows) with the uploaded art inside a wood / black / white frame and a white mat. The preview renders free; the JPG download and the ZIP copy are PRO. The ZIP is seven files: five ratios, the 2000 × 2000 preview and `<slug>_framed_mockup_2000x2000.jpg`.
- **QR codes are generated in-page** (byte mode, ECC M, versions 1–20, mask chosen by penalty score). No library.
- **Review wording:** the QR card never offers a reward for a review — the discount is a plain thank-you, per Etsy's rules.
- **Brand preset** (`sellerkit.brand`) feeds the print watermark, the QR card's shop name/URL and the size card's shop name.
- **Photo sorter free limit is eight** (`maxPhotos()` returns 8 without PRO), matching "8 photos free" / "사진 8장 무료" on the photo tab chip, the compare table and the free price card.
- Files are prepared at up to 2000 px on the long side in the photo sorter unless another size is chosen.

## Build

```bash
python3 build.py            # parts/ → index.html
```

`build.py` concatenates `parts/00…07` files in order (fonts → CSS → body → i18n → core → tools → init) and writes the single HTML file.

## Test

```bash
export LD_LIBRARY_PATH=/workspace/.cache/chrome/sysroot/usr/lib/x86_64-linux-gnu
python3 test/round1.py      # every feature with real files (90 checks)
python3 test/round2.py      # free limits, edge cases, EN/KO, 390 px mobile (56 checks)
python3 test/round3.py      # buyer journey, QR decoding, deliverable screenshots (44 checks)
python3 test/checkout_faq.py  # Gumroad checkout wiring + the three clarification FAQs, EN/KO (15 checks)
```

Round 3 writes the report screenshots to `/workspace/downloads/sellerkit-global-{landing,ko,csv,qr}.png`.
Tests decode generated QR codes with OpenCV, read JPEG DPI with Pillow, and unzip every archive.

## Layout

```
index.html        built single-file app
build.py          parts → index.html
parts/
  fonts.css       Inter + Instrument Serif (base64, no network)
  01_style.css    design system 
  02_body.html    markup (bilingual via data-i18n keys)
  03_i18n.js      EN/KO dictionaries
  04_app_core.js  i18n plumbing, ZIP writer, QR encoder, licence, brand preset
  05_tools_a.js   Print pack + CSV Bridge
  06_tools_b.js   QR cards, size & care, photo sorter
  07_init.js      boot
test/             Playwright suites, fixtures, screenshots
```

## Privacy

Everything runs in the page. The tools read files with the File, Image and Canvas APIs only; closing the tab discards them.
`localStorage` holds just three things: the licence flag, the language, and the optional brand preset.

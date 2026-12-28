# Merhi Precious Metals Trading

A demo website for Merhi (Hlaliyeh, Saida): gold and silver at the live price, in English and Arabic.
Plain HTML, CSS and JavaScript. No build step: open `index.html`, or deploy the folder as it is.

## What is on the page

- **Opening**: the Merhi mark assembles (M, the three flowing bars of the E, R, H, I), a gold hairline, then the screen parts. It plays once per visit and never with reduced motion. A click or a key ends it early.
- **The mark**: redrawn as shapes in `index.html` (`<merhi-logo>`). The bars of the E keep moving wherever the mark is shown.
- **Hero**: a cast kilo block of gold and one of silver in 3D, both struck with MERHI, swapping with the transition first built for Sama Jewelry, and free to roll by hand in every direction (the block spins down into the glass, the lights sweep, the next one spins up). Gold / Silver buttons under it, and the live value of the kilo on show.
- **Live prices**: gold and silver per ounce, per gram and per kilo, gold per gram by karat, a moving tape, and a candlestick chart (TradingView's free chart widget, OANDA spot gold and silver) with 15m, 1H, 4H and 1D.
- **Light and dark**: the button in the header switches the look and remembers it. The hero and the opening stay dark in both, because the blocks are lit for the dark.
- **Calculator**: metal, weight, unit; the value follows the live price.
- **Products**: two pictures (a stack of gold blocks and a floor of silver blocks, rendered from the same 3D blocks, so they carry the MERHI stamp), then the four ranges from merhi.trading. Each piece shows its metal value now and opens an order sheet that writes the WhatsApp message.
- **About, questions, contact** with a map. About carries two real photographs of bullion coins and bars by Zlaťáky.cz, loaded from Unsplash (free to use under the Unsplash License; credited under the pictures). Replace them with Merhi's own photos when there are some.
- **Background**: slow violet, teal and gold mist with fine gold dust that drifts with the scroll.

## The live price

`assets/js/site.js` asks `/api/spot` every 15 seconds. `api/spot.js` is a small relay (a Vercel function) that reads
gold and silver from gold-api.com and caches the answer for a few seconds. If the relay is not there, the page asks
gold-api.com directly; if nothing answers, it shows the last price it knew and says "Last known price".

## Where to edit

| What | Where |
| --- | --- |
| Texts in both languages, products, contact details | `assets/js/data.js` |
| Colours, type, layout, animations | `assets/css/site.css` |
| Behaviour (prices, calculator, order sheet) | `assets/js/site.js` |
| The 3D blocks | `src/blocks.js`, bundled into `assets/js/blocks.js` |

To rebuild the blocks after editing `src/blocks.js` (needs `three` and `esbuild`):

```
npx esbuild src/blocks.js --bundle --format=iife --minify --target=es2020 --outfile=assets/js/blocks.js
```

## To confirm with Merhi before this goes live

- **Product sizes** are a sample of each range (the counts are the ones on merhi.trading). Replace them with the real list.
- **Prices** shown are the metal value at the spot price. The shop price with its premium is not on the page; it is confirmed on WhatsApp.
- **The coins** are generic sizes; the real coins and their fineness need to come from Merhi.
- **The Arabic name** is written مرعي.
- **The logo** was redrawn for this demo, in light colours for the dark background. Use the original file when there is one.
- **Opening hours** are not on their site, so there are none here.
- The page is marked `noindex` and the footer says it is a demo. Remove both at launch.

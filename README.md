# UK Time Translator

`UK Time Translator` is a Manifest V3 Chrome extension that scans a page for common time formats and appends the UK equivalent using the `Europe/London` timezone. That means the output automatically flips between `GMT` and `BST` based on the event date without you maintaining daylight-saving rules yourself.

## What it does

- Detects common patterns such as `3pm ET`, `9:30 AM PST`, `14:00 CET`, and `18 UTC+2`
- Uses nearby dates like `Apr 15, 3pm ET`, `3pm ET on 15 December 2026`, and `2026-12-01 14:30 CET` so winter events convert to `GMT` and summer events convert to `BST`
- Supports time ranges such as `9am-5pm ET`, `11pm-1am ET`, and `9 to 5 ET`
- Adds a small inline annotation such as `UK: 8:00 PM BST`
- Tracks DOM changes, so it still works on many single-page apps and dynamic dashboards
- Lets you turn translation on or off from the popup and manually rescan the current tab

## Supported timezone tokens

The current version recognises these tokens:

- `UTC`, `GMT`, `BST`
- `PT`, `PST`, `PDT`
- `MT`, `MST`, `MDT`
- `CT`, `CST`, `CDT`
- `ET`, `EST`, `EDT`
- `CET`, `CEST`
- `EET`, `EEST`
- `JST`, `KST`
- `AEST`, `AEDT`, `ACST`, `ACDT`
- Offset forms such as `UTC+2`, `UTC-05:00`, `GMT+1`

## Tradeoffs in this version

- It only translates times that include an explicit timezone token.
- It uses the current date in the source timezone when a page shows only a time and no date nearby.
- Numeric dates are only used when they are unambiguous, such as `15/04/2026` or `04/15/2026`. Ambiguous forms like `04/05/2026` are ignored on purpose.
- Abbreviations like `CST` are inherently ambiguous globally. In this extension, `CST` is treated as US Central Standard Time.
- It intentionally avoids editing form fields, code blocks, and contenteditable elements.

## Load it in Chrome

1. Open `chrome://extensions`
2. Turn on **Developer mode**
3. Click **Load unpacked**
4. Select this folder:

```text
C:\Users\Jordan\Desktop\Projects\uk-time-translator-extension
```

## Files

- `manifest.json`: extension manifest
- `content.js`: page scanning and UK conversion logic
- `content.css`: inline annotation styling
- `popup.html`, `popup.css`, `popup.js`: popup UI and controls

## Next improvements

- Add an options page so you can enable or disable specific timezone families
- Support more date layouts and locale-specific numeric-date preferences
- Add icons and publish metadata for the Chrome Web Store

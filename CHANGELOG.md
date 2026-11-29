# Changelog

## 0.0.1
- Initial read-only reader and diagnostic probe; no server name mutations.

## 0.0.2
- Replace undocumented ownText() with supported HTML methods; parse response once; isolate diagnostic steps.

## 0.0.3
- Parse numeric alignment pairs directly (accept trailing commas, preserve duplicate boundaries); add on-device regression probe; inspect all folders.

## 0.0.4
- Match captured browser GET /name/check: omit null chapterPart, retain empty nameCn, encode spaces as +, send chapter Referer and JSON Accept. Log HTTP status. No writes.

## 0.0.5
- Add explicitly started, fixed-target COMMON Add Name test; preflight, no overwrite, one POST and independent verification. Keep diagnostics read-only.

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

## 0.0.6
- Case-insensitive Vietnamese search; controlled add checks the previously verified Chinese key directly instead of requiring the old translation after deletion. Log explicit stop reason. Preserve permission, duplicate and post-verification gates.

## 0.0.7
- General Add/Edit/Delete and read-only preview, COMMON/INDIV, old value and delete confirmation gates, independent verification.
- Restore home, genre, listing, search, detail, page and TOC routes based on observed Alex extension contracts; explicit HTML GET requests.


## 0.0.12.1
- Allow chapter-scoped name/check with a known Chinese key and indexes -1/-1; skip text alignment for Chinese keys or explicit `@name 中文` lookups.
- Keep Vietnamese-only lookup on the existing alignment path; retain folder selection, POST locks and verification.

## 0.0.12.2
- Run Name Commands supports global extension settings via an explicit Name Command field and the last confirmed reader chapter.
- Global lookup and selection sessions are isolated from native dictionary processing, require the same chapter before writes, and retain COMMON/INDIV verification and uncertain-POST locks.
- Never execute stale native_watch snapshots; global settings do not read or write the native dictionary.

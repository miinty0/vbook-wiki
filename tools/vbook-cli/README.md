# WikiCV vBook CLI

Adapted workflow from the Datbi tool in branch tool-của-datbi (original retained there). Uses the current documented vBook Developer Server POST API instead of the legacy raw TCP GET protocol. No additional HTTP file server, no npm dependencies, optional icon, complete manifest and scripts, explicit HTTP/response errors, configurable timeout. Requires Node.js 18+ and a compatible vBook Developer Server.

From repository root in PowerShell:

```powershell
node tools/vbook-cli/index.js validate
node tools/vbook-cli/index.js connect --url http://127.0.0.1:8080
node tools/vbook-cli/index.js docs
node tools/vbook-cli/index.js test-catalog
node tools/vbook-cli/index.js test-config
node tools/vbook-cli/index.js test-search --query "+Xuyên nhanh +Nữ công"
node tools/vbook-cli/index.js test-genre
node tools/vbook-cli/index.js debug src/search.js --input "+Xuyên nhanh +Nữ công" --input "1"
```

Use the address shown by Developer Server; for phone use its LAN address, not localhost. Copy .env.example to .env in this directory if desired. Do not commit .env or cookies. Server has no token; use trusted LAN only and turn it off afterward.

On compatible Windows versions use `start /wait "" "C:\path\vBook.exe" dev start --port 8080` from cmd.exe (or enable developer server in app). Run connect first. No legacy protocol fallback: if routes return 404, use the app's documented version or report the result.

`install` explicitly installs a separate development copy and preserves existing dev settings by name/author; configure its own cookie and filters in app. `test` uses that dev copy's settings if installed, not necessarily production settings. `test-config` verifies schema, not actual UI. `build` overwrites plugin.zip unless --out supplied. `test-all` is read-only and intentionally stops before chap.js, because chapter loading may write WikiCV names. Do not run mutation scripts in debug without explicit intent.

Local tests: `node --test tools/vbook-cli/test.js`. Device tests require a reachable device. No actual device test executed by the integration author.

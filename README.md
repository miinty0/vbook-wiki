# WikiCV Plus — v0.0.1 Experimental

Private iOS-first proof of concept. No server-side name writes. Install the ZIP only if your vBook build accepts local extensions. Open extension settings, enter a chapter URL in probeUrl, optionally your own WikiCV cookie (never commit or share it), set probeText, then run Kiểm tra WikiCV Plus. If mapping count is zero, inspect the website's legitimate Add Name activation token and enter it in editToken. Try the reader's Sửa / Riêng function and rerun diagnostics from book context to check whether localBook.getNames reflects the change. No automatic synchronization.

Known limitations: multipart chapters, edit-mode token discovery, chapter text normalization, iOS action availability, and reading/TOC behavior are unverified on device. Only first name folder is counted in this probe. No native reader hook, folder selector or write API yet. Same source domain as Alex may cause routing conflicts; select the experimental source explicitly if possible.

References (protocol observations, independently written implementation):
- https://github.com/alexsonxxx/vbook/tree/main/extensions/wikicv
- https://github.com/BaoBao666888/Novel-Downloader5/blob/main/tools/TruyenWikiDich_Get_Names.user.js
- https://github.com/kychitoge/vbook-ext/blob/main/docs/extension-api.md

Source licenses not verified; do not redistribute third-party source. No credentials in repo.

Version 0.0.2: diagnostic logs START/OK/FAIL by stage. No book context is normal from global extension settings.

Version 0.0.5: controlled write action only for the original test book/chapter and the exact pair 陈墨=Trần Mặc in COMMON. Start explicitly authorizes the one add. Requires current lookup and COMMON admin permission, refuses existing names, then re-reads the server list. Cookie jar behavior may retain selected folder; inspect folder settings after test. No general edit/delete or automatic sync.

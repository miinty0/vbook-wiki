load("config.js");
load("alignment.js");
load("bridge.js");
load("watch.js");
load("manage.js");
load("commands.js");
load("folders.js");
load("auto_names.js");
function execute(url){try{
url=urlOf(url);var c=configuredCookie(),applied=readerCookie(url,c),r=request(url,{},editKey(url),url,applied),rec=chapterRecord(r,url);
rememberBookId(url,rec.bookId);
if(c)try{autoSelectRead(rec.bookId,url,false);}catch(e){try{Log.log("SELECT NAMES: "+str(e.message||e));}catch(ignored){}}
var desired=readerCookie(url,c);
if(desired!==applied){var next=chapterRecord(request(url,{},editKey(url),url,desired),url);if(next.bookId!==rec.bookId)throw Error("Book ID changed");rec=next;}
saveRecord(rec);
try{bridgeRemember(rec);if(editSyncEnabled()){try{watchRemember(rec);}catch(e){Log.log("WATCH: "+str(e.message||e));}cmdProcess(rec);}}catch(e){try{localStorage.setItem('native_watch_last_error',str(e.message||e));}catch(ignored){}}
return Response.success(rec.content);
}catch(e){return Response.error(str(e.message));}}
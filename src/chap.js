load("config.js");
load("alignment.js");
load("bridge.js");
load("watch.js");
load("manage.js");
load("commands.js");
load("local_name_probe.js");
function execute(url){try{
url=urlOf(url);var probeRead=false;
try{var pendingProbe=lnpRead(LNP_REQUEST);if(pendingProbe&&((pendingProbe.mode==="read"&&pendingProbe.anyBook===true)||(pendingProbe.mode==="test"&&pendingProbe.byDebugBook===true)))probeRead=lnpOnChapter({url:url});}catch(e){try{Log.log("PROBE ERROR "+lnpError(e));}catch(ignored){}}
var c=configuredCookie(),applied=readerCookie(url,c),r=request(url,{},editKey(url),url,applied),rec=chapterRecord(r,url);
rememberBookId(url,rec.bookId);
var desired=readerCookie(url,c);
if(desired!==applied){var next=chapterRecord(request(url,{},editKey(url),url,desired),url);if(next.bookId!==rec.bookId)throw Error("Book ID changed");rec=next;}
saveRecord(rec);
try{bridgeRemember(rec);if(!probeRead&&!lnpOnChapter(rec)){watchRemember(rec);cmdProcess(rec);}}catch(e){try{localStorage.setItem('native_watch_last_error',str(e.message||e));}catch(ignored){}}
return Response.success(rec.content);
}catch(e){return Response.error(str(e.message));}}
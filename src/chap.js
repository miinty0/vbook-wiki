load("config.js");
load("alignment.js");
function execute(url){try{
url=urlOf(url);var r=request(url,{},editKey(url)),rec=chapterRecord(r,url);
saveRecord(rec);
return Response.success(rec.content);
}catch(e){return Response.error(str(e.message));}}
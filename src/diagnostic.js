load("config.js");
load("alignment.js");
load("names.js");
function execute(){
var info=null;
try{info=localBook.getInfo();var n=localBook.getNames();Log.log("localBook: "+!!info+"; names: "+JSON.stringify(n||{}));}catch(e){Log.log("localBook unavailable");}
try{
var url=typeof probeUrl==="undefined"?"":str(probeUrl).trim();
if(!url&&info){var toc=localBook.getTableOfContent(),idx=Number(info.lastReadChapterIndex)||0;if(toc[idx])url=str(toc[idx].path);}
if(!url)return Response.error("Nhập URL chương vào cài đặt rồi chạy lại.");
url=urlOf(url);
var token=editKey(url),rec=chapterRecord(request(url,{},token),url);
Log.log("Mapping count: "+rec.align.length+"; bookId: "+!!rec.bookId+"; chapterId: "+!!rec.chapterId+"; edit token: "+!!token);
saveRecord(rec);
if(rec.bookId){var fs=folders(rec.bookId);Log.log("Folders: "+JSON.stringify(fs));if(fs.length){var n1=getNames(rec.bookId,fs[0].id);Log.log("First folder: "+JSON.stringify(n1));}}
var word=typeof probeText==="undefined"?"":str(probeText).trim(),rr=ranges(rec,word);
Log.log("Candidates: "+JSON.stringify(rr));
if(rr.length&&rr[0].exact&&rec.chapterId&&rec.bookId){
var x=rr[0],j=request("/name/check",{bookId:rec.bookId,nameCn:"",nameVi:x.vi,chapterId:rec.chapterId,nameCnStartIndex:String(x.start),nameCnEndIndex:String(x.end),listType:"1"},token).json();
if(j&&j.err===0&&j.data)Log.log("Lookup: "+JSON.stringify({cn:j.data.name_cn,cv:j.data.name_cv,exists:j.data.exists}));else Log.log("Lookup failed");
}
return Response.success("Read-only diagnostic finished");
}catch(e){return Response.error(str(e.message));}
}
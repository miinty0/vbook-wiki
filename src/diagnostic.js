load("config.js");
load("alignment.js");
load("names.js");
function execute(){
var info=null,rec=null,url="",token="",fail=0;
function step(label,fn){Log.log("START "+label);try{var x=fn();Log.log("OK "+label);return x;}catch(e){fail++;Log.log("FAIL "+label+": "+str(e.message||e));return null;}}
Log.log("WikiCV Plus v0.0.6");
step("localBook",function(){info=localBook.getInfo();Log.log("Book context: "+!!info);if(info)Log.log("Names: "+JSON.stringify(localBook.getNames()||{}));});
step("URL",function(){url=typeof probeUrl==="undefined"?"":str(probeUrl).trim();if(!url&&info){var toc=localBook.getTableOfContent(),idx=Number(info.lastReadChapterIndex)||0;if(toc[idx])url=str(toc[idx].path);}if(!url)throw Error("Nhập URL chương");url=urlOf(url);token=editKey(url);Log.log("Edit token available: "+!!token);});
var raw=null,doc=null;
if(url)raw=step("GET chapter / text",function(){var r=request(url,{},token);Log.log("HTTP "+r.status);var h=str(r.text());Log.log("HTML length: "+h.length);return h;});
if(raw)doc=step("Html.parse",function(){return Html.parse(raw);});
if(doc)step("chapter paragraphs",function(){var body=first(doc,"#bookContentBody");Log.log("Paragraph count: "+body.select("p").size());Log.log("Content length: "+str(body.html()).length);});
if(raw)step("alignment parser self-test",function(){var a=readAlignment("var alignIndexes = [[98,30],[98,31],[106,33],];");if(a.length!==3||a[1][1]!==31)throw Error("Trailing comma test failed");var r=ranges({text:new Array(99).join(" ")+"Trần Mặc ",align:a},"Trần Mặc");if(!r.length||r[0].start!==31||r[0].end!==33)throw Error("Duplicate boundary test failed");});
if(raw)rec=step("chapterRecord",function(){var a=chapterRecord({text:function(){return raw;}},url);Log.log("Mapping count: "+a.align.length+"; bookId: "+!!a.bookId+"; chapterId: "+!!a.chapterId+"; text length: "+a.text.length);return a;});
if(rec)step("local cache",function(){Log.log("Saved: "+!!saveRecord(rec));});
var id=rec?rec.bookId:(raw?variable(raw,"bookId"):"");
if(id){var fs=step("Get folders",function(){var a=folders(id);Log.log("Folders: "+JSON.stringify(a));return a;});if(fs)for(var fi=0;fi<fs.length;fi++){(function(folder){step("Get names "+folder.label,function(){Log.log(JSON.stringify(getNames(id,folder.id)));});})(fs[fi]);}}
if(rec)step("Map and lookup",function(){var word=typeof probeText==="undefined"?"":str(probeText).trim(),rr=ranges(rec,word);Log.log("Candidates: "+JSON.stringify(rr));if((!rr.length||!rr[0].exact)&&rec.bookId==="6b0be4113ccb721a28476db6"&&rec.chapterId==="6b0be421c42c447975eb9282"&&word.toLowerCase()==="trần mặc"){var direct=request("/name/check",{bookId:rec.bookId,nameCn:"陈墨",nameVi:word,listType:"1"},token,url);Log.log("Known CN lookup HTTP "+direct.status);if(!direct.ok)throw Error("Known CN lookup HTTP "+direct.status);var dj=direct.json();if(dj&&dj.err===0&&dj.data)Log.log("Lookup (known CN): "+JSON.stringify({cn:dj.data.name_cn,cv:dj.data.name_cv,exists:dj.data.exists}));else throw Error("Known CN lookup failed");return;}if(!rr.length||!rr[0].exact||!rec.chapterId||!rec.bookId){Log.log("Lookup skipped: missing exact mapping or IDs");return;}var x=rr[0];Log.log("Lookup indices: "+x.start+" -> "+x.end);var response=request("/name/check",{bookId:rec.bookId,nameCn:"",nameVi:x.vi,chapterId:rec.chapterId,nameCnStartIndex:String(x.start),nameCnEndIndex:String(x.end),listType:"1"},token,url);Log.log("name/check HTTP "+response.status);if(!response.ok)throw Error("name/check HTTP "+response.status);var j=response.json();if(j&&j.err===0&&j.data)Log.log("Lookup: "+JSON.stringify({cn:j.data.name_cn,cv:j.data.name_cv,exists:j.data.exists}));else throw Error("name/check err="+(j?j.err:"empty"));});
return fail?Response.error("Diagnostic completed with "+fail+" failed step(s); see log"):Response.success("Diagnostic completed; see log");
}
load("config.js");
load("bridge.js");
load("alignment.js");
load("manage.js");
function execute(){try{
    Log.log("WikiCV Plus v0.0.9.2 | lookup last");
    var ctx=bridgeRead(BRIDGE_KEY);if(!ctx||!ctx.url)throw Error("Tải chương mới trước");
    var word=typeof probeText==="undefined"?"":str(probeText).trim();if(!word)throw Error("Nhập Từ tiếng Việt cần tra");
    var url=ctx.readerCandidate||ctx.url;if(bookUrl(url)!==bookUrl(ctx.url))throw Error("Ngữ cảnh không cùng truyện");
    Log.log("Candidate chapter (confirm): "+url);
    var c=readerCookie(url,configuredCookie()),t=editKey(url),raw=str(request(url,{},t,url,c).text()),mapped=mappingPage(url,raw,t,c),rec=chapterRecord({text:function(){return mapped.raw;}},url);
    if(rec.bookId!==ctx.bookId||!rec.chapterId)throw Error("Book ID mismatch");
    var rr=ranges(rec,word);if(!rr.length)throw Error("Không tìm thấy từ trong chương ứng viên");
    if(rr.length>=20)throw Error("Có >=20 vị trí, cần tra thủ công");
    var h=targetHeaders(rec.bookId,"COMMON",url);h.Cookie=withEditCookie(c,mapped.token);
    var keys={},out=[];
    rr.forEach(function(x){if(!x.exact)throw Error("Mapping không chính xác");var a=checkedName(rec.bookId,"",x.vi,"1",h,{chapterId:rec.chapterId,start:x.start,end:x.end});if(!a.name_cn)throw Error("Thiếu chữ Hán");if(!keys["$"+a.name_cn]){keys["$"+a.name_cn]=true;out.push({cn:a.name_cn,hv:a.name_cv,pinyin:a.name_py,suggest:a.suggest_name,exists:a.exists});}});
    out.forEach(function(x){Log.log("LOOKUP: "+JSON.stringify(x));});
    return Response.success("Tìm được "+out.length+" chữ Hán ứng viên; không gửi POST.");
}catch(e){Log.log("STOP: "+str(e.message||e));return Response.error(str(e.message||e));}}
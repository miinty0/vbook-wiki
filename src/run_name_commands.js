load("config.js");
load("alignment.js");
load("bridge.js");
load("manage.js");
load("commands.js");
load("global_name_commands.js");
function execute(){
try{
    if(!editSyncEnabled())throw Error("Bật Edit Name sync trước");
    var info=null;
    try{if(typeof localBook!=="undefined"&&localBook)info=localBook.getInfo();}catch(e){}
    if(!info||!info.id)return globalNameRun();
    var toc=localBook.getTableOfContent()||[],idx=Number(info.lastReadChapterIndex),ch=null;
    if(info.lastReadChapterIndex==null||!isFinite(idx)||idx<0)throw Error("Chưa xác định chương đang đọc");
    for(var i=0;i<toc.length;i++)if(toc[i].position!=null&&Number(toc[i].position)===idx&&toc[i].path){ch=toc[i];break;}
    if(!ch&&toc[idx]&&toc[idx].path)ch=toc[idx];
    if(!ch)throw Error("Không tìm thấy chương đang đọc trong mục lục");
    var url=urlOf(str(ch.path)),c=readerCookie(url,configuredCookie());
    var rec=chapterRecord(request(url,{},editKey(url),url,c),url);
    if(!/^[a-f0-9]{24}$/i.test(rec.bookId)||! /^[a-f0-9]{24}$/i.test(rec.chapterId))throw Error("Không xác định ID truyện/chương");
    rememberBookId(url,rec.bookId);saveRecord(rec);bridgeRemember(rec);
    var ctx=bridgeRead(BRIDGE_KEY);
    if(!ctx||ctx.localId!==str(info.id)||ctx.readerMatches!==true||ctx.url!==url)throw Error("Ngữ cảnh chương không khớp; dừng");
    var before=cmdLoad(str(info.id)),start=Date.now();
    var n=cmdProcess(rec,20);
    var state=cmdLoad(str(info.id)),d=cmdDict(),pending=Object.keys(d).filter(function(k){return cmdLookup(d[k])||cmdDirect(d[k]);}).length;
    state.log.filter(function(x){return x.at>=start;}).forEach(function(x){Log.log(x.message);});
    var locked=state.sessions.filter(function(x){return x.status==="post-locked"||x.status==="verified-local-pending";});
    locked.forEach(function(x){Log.log("LOCKED "+x.word+" | "+x.status+" | "+str(x.error));});
    return Response.success("Đã thử "+n+" lệnh | Lệnh trực tiếp còn: "+pending+" | Phiên khóa: "+locked.length+". Xem log; nếu còn lệnh, kiểm tra lỗi hoặc mở chương chứa từ rồi chạy lại.");
}catch(e){Log.log("STOP "+str(e.message||e));return Response.error(str(e.message||e));}
}

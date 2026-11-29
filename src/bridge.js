// Local context only. Never put chapter IDs, text or auth credentials in probe cookie.
var BRIDGE_KEY="lookup_bridge_context_v1",BRIDGE_MARK="lookup_bridge_marker_v1",BRIDGE_COOKIE="vbook_wiki_bridge_probe";
function bridgeRead(k){var v=localStorage.getItem(k);return v?JSON.parse(str(v)):null;}
function bridgeCookieValue(){
    var c=str(localCookie.getCookie()),m=/(?:^|;\s*)vbook_wiki_bridge_probe=([^;]*)/.exec(c);
    return m?m[1]:"";
}
function bridgeSetProbe(){
    var marker="vbp-"+Date.now().toString(36)+"-"+Math.floor(Math.random()*16777216).toString(36);
    localCookie.setCookie(BRIDGE_COOKIE+"="+marker+"; path=/; max-age=600; Secure; SameSite=Lax");
    var p={marker:marker,at:Date.now(),expires:Date.now()+600000,jarMatch:bridgeCookieValue()===marker};
    localStorage.setItem(BRIDGE_MARK,JSON.stringify(p));return p;
}
function bridgeRemember(rec){
    // A content fetch can be prefetch/download; this is a candidate, not proof of the active chapter.
    if(!rec||!/^[a-f0-9]{24}$/i.test(rec.bookId)||!/^[a-f0-9]{24}$/i.test(rec.chapterId))return;
    var ctx={url:rec.url,bookId:rec.bookId,chapterId:rec.chapterId,at:Date.now(),mappingCount:rec.align.length,bookContext:false};
    try{
        var info=localBook.getInfo();
        if(info&&info.id){
            ctx.bookContext=true;ctx.localId=str(info.id);ctx.lastReadIndex=info.lastReadChapterIndex;
            var toc=localBook.getTableOfContent()||[],idx=Number(info.lastReadChapterIndex),ch=null;
            if(info.lastReadChapterIndex!=null&&isFinite(idx)&&idx>=0){
                for(var i=0;i<toc.length;i++)if(toc[i].position!=null&&Number(toc[i].position)===idx&&toc[i].path){ch=toc[i];break;}
                if(!ch&&toc[idx]&&toc[idx].path)ch=toc[idx];
            }
            if(ch){ctx.readerCandidate=urlOf(str(ch.path));ctx.readerMatches=ctx.readerCandidate===rec.url;}
            try{var n=localBook.getNames();ctx.privateNameCount=n&&typeof n==="object"?Object.keys(n).length:null;}catch(e){ctx.privateNameCount=null;}
        }
    }catch(e){ctx.contextError=str(e.message||e);}
    localStorage.setItem(BRIDGE_KEY,JSON.stringify(ctx));
    // Only write a non-secret marker, and only when explicitly enabled.
    if(typeof bridgeProbe!=="undefined"&&str(bridgeProbe)==="true"){
        try{var old=bridgeRead(BRIDGE_MARK);if(!old||old.expires<=Date.now()||bridgeCookieValue()!==old.marker)bridgeSetProbe();}catch(e){}
    }
}
function bridgeAction(mode){
try{
    Log.log("WikiCV Plus v0.0.9.2 | "+mode);
    if(mode==="clear"){
        localStorage.removeItem(BRIDGE_KEY);localStorage.removeItem(BRIDGE_MARK);
        localCookie.setCookie(BRIDGE_COOKIE+"=; path=/; max-age=0; Secure; SameSite=Lax");
        Log.log("Marker in extension jar after clear: "+(bridgeCookieValue()?"present":"absent"));
        return Response.success("Đã xóa ngữ cảnh và marker phía extension");
    }
    var ctx=bridgeRead(BRIDGE_KEY);
    Log.log("Last fetched chapter: "+JSON.stringify(ctx));var err=localStorage.getItem("native_watch_last_error");if(err)Log.log("Last watch error: "+str(err));
    if(!ctx)Log.log("Chưa có ngữ cảnh: cần tải chương mới, không chỉ mở chương cache.");
    var p=mode==="probe"?bridgeSetProbe():bridgeRead(BRIDGE_MARK);
    if(p){
        Log.log("Probe marker: "+p.marker);
        Log.log("Probe expired: "+(p.expires<=Date.now()));
        Log.log("Extension cookie jar match: "+(bridgeCookieValue()===p.marker));
    }else Log.log("Probe marker: none");
    return Response.success(mode==="probe"?"Đã đặt marker thử nghiệm. Kiểm tra trong WebView tra cứu.":"Xem log ngữ cảnh chương.");
}catch(e){Log.log("STOP: "+str(e.message||e));return Response.error(str(e.message||e));}
}

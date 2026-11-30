// Resolve concrete INDIV folder ID for reading; never change server name entries.
function autoSelectRead(id,url,force){
    if(!configuredCookie())return [];
    var key=autoReadKey(id),cached=localStorage.getItem(key);
    if(cached&&!force)return autoReadIds(id);
    var t={id:id,url:url},c=configuredCookie(),fs=folderList(t,c),ids=[];
    if(fs.some(function(x){return x.id==="COMMON";}))ids.push("COMMON");
    var indiv=fs.filter(function(x){return x.indiv||x.id==="INDIV";});
    if(indiv.length>1)throw Error("Nhiều bộ INDIV; không chọn tự động");
    if(indiv.length)ids.push(indiv[0].id);
    if(!ids.length)throw Error("Không tìm thấy COMMON hoặc INDIV");
    var checked=folderList(t,withFolderCookie(c,id,ids)).filter(function(x){return x.checked;}).map(function(x){return x.id;});
    if(checked.length!==ids.length||ids.some(function(x){return checked.indexOf(x)<0;}))throw Error("Server chưa xác nhận lựa chọn đọc");
    localStorage.setItem(key,JSON.stringify(ids));return ids;
}
function autoNamesAction(){
    try{
        var ctx=bridgeRead(BRIDGE_KEY);
        if(!ctx||!ctx.bookId||!ctx.url)return Response.success("Mặc định đọc COMMON + INDIV. Mở một chương mới bằng WikiCV Plus rồi chạy Select Names để xem quyền của truyện.");
        var ids=autoSelectRead(ctx.bookId,ctx.url,true),p=cmdFolderPolicy(ctx.bookId,ctx.url,"");
        Log.log("READ "+JSON.stringify(ids));
        Log.log("COMMON | canEdit="+p.COMMON.canEdit);
        Log.log("INDIV | canEdit="+p.INDIV.canEdit);
        var writable=["COMMON","INDIV"].filter(function(k){return p[k].canEdit;});
        Log.log("WRITE ELIGIBLE "+JSON.stringify(writable));
        if(ctx.localId){var state=cmdLoad(ctx.localId);state.sessions.filter(function(x){return x.status==="post-locked"||x.status==="verified-local-pending";}).forEach(function(x){Log.log("LOCKED "+JSON.stringify({word:x.word,cn:x.cn,folder:x.folder,status:x.status,final:x.final,error:x.error}));});}
        return Response.success("Đọc: "+ids.join(", ")+" | Có quyền ghi: "+(writable.join(", ")||"Không có")+" | Tải chương mới để áp dụng.");
    }catch(e){Log.log("STOP "+str(e.message||e));return Response.error(str(e.message||e));}
}

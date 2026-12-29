// Global extension settings lack a live localBook dictionary. Never execute cached watch entries.
// Explicitly entered commands are scoped to the last confirmed reader chapter.
function globalNameContext(){
    var ctx=bridgeRead(BRIDGE_KEY);
    if(!ctx||!ctx.localId||ctx.bookContext!==true||ctx.readerMatches!==true||ctx.url!==ctx.readerCandidate||
       !/^[a-f0-9]{24}$/i.test(ctx.bookId)||!/^[a-f0-9]{24}$/i.test(ctx.chapterId))
        throw Error("Chưa có ngữ cảnh chương đọc đã xác nhận. Mở/tải lại chương cần tra một lần.");
    var url=urlOf(ctx.url);
    if(!/\/truyen\/[^/?#]+\/[^/?#]+/.test(url))throw Error("URL chương đã lưu không hợp lệ");
    return ctx;
}
function globalSameChapter(p,ctx){return p.bookId===ctx.bookId&&p.chapterId===ctx.chapterId&&p.url===ctx.url;}
function globalLogSession(p){
    Log.log("GLOBAL "+JSON.stringify({word:p.word,cn:p.cn,chapterId:p.chapterId,url:p.url,folder:p.folder,status:p.status,display:p.display,current:p.expected,final:p.final,error:p.error}));
}
function globalReserve(state){
    if(state.sessions.length<100)return;
    for(var i=0;i<state.sessions.length;i++){
        if(state.sessions[i].status==="done"||state.sessions[i].status==="cancelled"){state.sessions.splice(i,1);return;}
    }
    throw Error("Quá 100 phiên chưa xử lý; kiểm tra các phiên trước");
}
// Review a previously uncertain POST; never POST here or touch the native dictionary.
function globalReview(p,id,state){
    if(p.status!=="post-locked")throw Error("Phiên không bị khóa POST");
    var h=targetHeaders(p.bookId,p.folder,p.url);h.Cookie=withEditCookie(h.Cookie,p.token);
    var hits=matches(snapshot(p.bookId,p.folder,h),p.cn);
    var other=p.folder==="COMMON"?"INDIV":"COMMON",oh=targetHeaders(p.bookId,other,p.url);oh.Cookie=withEditCookie(oh.Cookie,p.token);
    if(JSON.stringify(matches(snapshot(p.bookId,other,oh),p.cn))!==JSON.stringify(p.otherBefore))throw Error("Bộ ngoài đích đã thay đổi; kiểm tra web, giữ khóa");
    var verified=p.pendingOperation==="delete"?hits.length===0:hits.length===1&&hits[0].vi===p.requested;
    if(verified){p.status="done";p.final=p.pendingOperation==="delete"?"[DELETE]":p.requested;p.operation=p.pendingOperation;delete p.error;cmdSave(id,state);globalLogSession(p);return Response.success("Đã xác nhận kết quả trên WikiCV; không gửi lại POST, không sửa từ điển Riêng.");}
    if(JSON.stringify(hits)!==JSON.stringify(p.expected))throw Error("Bộ đích đã thay đổi; kiểm tra web, giữ khóa");
    p.status="lookup";delete p.error;cmdSave(id,state);
    return Response.success("Đã xác minh name chưa thay đổi; mở khóa. Chỉ lần bấm lệnh chọn tiếp theo mới có thể ghi.");
}
function globalNameRun(){
    var ctx=globalNameContext(),id=str(ctx.localId),state=cmdLoad(id);
    var input=typeof globalNameCommand==="undefined"?"":str(globalNameCommand).trim();
    Log.log("LAST CONFIRMED CHAPTER "+ctx.url+" | chapterId="+ctx.chapterId+" | bookId="+ctx.bookId);
    Log.log("GLOBAL SETTINGS: không đọc/ghi từ điển Riêng; không thực thi bản sao native_watch_v2.");
    if(!input||input==="@status"){
        state.sessions.filter(function(p){return p.global===true;}).forEach(globalLogSession);
        return Response.success("Chương đã xác nhận: "+ctx.url+"\nNhập chữ Hán | @name trong Name Command rồi bấm Run Name Commands. Xem log trạng thái.");
    }
    var sep=input.indexOf("|"),word=(sep<0?input:input.slice(0,sep)).trim(),command=sep<0?"@name":input.slice(sep+1).trim();
    if(!word||word.charAt(0)==="@"||!command||/[\r\n]/.test(word))throw Error("Cú pháp: 家长会 | @name hoặc Gia trưởng sẽ | @name 家长会");
    var active=state.sessions.filter(function(p){return p.global===true&&p.word===word&&p.bookId===ctx.bookId&&(p.status==="lookup"||p.status==="post-locked"||p.status==="verified-local-pending");});
    if(active.length>1)throw Error("Nhiều phiên global đang chờ; kiểm tra trạng thái");
    var p=active[0];
    if(command==="@review"){
        if(!p||!globalSameChapter(p,ctx))throw Error("Không có phiên bị khóa thuộc chương đã lưu");
        return globalReview(p,id,state);
    }
    if(command==="@cancel"){
        if(!p)throw Error("Không có phiên đang chờ");
        if(p.status!=="lookup")throw Error("POST chưa xác minh; dùng @review, không hủy khóa");
        p.status="cancelled";cmdSave(id,state);return Response.success("Đã hủy phiên tra cứu; không ghi WikiCV.");
    }
    if(cmdLookup(command)){
        if(p&&p.status!=="lookup")throw Error("POST chưa xác minh; dùng @review trước");
        var next=cmdResolve(word,ctx,"AUTO",state,command);
        next.global=true;
        // Retire only after successfully resolving a replacement lookup.
        if(p)p.status="cancelled";
        globalReserve(state);state.sessions.push(next);cmdSave(id,state);globalLogSession(next);
        return Response.success(next.display+"\nBộ đích: "+next.folder+" | Chương: "+ctx.url+"\nNhập lại cùng từ gốc | @s1 / @hv0 / @vi0 / @add bản dịch rồi bấm Run. Chưa ghi WikiCV.");
    }
    if(!p||!globalSameChapter(p,ctx))throw Error("Chưa có phiên tra cứu ở đúng chương này. Dùng "+word+" | @name trước.");
    if(p.status!=="lookup")throw Error("POST chưa xác minh; dùng @review");
    if(!cmdDirect(command)||command==="@cn")throw Error("Chọn @sN, @hvN, @viN, @add bản dịch hoặc @delete (name hiện tại phải khớp từ Việt)");
    var choice=cmdChoice(p,command);
    try{
        var op=cmdCommit(p,choice.value,id,state,choice.remove===true);
        p.status="done";p.final=choice.remove?"[DELETE]":choice.value;p.operation=op;delete p.error;cmdLog(state,"GLOBAL VERIFIED "+op+" "+p.folder+" "+p.cn+" = "+p.final);cmdSave(id,state);
        return Response.success("VERIFIED "+op+" "+p.folder+": "+p.cn+" = "+p.final+"\nKhông sửa từ điển Riêng; bỏ rule local cũ nếu cần.");
    }catch(e){p.error=str(e.message||e);cmdSave(id,state);throw e;}
}

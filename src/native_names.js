// Explicit read-only integration with vBook's native per-book dictionary.
function nativeContext(){
    var info=localBook.getInfo();if(!info||!info.id)throw Error("Không có book context. Mở cài đặt extension từ trang chi tiết truyện, không từ danh sách extension.");
    var path=bookUrl(str(info.path)),toc=localBook.getTableOfContent()||[],idx=Number(info.lastReadChapterIndex),ch=null;
    if(info.lastReadChapterIndex!=null&&isFinite(idx)&&idx>=0){
        for(var i=0;i<toc.length;i++)if(toc[i].position!=null&&Number(toc[i].position)===idx&&toc[i].path){ch=toc[i];break;}
        if(!ch&&toc[idx]&&toc[idx].path)ch=toc[idx];
    }
    var url=ch?urlOf(str(ch.path)):"";
    if(url&&bookUrl(url)!==path)throw Error("URL chương không thuộc truyện hiện tại");
    return {id:str(info.id),path:path,url:url,position:ch?ch.position:null,index:idx,title:str(info.lastReadChapterName),total:toc.length};
}
function nativeDictionary(){
    var n=localBook.getNames();if(!n||typeof n!=="object"||Array.isArray(n))throw Error("localBook.getNames() không trả object hợp lệ");
    var a=[];Object.keys(n).sort().forEach(function(k){if(typeof n[k]!=="string")throw Error("Giá trị từ điển không phải chuỗi");a.push({word:k,replace:n[k]});});return a;
}
function nativeKey(ctx){return "native_baseline:"+ctx.id;}
function nativeChanges(before,after){
    var old={},now={},out=[];
    before.forEach(function(x){old["$"+x.word]=x.replace;});after.forEach(function(x){now["$"+x.word]=x.replace;var k="$"+x.word;if(!Object.prototype.hasOwnProperty.call(old,k)||old[k]!==x.replace)out.push({word:x.word,replace:x.replace,previous:Object.prototype.hasOwnProperty.call(old,k)?old[k]:null});});
    before.forEach(function(x){if(!Object.prototype.hasOwnProperty.call(now,"$"+x.word))out.push({word:x.word,replace:null,previous:x.replace});});return out;
}
function nativeResolve(rec,word,h,lt){
    var rr=ranges(rec,word),keys={};
    if(!rr.length)throw Error("Không tìm thấy từ trong bản convert của chương");
    if(rr.length>=20)throw Error("Có >=20 vị trí; cần xác định chữ Hán thủ công");
    for(var i=0;i<rr.length;i++){
        if(!rr[i].exact)throw Error("Ranh giới mapping không chính xác");
        var a=checkedName(rec.bookId,"",rr[i].vi,lt,h,{chapterId:rec.chapterId,start:rr[i].start,end:rr[i].end});
        if(!a.name_cn)throw Error("name/check không trả chữ Hán");keys[a.name_cn]=true;
    }
    var choices=Object.keys(keys);if(choices.length!==1)throw Error("Nhiều chữ Hán: "+JSON.stringify(choices));return choices[0];
}
function nativeAction(mode){
try{
    Log.log("WikiCV Plus v0.0.9 | native "+mode);
    var ctx=nativeContext(),names=nativeDictionary();
    Log.log("Book context: true | local ID: "+ctx.id);
    Log.log("Book URL: "+ctx.path);Log.log("Last read index: "+ctx.index+" | TOC: "+ctx.total);Log.log("Chapter URL: "+(ctx.url||"[missing]"));
    Log.log("Private names: "+names.length);
    if(mode==="context"){Log.log(JSON.stringify(names.slice(0,50)));return Response.success("Đã đọc ngữ cảnh truyện và từ điển Riêng");}
    if(mode==="baseline"){
        if(!ctx.url)throw Error("Chưa xác định chương đã đọc. Mở một chương rồi quay lại.");
        var baseline={context:ctx,names:names,at:Date.now()};localStorage.setItem(nativeKey(ctx),JSON.stringify(baseline));
        if(!localStorage.getItem(nativeKey(ctx)))throw Error("Lưu mốc thất bại");
        Log.log("Baseline saved: "+names.length+" name");return Response.success("Đã lưu mốc. Bây giờ mở lại chương và dùng Sửa → Riêng.");
    }
    var stored=localStorage.getItem(nativeKey(ctx));if(!stored)throw Error("Chưa có mốc. Chạy Bắt đầu theo dõi Sửa từ trước.");
    var baseline=JSON.parse(str(stored));if(baseline.context.id!==ctx.id||baseline.context.path!==ctx.path)throw Error("Mốc không thuộc truyện");
    var changes=nativeChanges(baseline.names,names);Log.log("Changes: "+JSON.stringify(changes.slice(0,50)));
    if(!changes.length)return Response.success("Không phát hiện thay đổi trong từ điển Riêng");
    if(ctx.url!==baseline.context.url)throw Error("Đã chuyển chương kể từ khi lưu mốc; quay lại chương cũ để xác minh");
    if(changes.length>10)throw Error("Quá 10 thay đổi; không tự suy đoán nguồn chương");
    var url=baseline.context.url,c=readerCookie(url,configuredCookie()),token=editKey(url),raw=str(request(url,{},token,url,c).text());
    var mapped=mappingPage(url,raw,token,c),rec=chapterRecord({text:function(){return mapped.raw;}},url);
    if(!rec.bookId||!rec.chapterId)throw Error("Thiếu ID WikiCV");
    rememberBookId(url,rec.bookId);
    var desired=readerCookie(url,configuredCookie());
    if(desired!==c){c=desired;raw=str(request(url,{},mapped.token,url,c).text());mapped=mappingPage(url,raw,mapped.token,c);rec=chapterRecord({text:function(){return mapped.raw;}},url);}
    if(!rec.bookId||!rec.chapterId)throw Error("Thiếu ID WikiCV sau khi áp dụng bộ name");
    var folder=typeof nameFolder==="undefined"?"COMMON":str(nameFolder).trim().toUpperCase();
    if(folder!=="COMMON"&&folder!=="INDIV")throw Error("Bộ đích không hợp lệ");
    var lt=folder==="INDIV"?"3":"1",h=targetHeaders(rec.bookId,folder,url);
    h.Cookie=withEditCookie(h.Cookie,mapped.token);
    var mh=targetHeaders(rec.bookId,folder,url);mh.Cookie=withEditCookie(c,mapped.token);
    var s=snapshot(rec.bookId,folder,h),resolved=0;
    // Clear only the preview table for this book, never the native dictionary.
    localDatabase.clear(ctx.id,"native_pending");
    for(var i=0;i<changes.length;i++){
        var x=changes[i],p={word:x.word,replacement:x.replace,previousLocal:x.previous,bookId:rec.bookId,chapterId:rec.chapterId,url:url,folder:folder,status:"unresolved"};
        try{
            if(x.replace===null)throw Error("Xóa từ local không đồng nghĩa Delete Name trên WikiCV");
            var cn=nativeResolve(rec,x.word,mh,lt),hits=matches(s,cn);
            if(hits.length>1)throw Error("Trùng chữ Hán trong bộ đích");
            p.cn=cn;p.current=hits.length?hits[0].vi:null;p.canEdit=s.canEdit;
            p.operation=!hits.length?"add":p.current===x.replace?"unchanged":"edit";p.status=s.canEdit?"preview":"no-permission";resolved++;
        }catch(e){p.reason=str(e.message||e);}
        Log.log("PREVIEW: "+JSON.stringify(p));
        if(!localDatabase.upsert(ctx.id,"native_pending",x.word,JSON.stringify(p)))Log.log("Không lưu được preview row");
    }
    return Response.success("Đã nhận diện "+resolved+"/"+changes.length+" thay đổi. Chưa gửi POST.");
}catch(e){Log.log("STOP: "+str(e.message||e));return Response.error(str(e.message||e));}
}

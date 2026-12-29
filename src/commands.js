// Native name commands. State is local, scoped by local book and original dictionary key.
var CMD_PREFIX="wiki_name_commands_v1:";
function cmdLoad(id){var v=localStorage.getItem(CMD_PREFIX+id);return v?JSON.parse(str(v)):{sessions:[],log:[]};}
function cmdSave(id,state){localStorage.setItem(CMD_PREFIX+id,JSON.stringify(state));}
function cmdLog(state,msg){state.log.push({at:Date.now(),message:msg});state.log=state.log.slice(-60);try{Log.log(msg);}catch(e){}}
function cmdDict(){var d=localBook.getNames();if(!d||typeof d!=="object"||Array.isArray(d))throw Error("Không đọc được từ điển Riêng");return d;}
function cmdHas(d,k){return Object.prototype.hasOwnProperty.call(d,k);}
function cmdSet(k,v){localBook.addName(k,v,false);var d=cmdDict();if(!cmdHas(d,k)||d[k]!==v)throw Error("Không xác nhận được localBook.addName: "+k);}
function cmdGroups(html){
    var groups=[],g=[];
    Html.parse(str(html)).select("ul.suggest-name-list li").forEach(function(e){
        if(/(?:^|\s)line(?:\s|$)/.test(str(e.attr("class")))){if(g.length){groups.push(g);g=[];}return;}
        if(str(e.attr("data-action"))==="selectSuggestedName"){var v=str(e.text()).trim();if(v)g.push(v);}
    });
    if(g.length)groups.push(g);
    if(groups.length<2)throw Error("suggest_name không có đủ hai nhóm HV/VI");
    var vi=groups.pop(),hv=groups.pop(),s=[];groups.forEach(function(a){s=s.concat(a);});
    return {s:s,hv:hv,vi:vi};
}
// HV/VI numbers count capitalized whitespace-separated words, not suggestion indices.
function cmdCapitalized(group,n,code){
    if(!group||!group.length||typeof group[0]!=="string"||!group[0].trim())throw Error("Thiếu name gốc cho "+code);
    var base=group[0].trim().toLowerCase(),words=base.split(/\s+/);
    if(n<0||n>words.length||Math.floor(n)!==n)throw Error("Mã "+code+" ngoài phạm vi 0-"+words.length);
    var i=0;
    return base.replace(/\S+/g,function(w){return i++<n?w.charAt(0).toUpperCase()+w.slice(1):w;});
}
function cmdDisplay(cn,g){var a=["@cn "+cn];g.s.forEach(function(v,i){a.push("@s"+(i+1)+" "+v);});a.push("@hv0 "+cmdCapitalized(g.hv,0,"@hv0"),"@vi0 "+cmdCapitalized(g.vi,0,"@vi0"));return "["+a.join(" | ")+"]";}
function cmdFolderPolicy(id,url,token){
    var out={};["COMMON","INDIV"].forEach(function(folder){
        var h=targetHeaders(id,folder,url);h.Cookie=withEditCookie(h.Cookie,token);
        out[folder]=snapshot(id,folder,h);
    });return out;
}
function cmdChooseFolder(policy,cn,word,remove){
    var order=["COMMON","INDIV"],eligible=order.filter(function(k){return policy[k].canEdit;});
    if(!eligible.length)throw Error("Không có quyền ghi bộ name");
    var same=[],existing=[];
    eligible.forEach(function(k){
        var hits=matches(policy[k],cn);
        if(hits.length>1)throw Error("Trùng name trong "+k);
        if(hits.length){existing.push(k);if(hits[0].vi.trim().toLowerCase()===word.trim().toLowerCase())same.push(k);}
    });
    if(same.length)return same[0];
    if(remove)throw Error("Không có name khớp để xóa trong bộ có quyền");
    if(existing.length===1)return existing[0];
    if(existing.length>1)throw Error("Name khác nhau ở hai bộ; dừng tránh sửa nhầm");
    return eligible[0];
}
// Chinese dictionary keys, or an explicit @name <Chinese>, require no alignment.
function cmdHasHan(v){return /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(v);}
function cmdLookup(v){return v==="@name"||typeof v==="string"&&/^@name\s+\S/.test(v)&&cmdHasHan(v.slice(5));}
function cmdResolve(word,ctx,folder,state,command){
    // Use the reader candidate, not an arbitrary prefetched chapter.
    var url=ctx.readerCandidate;if(!url||url!==ctx.url||ctx.readerMatches!==true)throw Error("Tải lại đúng chương đang đọc (không dùng chương preload)");
    var explicit=/^@name\s+([\s\S]+)$/.exec(command),cn=explicit?explicit[1].trim():(cmdHasHan(word)?word.trim():"");
    var c=readerCookie(url,configuredCookie()),token=editKey(url),raw=str(request(url,{},token,url,c).text()),rec,x;
    if(cn){
        // The server accepts -1/-1 when nameCn is supplied. Do not activate mapping.
        token=discoverEditKey(raw)||token;
        rec={bookId:variable(raw,"bookId")||val(Html.parse(raw),"#bookId","value"),chapterId:variable(raw,"chapterId")};
    }else{
        var mapped=mappingPage(url,raw,token,c);token=mapped.token;
        rec=chapterRecord({text:function(){return mapped.raw;}},url);
    }
    if(rec.bookId!==ctx.bookId||rec.chapterId!==ctx.chapterId)throw Error("ID chương/truyện thay đổi");
    if(!cn){
        var diag=mappingDiagnostics(rec,word);
        state.mappingDebug=state.mappingDebug||[];
        state.mappingDebug=state.mappingDebug.filter(function(x){return x.word!==word;});
        diag.at=Date.now();diag.folder=folder;
        state.mappingDebug.push(diag);state.mappingDebug=state.mappingDebug.slice(-5);
        cmdLog(state,"MAPPING "+word+": align="+diag.alignmentCount+" | textLength="+diag.textLength+" | occurrences="+diag.total+" | exact="+diag.occurrences.filter(function(x){return x.exact;}).length);
        x=firstExactNameRange(rec,word);
        if(!x)throw Error("Không có vị trí mapping khớp chính xác; xem MAPPING DEBUG");
        cmdLog(state,"SELECTED MAPPING "+word+": "+JSON.stringify(x));
    }
    var policy=cmdFolderPolicy(rec.bookId,url,token),initial=policy.COMMON.canEdit?"COMMON":"INDIV";
    if(command!=="@cn"&&!policy.COMMON.canEdit&&!policy.INDIV.canEdit)throw Error("Không có quyền ghi COMMON hoặc INDIV");
    var lt=initial==="INDIV"?"3":"1",h=targetHeaders(rec.bookId,initial,url);h.Cookie=withEditCookie(cn?h.Cookie:c,token);
    var result=cn?checkedChapterName(rec.bookId,rec.chapterId,cn,lt,h):checkedName(rec.bookId,"",x.vi,lt,h,{chapterId:rec.chapterId,start:x.start,end:x.end});
    if(!result.name_cn)throw Error("Thiếu chữ Hán");
    if(cn&&result.name_cn!==cn)throw Error("API trả chữ Hán khác");
    if(cn)cmdLog(state,"DIRECT CN "+cn+" | chapterId="+rec.chapterId+" | indexes=-1,-1");
    cmdLog(state,"CN "+word+": "+result.name_cn);
    // Literal @add and @cn do not depend on the presence of suggestion groups.
    var needsGroups=command!=="@cn"&&command!=="@delete"&&!/^@add\s+\S/.test(command||"");
    var groups=needsGroups?cmdGroups(result.suggest_name):null;
    var hits=[];
    folder=initial;
    if(command!=="@cn"){
        folder=cmdChooseFolder(policy,result.name_cn,word,command==="@delete");
        hits=matches(policy[folder],result.name_cn);
        cmdLog(state,"AUTO TARGET "+folder+" | COMMON="+policy.COMMON.canEdit+" | INDIV="+policy.INDIV.canEdit);
    }
    return {word:word,cn:result.name_cn,groups:groups,display:groups?cmdDisplay(result.name_cn,groups):"",url:url,bookId:rec.bookId,chapterId:rec.chapterId,folder:folder,expected:hits,created:Date.now(),status:"lookup",token:token,numbering:2,directCn:!!cn,lookupCommand:cmdLookup(command)?command:null};
}
function cmdDirect(v){
    return typeof v==="string"&&(/^@(?:s[1-9]\d*|(?:hv|vi)(?:0|[1-9]\d*))$/.test(v)||/^@add\s+\S/.test(v)||v==="@cn"||v==="@delete");
}
function cmdChoice(p,v){
    if(v==="@cancel")return {cancel:true};
    if(v==="@cn")return {show:true};
    if(v==="@delete")return {remove:true};
    if(/^\[@deleted\s[\s\S]*\]$/.test(v))throw Error("Đây là dấu xác nhận đã xóa, không phải name hay lệnh mới");
    var literal=/^@add\s+([\s\S]+)$/.exec(v);
    if(literal){var name=literal[1].trim();if(!name||name.charAt(0)==="@"||/[\r\n]/.test(name))throw Error("Name @add không hợp lệ");return {value:name};}
    var m=/^@(hv|vi)(0|[1-9]\d*)$/.exec(v);
    if(m){if(!p.groups)throw Error("Chưa có danh sách gợi ý; dùng @name để tra lại");return {value:cmdCapitalized(p.groups[m[1]],Number(m[2]),v)};}
    m=/^@s([1-9]\d*)$/.exec(v);
    if(m){if(!p.groups)throw Error("Chưa có danh sách gợi ý; dùng @name để tra lại");var a=p.groups.s,i=Number(m[1])-1;if(i>=a.length)throw Error("Mã ngoài danh sách: "+v);return {value:a[i]};}
    if(/^@/.test(v))throw Error("Lệnh không hợp lệ: "+v);
    if(!v.trim())throw Error("Name trống");
    return {value:v.trim()};
}
function cmdCommit(p,vi,id,state,remove){
    var lt=p.folder==="INDIV"?"3":"1",h=targetHeaders(p.bookId,p.folder,p.url);h.Cookie=withEditCookie(h.Cookie,p.token);
    if(state.sessions.some(function(x){return x!==p&&x.bookId===p.bookId&&x.cn===p.cn&&(x.status==="post-locked"||x.status==="verified-local-pending");}))throw Error("Chữ Hán này có phiên POST chưa giải quyết; kiểm tra Name Command Status");
    var s=snapshot(p.bookId,p.folder,h),hits=matches(s,p.cn);
    if(!s.canEdit||hits.length>1)throw Error("Không có quyền hoặc trùng name");
    if(JSON.stringify(hits)!==JSON.stringify(p.expected))throw Error("Name đích thay đổi từ lúc tra cứu; hủy rồi tra lại");
    if(remove){
        if(hits.length!==1)throw Error("Không có name để xóa trong "+p.folder);
        // Require the visible original to match the actual stored name, not another folder's rendering.
        if(hits[0].vi.trim().toLowerCase()!==p.word.trim().toLowerCase())throw Error("Name đang đọc không khớp name hiện tại trong "+p.folder+": "+hits[0].vi);
        vi=hits[0].vi;
    }else if(hits.length&&hits[0].vi===vi)return "unchanged";
    var a=p.directCn?checkedChapterName(p.bookId,p.chapterId,p.cn,lt,h):checkedName(p.bookId,p.cn,hits.length?hits[0].vi:vi,lt,h);
    if(a.name_cn!==p.cn||!a.name_cv||!a.name_py)throw Error("name/check thiếu dữ liệu hoặc khác CN");
    if(hits.length?(!yes(a.exists)||(hits[0].lt&&hits[0].lt!==lt)):!(a.exists===false||a.exists===0))throw Error("Trạng thái name/check không khớp bộ đích");
    var other=p.folder==="COMMON"?"INDIV":"COMMON",oh=targetHeaders(p.bookId,other,p.url);oh.Cookie=withEditCookie(oh.Cookie,p.token);
    var otherBefore=matches(snapshot(p.bookId,other,oh),p.cn);
    var fresh=snapshot(p.bookId,p.folder,h);if(!fresh.canEdit||JSON.stringify(matches(fresh,p.cn))!==JSON.stringify(hits))throw Error("Bộ đích đã thay đổi");
    var mode=remove?"delete":hits.length?"edit":"add",body={bookId:p.bookId,nameCn:p.cn,nameCv:str(a.name_cv),namePy:str(a.name_py),nameVi:vi,submit:remove?"del":mode,listType:lt};
    h["Content-Type"]="application/x-www-form-urlencoded; charset=UTF-8";h.Origin=BASE;
    // Persist the in-flight lock BEFORE sending. Never automatically retry an uncertain POST.
    p.status="post-locked";p.requested=vi;p.pendingOperation=mode;p.otherBefore=otherBefore;cmdSave(id,state);
    var r=fetch(BASE+"/name",{method:"POST",headers:h,body:form(body)}),ok=false;
    if(r.ok)try{var j=r.json();ok=j&&j.err===0;}catch(e){}
    var after=matches(snapshot(p.bookId,p.folder,h),p.cn),otherAfter=matches(snapshot(p.bookId,other,oh),p.cn);
    var verified=remove?after.length===0:after.length===1&&after[0].vi===vi;
    if(!ok||!verified||JSON.stringify(otherAfter)!==JSON.stringify(otherBefore))throw Error("POST chưa verify đủ hai bộ; kiểm tra web, không tự retry");
    return mode;
}
function cmdFinish(p,value,id,state,aliasChanged,remove){
    var op=cmdCommit(p,value,id,state,remove),localValue=remove?"[@deleted "+p.word+"]":value;
    p.status="verified-local-pending";p.final=localValue;p.operation=op;cmdSave(id,state);
    // Only a successfully verified delete reaches here. Show an inert marker until the user
    // removes the private dictionary rule manually and reloads content from the source.
    cmdSet(p.word,localValue);if(aliasChanged&&p.display)cmdSet(p.display,localValue);
    p.status="done";delete p.error;cmdLog(state,"VERIFIED "+op+" "+p.folder+" "+p.cn+" = "+(remove?localValue:value));
    cmdSave(id,state);
}
function cmdProcess(rec,limit){
    limit=limit||1;
    if(!editSyncEnabled())return;
    var info=localBook.getInfo();if(!info||!info.id)return;
    var id=str(info.id),ctx=bridgeRead(BRIDGE_KEY);if(!ctx||ctx.localId!==id||ctx.bookId!==rec.bookId||ctx.readerMatches!==true)return;
    var state=cmdLoad(id),d=cmdDict(),folder="AUTO";
    var used={},count=0;
    state.sessions.forEach(function(p){
        if(p.global===true)return; // Settings sessions never run against the native dictionary.
        if(p.status==="lookup"||p.status==="post-locked"||p.status==="verified-local-pending")used["$"+p.word]=true;
        if(p.bookId!==rec.bookId||p.status==="post-locked"||p.status==="verified-local-pending")return;
        if(p.status!=="lookup")return;
        try{
            var dict=cmdDict(),original=cmdHas(dict,p.word)?dict[p.word]:null,alias=!p.direct&&p.display&&cmdHas(dict,p.display)?dict[p.display]:null;
            // Direct sessions have no displayed alias and only accept explicit commands.
            // If user replaced the command with ordinary local text, retire without POST.
            if(p.direct&&original!==p.directCommand){p.status="cancelled";cmdLog(state,"DIRECT cancelled: "+p.word+" (command changed)");cmdSave(id,state);return;}
            // Accept the exact original key or an exact full displayed string; never partial matches.
            var aliasChanged=typeof alias==="string"&&alias!==p.display;
            var originalChanged=typeof original==="string"&&original!==p.display&&original!=="@name"&&original!==p.lookupCommand&&original!==p.cn;
            if(aliasChanged&&originalChanged&&alias!==original)throw Error("Hai lựa chọn khác nhau; dừng");
            var value=aliasChanged?alias:originalChanged?original:null;
            if(value===null)return;
            // Existing sessions retain the originally resolved folder; cmdCommit rechecks permissions.
            // A pending command from the old indexing scheme must never be reinterpreted as a write.
            if(p.numbering!==2&&/^@(hv|vi)\d+$/.test(value)){
                throw Error("Phiên HV/VI dùng cách đánh số cũ; @cancel rồi dùng lệnh mới");
            }
            var ch=cmdChoice(p,value);
            if(ch.show){cmdSet(p.word,p.cn);if(aliasChanged)cmdSet(p.display,p.cn);cmdLog(state,"CN "+p.word+" = "+p.cn);return;}
            if(ch.cancel){cmdSet(p.word,p.word);if(aliasChanged)cmdSet(p.display,p.word);p.status="cancelled";cmdLog(state,"CANCEL "+p.word);return;}
            if(count>=limit)return;count++;
            cmdFinish(p,ch.value,id,state,aliasChanged,ch.remove===true);
        }catch(e){p.error=str(e.message||e);cmdLog(state,"STOP "+p.word+": "+p.error);}
        cmdSave(id,state);
    });
    d=cmdDict();
    Object.keys(d).forEach(function(word){
        var command=d[word];
        if((!cmdLookup(command)&&!cmdDirect(command))||count>=limit||used["$"+word])return;
        if(state.sessions.some(function(p){return p.global!==true&&(p.status==="lookup"||p.status==="post-locked"||p.status==="verified-local-pending")&&(p.word===word||(!p.direct&&p.display===word));}))return;
        if(state.sessions.length>=100){
            var retired=-1;for(var i=0;i<state.sessions.length;i++)if(state.sessions[i].status==="done"||state.sessions[i].status==="cancelled"){retired=i;break;}
            if(retired<0){cmdLog(state,"Quá 100 phiên đang chờ hoặc bị khóa");return;}
            state.sessions.splice(retired,1);
        }
        count++;
        var p=null;
        try{
            p=cmdResolve(word,ctx,folder,state,command);
            if(command==="@cn"){cmdSet(word,p.cn);cmdLog(state,"CN "+word+" = "+p.cn);cmdSave(id,state);return;}
            if(cmdLookup(command)){
                if(state.sessions.some(function(x){return x.global!==true&&x.status==="lookup"&&!x.direct&&x.display===p.display&&x.word!==word;}))throw Error("Chuỗi gợi ý trùng với phiên khác");
                state.sessions.push(p);cmdSave(id,state);
                cmdSet(word,p.display);cmdLog(state,"LOOKUP "+word+": "+p.display);
            }else{
                var ch=cmdChoice(p,command);
                p.direct=true;p.directCommand=command;
                state.sessions.push(p);cmdSave(id,state);
                cmdLog(state,"DIRECT "+word+" | "+command+" | "+p.cn+" = "+(ch.remove?"[DELETE]":ch.value));
                cmdFinish(p,ch.value,id,state,false,ch.remove===true);
            }
        }catch(e){
            if(p&&p.direct&&p.status==="lookup"){p.status="cancelled";p.error=str(e.message||e);}
            cmdLog(state,"STOP "+word+": "+str(e.message||e));
        }
        cmdSave(id,state);
    });
    return count;
}
function cmdStatus(unlock){
try{
    var ctx=bridgeRead(BRIDGE_KEY);if(!ctx||!ctx.localId)throw Error("Tải chương mới trước");
    var id=ctx.localId,state=cmdLoad(id);
    if(unlock){
        var word=typeof commandReviewWord==="undefined"?"":str(commandReviewWord).trim(),a=state.sessions.filter(function(p){return p.global!==true&&p.word===word&&(p.status==="post-locked"||p.status==="verified-local-pending");});
        if(a.length!==1)throw Error("Nhập đúng một từ gốc của phiên bị khóa");
        var p=a[0];if(p.status==="verified-local-pending")throw Error("POST đã verify; chỉ cần sửa từ local thủ công thành "+p.final);
        // Do not change expected target or retry automatically. Explicit review is required.
        var h=targetHeaders(p.bookId,p.folder,p.url);h.Cookie=withEditCookie(h.Cookie,p.token);
        var hits=matches(snapshot(p.bookId,p.folder,h),p.cn);
        var other=p.folder==="COMMON"?"INDIV":"COMMON",oh=targetHeaders(p.bookId,other,p.url);oh.Cookie=withEditCookie(oh.Cookie,p.token);
        if(JSON.stringify(matches(snapshot(p.bookId,other,oh),p.cn))!==JSON.stringify(p.otherBefore))throw Error("Bộ ngoài đích thay đổi; xử lý thủ công trên web");
        if(p.pendingOperation==="delete"&&hits.length===0){
            p.status="verified-local-pending";p.final=p.word;p.operation="delete";cmdSave(id,state);
            return Response.success("Name đã không còn trong bộ đích; thay @delete ở từ điển Riêng bằng "+p.word+" (hoặc xóa rule local thủ công), rồi tải chương mới. Không gửi POST.");
        }
        if(p.pendingOperation!=="delete"&&hits.length===1&&hits[0].vi===p.requested){p.status="verified-local-pending";p.final=p.requested;cmdSave(id,state);return Response.success("Đã có name trên WikiCV; sửa local thủ công thành "+p.final);}
        if(JSON.stringify(hits)!==JSON.stringify(p.expected))throw Error("Bộ đích đã đổi; không mở khóa");
        p.status="lookup";p.error="Đã kiểm tra; lần tải chương tiếp theo có thể retry";cmdSave(id,state);
        return Response.success("Đã mở khóa sau kiểm tra; chưa POST.");
    }
    Log.log("WikiCV Plus v0.0.10.4 | commands");
    (state.mappingDebug||[]).forEach(function(d){
        Log.log("MAPPING DEBUG: "+JSON.stringify({word:d.word,url:d.url,bookId:d.bookId,chapterId:d.chapterId,folder:d.folder,alignmentCount:d.alignmentCount,textLength:d.textLength,firstPair:d.firstPair,lastPair:d.lastPair,total:d.total,truncated:d.truncated,error:d.error,at:d.at}));
        d.occurrences.forEach(function(o,i){Log.log("OCCURRENCE "+(i+1)+": "+JSON.stringify(o));});
    });
    state.sessions.forEach(function(p){Log.log(JSON.stringify({word:p.word,cn:p.cn,folder:p.folder,status:p.status,direct:p.direct||false,command:p.directCommand,display:p.direct?null:p.display,groups:p.groups,final:p.final,operation:p.operation||p.pendingOperation,error:p.error}));});
    state.log.forEach(function(x){Log.log(x.message);});
    return Response.success("Phiên: "+state.sessions.length);
}catch(e){return Response.error(str(e.message||e));}
}

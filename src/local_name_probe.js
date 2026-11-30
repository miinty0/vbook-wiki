// Full discovery of exposed localBook members, without invoking unknown methods/getters.
var LNP_REQUEST="wiki_local_name_probe_request_v1",LNP_REPORT="wiki_local_name_probe_report_v1",LNP_TEST="wiki_local_name_probe_test_v1";
function lnpError(e){return String(e&&e.message||e);}
function lnpRead(k){var raw=localStorage.getItem(k);return raw?JSON.parse(String(raw)):null;}
function lnpStore(k,v){localStorage.setItem(k,JSON.stringify(v));}
function lnpInfo(){try{if(typeof localBook==="undefined"||!localBook)return null;var info=localBook.getInfo();return info&&info.id?info:null;}catch(e){return null;}}
function lnpInventory(obj){
    var out={levels:[],enumerable:[],known:[],errors:[]},all=[],seen=[],cur=obj,depth=0;
    function add(a,n){if(a.indexOf(n)<0)a.push(n);}
    function attempt(label,fn,fallback){try{return fn();}catch(e){out.errors.push(label+": "+lnpError(e));return fallback;}}
    attempt("for-in",function(){for(var n in obj)add(out.enumerable,n);},null);
    while(cur!==null&&cur!==undefined&&seen.indexOf(cur)<0){
        if(depth>=32){out.errors.push("prototype depth limit");break;}
        seen.push(cur);
        var names=[],keys=attempt("Object.keys level "+depth,function(){return Object.keys(cur);},[]);
        keys.forEach(function(n){add(names,n);});
        var own=attempt("getOwnPropertyNames level "+depth,function(){return Object.getOwnPropertyNames(cur);},[]);
        own.forEach(function(n){add(names,n);});
        var symbols=typeof Object.getOwnPropertySymbols==="function"?attempt("getOwnPropertySymbols level "+depth,function(){return Object.getOwnPropertySymbols(cur);},[]):[];
        var row={depth:depth,keys:keys,ownNames:own,members:[]};
        names.sort().forEach(function(n){
            add(all,n);
            var d=attempt("descriptor "+depth+"."+n,function(){return Object.getOwnPropertyDescriptor(cur,n);},null);
            var item={name:n,enumerable:d?!!d.enumerable:null,configurable:d?!!d.configurable:null};
            if(d&&Object.prototype.hasOwnProperty.call(d,"value")){item.type=typeof d.value;item.writable=!!d.writable;if(item.type==="function")item.arity=attempt("arity "+n,function(){return d.value.length;},null);}
            else if(d){item.type="accessor";item.get=typeof d.get;item.set=typeof d.set;}
            else item.type="descriptor unavailable";
            row.members.push(item);
        });
        symbols.forEach(function(sym){
            var d=attempt("symbol descriptor",function(){return Object.getOwnPropertyDescriptor(cur,sym);},null);
            row.members.push({name:String(sym),symbol:true,type:d?(Object.prototype.hasOwnProperty.call(d,"value")?typeof d.value:"accessor"):"descriptor unavailable"});
        });
        out.levels.push(row);
        cur=attempt("getPrototypeOf level "+depth,function(){return Object.getPrototypeOf(cur);},null);depth++;
    }
    out.enumerable.forEach(function(n){add(all,n);});
    out.allNames=all.sort();
    // Native proxies may expose known members without enumeration. Only type-check these, never invoke them.
    ["getInfo","getTableOfContent","getChapterContent","getNames","addName","getQtNames","addQtName","getQtVietPhrases","addQtVietPhrase","removeName","deleteName","clearNames","setNames","updateName","removeNames","deleteNames","resetNames","replaceName","refreshChapter","reloadChapter","clearCache","invalidateCache"].forEach(function(n){
        var v=attempt("typeof "+n,function(){return typeof obj[n];},"error");out.known.push({name:n,type:v});
    });
    return out;
}
function lnpPrint(report){
    Log.log("LOCAL NAME API DEBUG v0.0.10.2");
    if(!report){Log.log("No report");return;}
    Log.log("REPORT "+JSON.stringify({at:report.at,mode:report.mode,bookContext:report.bookContext,localId:report.localId,bookName:report.bookName,error:report.error}));
    if(report.test){Log.log("TEST KEY "+report.test.key);report.test.steps.forEach(function(x){Log.log("TEST "+JSON.stringify(x));});Log.log("TEST FINAL "+JSON.stringify(report.test.final));}
    if(report.inventory){
        var a=report.inventory;
        Log.log("ALL NAMES "+JSON.stringify(a.allNames));
        Log.log("FOR IN "+JSON.stringify(a.enumerable));
        a.levels.forEach(function(l){
            Log.log("LEVEL "+l.depth+" | keys="+JSON.stringify(l.keys)+" | own="+JSON.stringify(l.ownNames));
            l.members.forEach(function(x){Log.log("FIELD "+l.depth+" "+JSON.stringify(x));});
        });
        a.known.forEach(function(x){Log.log("KNOWN "+JSON.stringify(x));});
        a.errors.forEach(function(e){Log.log("ENUM ERROR "+e);});
    }

}
function lnpTest(){
    var steps=[],key="",dict;
    function read(){var d=localBook.getNames();if(!d||typeof d!=="object"||Array.isArray(d))throw Error("getNames không trả object");return d;}
    function has(d,k){return Object.prototype.hasOwnProperty.call(d,k);}
    function state(){var d=read(),present=has(d,key),v=present?d[key]:null;return {present:present,type:present?typeof v:"absent",value:present&&(v===null||typeof v==="string"||typeof v==="number"||typeof v==="boolean")?v:null,count:Object.keys(d).length};}
    function step(label,val){
        var entry={step:label};
        try{var result=localBook.addName(key,val,false);entry.returnType=typeof result;if(typeof result==="boolean"||typeof result==="number")entry.returnValue=result;}catch(e){entry.error=lnpError(e);}
        try{entry.after=state();}catch(e){entry.readError=lnpError(e);}
        steps.push(entry);return entry;
    }
    dict=read();
    do{key="__WCV_LOCAL_PROBE_"+Date.now().toString(36)+"_"+Math.floor(Math.random()*16777216).toString(36)+"__";}while(has(dict,key));
    steps.push({step:"before",after:state()});
    var seed=step("seed","WCV_PROBE_VALUE");
    if(seed.after&&seed.after.present&&seed.after.value==="WCV_PROBE_VALUE"){
        step("empty","");
        var reset=step("seed again","WCV_PROBE_VALUE");
        if(reset.after&&reset.after.present&&reset.after.value==="WCV_PROBE_VALUE")step("null",null);
    }
    var final=state();
    if(final.present){step("neutralize",key);final=state();}
    return {key:key,steps:steps,final:final};
}
function lnpRun(mode){
    var info=lnpInfo(),report={at:Date.now(),mode:mode,bookContext:!!info};
    if(!info){report.error="No book context";return report;}
    report.localId=String(info.id);
    report.bookName=typeof info.name==="string"?info.name:info.name&&typeof info.name.raw==="string"?info.name.raw:"";
    try{report.inventory=lnpInventory(localBook);}catch(e){report.error=lnpError(e);}
    if(mode==="test"){try{report.test=lnpTest();}catch(e){report.error=lnpError(e);}}
    lnpStore(mode==="test"?LNP_TEST:LNP_REPORT,report);return report;
}
function lnpAction(mode){
    try{
        if(mode==="reset"){
            localStorage.removeItem(LNP_REQUEST);localStorage.removeItem(LNP_REPORT);localStorage.removeItem(LNP_TEST);
            return Response.success("Đã reset báo cáo và yêu cầu debug; không sửa từ điển.");
        }
        var old=lnpRead(LNP_REPORT),test=lnpRead(LNP_TEST),pending=lnpRead(LNP_REQUEST);
        if(pending&&pending.expires<=Date.now()){localStorage.removeItem(LNP_REQUEST);pending=null;}
        if(mode==="read"){
            if(old)lnpPrint(old);
            if(test)lnpPrint(test);
            if(pending){Log.log("PENDING "+pending.mode+" | expires="+pending.expires);return Response.success("Đang chờ tải chương qua WikiCV Plus. Mở chương chưa cache rồi quay lại Debug.");}
            if(old&&old.inventory&&old.localId)return Response.success("Đã có báo cáo. Xem log; dùng Reset Local Name API Debug nếu muốn thu thập lại.");
            // v0.0.10.1 reports omitted localId; refresh once automatically rather than blocking test.
            if(old&&!old.localId)Log.log("OLD REPORT: cần thu thập lại một lần để lưu ID truyện.");
            if(lnpInfo()){var r=lnpRun("read");lnpPrint(r);return Response.success("Đã thu thập API; xem log.");}
            lnpStore(LNP_REQUEST,{mode:"read",anyBook:true,expires:Date.now()+1800000});
            Log.log("ARMED read | ANY WikiCV Plus chapter with localBook | expires in 30 minutes");
            return Response.success("Đã bật chờ debug. Thoát cài đặt, mở một chương chưa tải của bất kỳ truyện WikiCV Plus nào, rồi quay lại Debug.");
        }
        if(mode!=="test")throw Error("Unknown probe mode");
        if(pending){Log.log("PENDING "+pending.mode);return Response.success("Đang chờ yêu cầu trước. Mở chương phù hợp hoặc Reset để hủy.");}
        var info=lnpInfo();
        if(!old||!old.inventory||!old.localId){
            // Old inventory cannot prove which book was used. Arm read only, never a write.
            if(info){old=lnpRun("read");lnpPrint(old);}
            else {
                lnpStore(LNP_REQUEST,{mode:"read",anyBook:true,expires:Date.now()+1800000});
                Log.log("ARMED read | refresh old report with book ID");
                return Response.success("Báo cáo cũ chưa lưu ID truyện. Đã bật Debug chỉ đọc; mở chương mới của truyện muốn test, rồi chạy Test lần nữa.");
            }
        }
        if(!old||!old.inventory||!old.localId)throw Error("Chưa có ID truyện từ Debug thành công");
        if(info&&String(info.id)===old.localId){var r=lnpRun("test");lnpPrint(r);return Response.success("Đã test local; xem log.");}
        lnpStore(LNP_REQUEST,{mode:"test",localId:old.localId,bookName:old.bookName||"",expires:Date.now()+1800000,byDebugBook:true});
        Log.log("ARMED test | localId="+old.localId+" | book="+(old.bookName||"(unnamed)")+" | expires in 30 minutes");
        return Response.success("Đã bật test local cho truyện "+(old.bookName||old.localId)+". Mở chương chưa cache bất kỳ của CÙNG truyện rồi quay lại Debug.");
    }catch(e){Log.log("STOP "+lnpError(e));return Response.error(lnpError(e));}
}
function lnpOnChapter(rec){
    var p=lnpRead(LNP_REQUEST);if(!p)return false;
    if(p.expires<=Date.now()){localStorage.removeItem(LNP_REQUEST);return false;}
    var info=lnpInfo();
    if(!info){Log.log("PROBE WAIT: chapter has no localBook context");return false;}
    if(p.mode==="read"&&p.anyBook===true){
        var r=lnpRun("read");
        if(r.inventory){localStorage.removeItem(LNP_REQUEST);lnpPrint(r);}
        else Log.log("PROBE WAIT: inventory not available");
        return true;
    }
    if(p.mode==="test"&&p.byDebugBook===true){
        if(String(info.id)!==p.localId){Log.log("PROBE WAIT: different book ID");return false;}
        // Consume once, only in the book selected by a successful read-only inventory.
        localStorage.removeItem(LNP_REQUEST);
        var t=lnpRun("test");lnpPrint(t);return true;
    }
    // Legacy requests keep original targeting.
    var ctx=bridgeRead(BRIDGE_KEY);
    if(!ctx||ctx.readerMatches!==true||String(info.id)!==p.localId||rec.bookId!==p.bookId||rec.url!==p.url)return false;
    localStorage.removeItem(LNP_REQUEST);
    var r=lnpRun(p.mode);lnpPrint(r);return true;
}

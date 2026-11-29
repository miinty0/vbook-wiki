// Explicit opt-in; local journal only, no API mutation and no dictionary writes.
var WATCH_PREFIX="native_watch_v2:";
function watchRead(id){var v=localStorage.getItem(WATCH_PREFIX+id);return v?JSON.parse(str(v)):null;}
function watchRemember(rec){
    if(typeof nativeWatch==="undefined"||str(nativeWatch)!=="true")return;
    var info=localBook.getInfo();if(!info||!info.id)return;
    var raw=localBook.getNames();if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid dictionary");
    var names=[];Object.keys(raw).sort().forEach(function(k){if(typeof raw[k]!=="string")throw Error("Invalid dictionary value");names.push({word:k,replace:raw[k]});});
    var id=str(info.id),prev=watchRead(id),ctx=bridgeRead(BRIDGE_KEY);
    if(!ctx||ctx.localId!==id||ctx.bookId!==rec.bookId)return;
    var now=Date.now(),events=prev&&prev.bookId===rec.bookId?prev.events||[]:[],seq=prev&&prev.bookId===rec.bookId?Number(prev.seq)||0:0;
    if(prev&&prev.bookId===rec.bookId){
        var old={},cur={};
        prev.names.forEach(function(x){old["$"+x.word]=x.replace;});names.forEach(function(x){cur["$"+x.word]=x.replace;});
        function add(word,before,after){
            events.push({seq:++seq,word:word,before:before,after:after,observedAt:now,previousFetchedUrl:prev.lastFetchedUrl,previousReaderCandidate:prev.readerCandidate||null,currentFetchedUrl:rec.url,currentReaderCandidate:ctx.readerCandidate||null,bookId:rec.bookId,status:after===null?"local-delete-only":"pending-review"});
        }
        names.forEach(function(x){var k="$"+x.word;if(!Object.prototype.hasOwnProperty.call(old,k)||old[k]!==x.replace)add(x.word,Object.prototype.hasOwnProperty.call(old,k)?old[k]:null,x.replace);});
        prev.names.forEach(function(x){if(!Object.prototype.hasOwnProperty.call(cur,"$"+x.word))add(x.word,x.replace,null);});
    }
    var dropped=(prev&&prev.bookId===rec.bookId?Number(prev.dropped)||0:0)+Math.max(0,events.length-200);
    localStorage.setItem(WATCH_PREFIX+id,JSON.stringify({bookId:rec.bookId,localId:id,names:names,events:events.slice(-200),seq:seq,dropped:dropped,at:now,lastFetchedUrl:rec.url,readerCandidate:ctx.readerCandidate||null}));
}
function watchAction(reset){
try{
    Log.log("WikiCV Plus v0.0.9.2 | native watch");
    var ctx=bridgeRead(BRIDGE_KEY);if(!ctx||!ctx.localId)throw Error("Chưa có localBook từ chap.js. Tải chương mới.");
    if(reset){localStorage.removeItem(WATCH_PREFIX+ctx.localId);return Response.success("Đã bỏ mốc theo dõi; không thay đổi từ điển.");}
    var w=watchRead(ctx.localId);if(!w)throw Error("Chưa có mốc. Bật Theo dõi thay đổi rồi tải chương mới.");
    Log.log("Book: "+w.bookId+" | Baseline names: "+w.names.length);
    Log.log("Last fetched URL: "+w.lastFetchedUrl);
    Log.log("Reader candidate: "+w.readerCandidate);
    Log.log("Changes: "+w.events.length+" | Older events dropped: "+w.dropped);
    w.events.forEach(function(e){Log.log("CHANGE: "+JSON.stringify(e));});
    return Response.success("Đã ghi nhận "+w.events.length+" thay đổi; không gửi POST.");
}catch(e){Log.log("STOP: "+str(e.message||e));return Response.error(str(e.message||e));}
}

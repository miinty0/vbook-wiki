load("config.js");
load("alignment.js");
load("names.js");
// Deliberately restricted to a single previously confirmed test record.
var TEST_BOOK="6b0be4113ccb721a28476db6",TEST_CHAPTER="6b0be421c42c447975eb9282",CN="陈墨",VI="Trần Mặc";
function commonHeaders(id,url){
    var c=typeof wikicvCookie==="undefined"?"":str(wikicvCookie).trim();
    if(!c)throw Error("Missing configured WikiCV cookie");
    var re=/(?:^|;\s*)wkdth_bookNameList=([^;]*)/,m=re.exec(c),sections=m?m[1].split("|"):[],keep=[];
    for(var i=0;i<sections.length;i++)if(sections[i]&&sections[i].split("=")[0]!==id)keep.push(sections[i]);
    keep.push(id+"=COMMON");
    c=c.replace(/(?:^|;\s*)wkdth_bookNameList=[^;]*/g,"").replace(/^;\s*/,"");
    c+=(c?"; ":"")+"wkdth_bookNameList="+keep.slice(-37).join("|");
    var h={Cookie:c,"Accept":"application/json, text/javascript, */*; q=0.01","X-Requested-With":"XMLHttpRequest","Cache-Control":"no-cache","Accept-Language":"vi"};
    if(url)h.Referer=urlOf(url);
    return h;
}
function execute(){
var attempted=false;
try{
Log.log("WikiCV Plus v0.0.6 | controlled ADD");
var url=urlOf(typeof probeUrl==="undefined"?"":str(probeUrl).trim());
var token=editKey(url),rec=chapterRecord(request(url,{},token),url);
if(rec.bookId!==TEST_BOOK||rec.chapterId!==TEST_CHAPTER)throw Error("Wrong book/chapter: test is restricted to original chapter");
Log.log("Book/chapter verified");
var before=commonSnapshot(TEST_BOOK);
Log.log("COMMON before: "+before.rows.length+"; admin: "+before.canEdit);
if(!before.canEdit)throw Error("No confirmed COMMON admin permission");
if(findCN(before,CN).length)throw Error("STOP: 陈墨 already exists in COMMON; no POST");
// The Chinese key was independently confirmed by v0.0.4. Do not require
// the old Vietnamese rendering to survive deletion of its name entry.
var rr=ranges(rec,VI);
Log.log("Case-insensitive candidates: "+JSON.stringify(rr.slice(0,3)));
var h=commonHeaders(TEST_BOOK,url),query={bookId:TEST_BOOK,nameCn:CN,nameVi:VI,listType:"1"},pairs=[];
Log.log("Checking known Chinese key directly: "+CN);
for(var k in query)if(Object.prototype.hasOwnProperty.call(query,k))pairs.push(encodeURIComponent(k)+"="+encodeURIComponent(query[k]).replace(/%20/g,"+"));
var check=fetch(BASE+"/name/check?"+pairs.join("&"),{headers:h});
Log.log("name/check HTTP "+check.status);
if(!check.ok)throw Error("name/check HTTP "+check.status);
var data=check.json();
Log.log("Lookup: "+JSON.stringify({err:data&&data.err,cn:data&&data.data&&data.data.name_cn,exists:data&&data.data&&data.data.exists}));
if(!data||data.err!==0||!data.data||data.data.name_cn!==CN||!(data.data.exists===false||data.data.exists===0))throw Error("Lookup did not confirm exact missing name; no POST");
Log.log("Preflight verified: "+CN+" = "+VI+" / COMMON / missing");
var fresh=commonSnapshot(TEST_BOOK);
if(!fresh.canEdit||findCN(fresh,CN).length)throw Error("State changed before POST; stopped");
h["Content-Type"]="application/x-www-form-urlencoded; charset=UTF-8";
h.Origin=BASE;
var body="submit=add&bookId="+encodeURIComponent(TEST_BOOK)+"&nameCn="+encodeURIComponent(CN)+"&nameVi="+encodeURIComponent(VI).replace(/%20/g,"+");
attempted=true;
var post=fetch(BASE+"/name",{method:"POST",headers:h,body:body});
Log.log("POST /name HTTP "+post.status);
var apiOK=false;
if(post.ok){try{var result=post.json();apiOK=!!(result&&result.err===0);Log.log("POST API err: "+(result?result.err:"empty"));}catch(e){Log.log("POST response not JSON");}}
var after=commonSnapshot(TEST_BOOK),match=findCN(after,CN);
Log.log("COMMON after: "+after.rows.length);
Log.log("VERIFY: "+JSON.stringify(match));
if(match.length===1&&match[0].vi===VI&&apiOK)return Response.success("VERIFIED: 陈墨 = Trần Mặc in COMMON");
if(match.length===1&&match[0].vi===VI)return Response.error("Name present after POST but API success not confirmed. Do not retry.");
return Response.error("POST attempted; verify failed. Check WikiCV manually before retry.");
}catch(e){var msg=(attempted?"POST attempted; check WikiCV before retry. ":"No POST. ")+str(e.message||e);Log.log("STOP: "+msg);return Response.error(msg);}
}

// Name mutations are explicit actions; each writes at most once.
function form(o){var a=[];for(var k in o)if(Object.prototype.hasOwnProperty.call(o,k)&&o[k]!=null)a.push(encodeURIComponent(k)+"="+encodeURIComponent(str(o[k])).replace(/%20/g,"+"));return a.join("&");}
function targetHeaders(id,folder,url){
var c=typeof wikicvCookie==="undefined"?"":str(wikicvCookie).trim();if(!c)throw Error("Cần cookie WikiCV");
var re=/(?:^|;\s*)wkdth_bookNameList=([^;]*)/,m=re.exec(c),parts=m?m[1].split("|"):[],keep=[];
for(var i=0;i<parts.length;i++)if(parts[i]&&parts[i].split("=")[0]!==id)keep.push(parts[i]);
keep.push(id+"="+folder);c=c.replace(/(?:^|;\s*)wkdth_bookNameList=[^;]*/g,"").replace(/^;\s*/,"");c+=(c?"; ":"")+"wkdth_bookNameList="+keep.slice(-37).join("|");
return {Cookie:c,Accept:"application/json, text/javascript, */*; q=0.01","X-Requested-With":"XMLHttpRequest","Cache-Control":"no-cache","Accept-Language":"vi",Referer:url};
}
function getJson(path,q,h){var r=fetch(BASE+path+"?"+form(q),{headers:h});if(!r.ok)throw Error(path+" HTTP "+r.status);var j=r.json();if(!j||j.err!==0||!j.data)throw Error(path+" API err "+(j?j.err:"empty"));return j.data;}
function yes(v){return v===true||v===1;}
function snapshot(id,folder,h){var d=getJson("/name-list",{bookId:id,id:folder,_:Date.now()},h),html=str(d.content),rows=[];
if(!/id\s*=\s*["']listName["']/i.test(html))throw Error("Không xác định được danh sách name");
Html.parse(html).select("#listName li").forEach(function(e){var cn=str(e.attr("data-ncn")).trim();if(cn)rows.push({cn:cn,vi:str(e.attr("data-nvi")).trim(),lt:str(e.attr("data-lt"))});});
return {rows:rows,canEdit:folder==="COMMON"?yes(d.is_admin):yes(d.is_indiv)};
}
function matches(s,cn){return s.rows.filter(function(x){return x.cn===cn;});}
function checkedName(id,cn,vi,lt,h,extra){var q={bookId:id,nameCn:cn,nameVi:vi,listType:lt};if(extra){q.chapterId=extra.chapterId;q.nameCnStartIndex=extra.start;q.nameCnEndIndex=extra.end;}return getJson("/name/check",q,h);}
// A known Chinese key can be checked in a chapter without any alignment offsets.
function checkedChapterName(id,chapterId,cn,lt,h){
    if(!cn||!/^[a-f0-9]{24}$/i.test(id)||!/^[a-f0-9]{24}$/i.test(chapterId))throw Error("Thiếu chữ Hán hoặc ID truyện/chương");
    return checkedName(id,cn,"",lt,h,{chapterId:chapterId,start:-1,end:-1});
}
function runName(mode){
var attempted=false;
try{
Log.log("WikiCV Plus v0.0.8.1 | "+mode);
var url=typeof probeUrl==="undefined"?"":str(probeUrl).trim();
if(!url){var info=localBook.getInfo();if(info)url=str(info.path);}
if(!url)throw Error("Nhập URL truyện hoặc chương");url=urlOf(url);
var folder=typeof nameFolder==="undefined"?"COMMON":str(nameFolder).trim().toUpperCase();if(folder!=="COMMON"&&folder!=="INDIV")throw Error("Bộ name phải là COMMON hoặc INDIV");
var cn=typeof nameCn==="undefined"?"":str(nameCn).trim(),vi=typeof nameVi==="undefined"?"":str(nameVi).trim(),old=typeof expectedVi==="undefined"?"":str(expectedVi).trim(),word=typeof probeText==="undefined"?"":str(probeText).trim();
var knownCn=!!cn;
if((mode==="add"||mode==="edit")&&!vi)throw Error("Nhập name tiếng Việt mới");
if((mode==="edit"||mode==="delete")&&!old)throw Error("Nhập name tiếng Việt hiện tại để tránh sửa nhầm");
if(mode==="delete"&&(typeof confirmDelete==="undefined"||str(confirmDelete).trim()!=="DELETE"))throw Error("Nhập DELETE để xác nhận");
var token=editKey(url),readerC=readerCookie(url,configuredCookie()),raw=str(request(url,{},token,url,readerC).text()),doc=Html.parse(raw),id=variable(raw,"bookId")||val(doc,"#bookId","value");
if(!/^[a-f0-9]{24}$/i.test(id))throw Error("Không xác định bookId");
rememberBookId(url,id);
var desired=readerCookie(url,configuredCookie());if(!cn&&desired!==readerC){raw=str(request(url,{},token,url,desired).text());readerC=desired;}
var h=targetHeaders(id,folder,url),lt=folder==="INDIV"?"3":"1";
token=discoverEditKey(raw)||token;
if(token)h.Cookie=withEditCookie(h.Cookie,token);
var s=snapshot(id,folder,h);
Log.log("Write destination: "+folder+" | listType="+lt);
Log.log("Book: "+id+" | Folder: "+folder+" | Count: "+s.rows.length+" | Can edit: "+s.canEdit);
if(!cn){if(!word)throw Error("Nhập chữ Hán hoặc từ tiếng Việt");
var mapped=mappingPage(url,raw,token,readerC);raw=mapped.raw;token=mapped.token;
if(token)h.Cookie=withEditCookie(h.Cookie,token);
var rec=chapterRecord({text:function(){return raw;}},url),rr=ranges(rec,word);
Log.log("Mapping count: "+rec.align.length+"; chapterId: "+!!rec.chapterId+"; candidates: "+JSON.stringify(rr));
if(rec.bookId!==id)throw Error("Book ID changed");
if(!rec.chapterId)throw Error("Thiếu chapterId");
if(!rr.length)throw Error("Có mapping nhưng không tìm thấy cụm tiếng Việt trong chương");
if(rr.length>=20)throw Error("Có >=20 vị trí; nhập chữ Hán để tránh chọn nhầm");
var keys={};for(var i=0;i<rr.length;i++){if(!rr[i].exact)throw Error("Vùng chọn không khớp ranh giới; nhập chữ Hán");var mh=targetHeaders(id,folder,url);mh.Cookie=withEditCookie(readerC,token);var a=checkedName(id,"",rr[i].vi,lt,mh,{chapterId:rec.chapterId,start:rr[i].start,end:rr[i].end});if(!a.name_cn)throw Error("Không xác định chữ Hán");keys[a.name_cn]=true;}
var choices=Object.keys(keys);Log.log("CN candidates: "+JSON.stringify(choices));if(choices.length!==1)throw Error("Nhiều chữ Hán; nhập đúng chữ Hán");cn=choices[0];
}
var hits=matches(s,cn);if(hits.length>1)throw Error("Trùng chữ Hán trong bộ name; dừng");
var chapterId=variable(raw,"chapterId");
var check=knownCn&&/^[a-f0-9]{24}$/i.test(chapterId)?checkedChapterName(id,chapterId,cn,lt,h):checkedName(id,cn,hits.length?hits[0].vi:vi,lt,h);
if(check.name_cn!==cn)throw Error("API trả chữ Hán khác");
Log.log("Lookup: "+JSON.stringify({cn:cn,cv:check.name_cv,py:check.name_py,exists:check.exists,current:hits.length?hits[0].vi:null}));
if(mode==="preview")return Response.success("Tra cứu xong; xem log");
if(!s.canEdit)throw Error("Không có quyền chỉnh sửa bộ name");
if(mode==="add"&&(hits.length||!(check.exists===false||check.exists===0)))throw Error("Name đã tồn tại hoặc trạng thái chưa rõ; dùng Edit Name");
if(mode!=="add"&&(!hits.length||!yes(check.exists)||hits[0].vi!==old))throw Error("Name hiện tại không khớp; tra cứu lại");
if(mode==="edit"&&vi===old)throw Error("Name mới giống name cũ");
if(mode!=="add"&&hits[0].lt&&hits[0].lt!==lt)throw Error("listType không khớp bộ name");
var fresh=snapshot(id,folder,h);if(!fresh.canEdit||JSON.stringify(matches(fresh,cn))!==JSON.stringify(hits))throw Error("Dữ liệu đã thay đổi; dừng");
var other=folder==="COMMON"?"INDIV":"COMMON",otherH=targetHeaders(id,other,url);
if(token)otherH.Cookie=withEditCookie(otherH.Cookie,token);
var otherBefore=snapshot(id,other,otherH),otherHits=matches(otherBefore,cn);
Log.log("BEFORE "+folder+": "+JSON.stringify(hits)+" | "+other+": "+JSON.stringify(otherHits));
// Native WikiCV form uses the same fields for add, edit and delete.
// Always specify listType, particularly INDIV=3, independently of reader selection.
var body={bookId:id,nameCn:cn,nameCv:str(check.name_cv),namePy:str(check.name_py),nameVi:mode==="delete"?old:vi,submit:mode==="delete"?"del":mode,listType:lt};
if(mode==="add"&&(!body.nameCv||!body.namePy))throw Error("Thiếu nameCv/namePy từ name/check; không gửi POST");
h["Content-Type"]="application/x-www-form-urlencoded; charset=UTF-8";h.Origin=BASE;
Log.log("POST "+mode+" | target="+folder+" | listType="+lt+": "+cn+" | "+old+" -> "+(mode==="delete"?"[DELETE]":vi));
attempted=true;var p=fetch(BASE+"/name",{method:"POST",headers:h,body:form(body)});Log.log("POST HTTP "+p.status);var ok=false;if(p.ok)try{var j=p.json();ok=j&&j.err===0;Log.log("POST API err: "+(j?j.err:"empty"));}catch(e){}
var after=snapshot(id,folder,h),found=matches(after,cn),verified=mode==="delete"?found.length===0:found.length===1&&found[0].vi===vi;
var otherAfter=snapshot(id,other,otherH),otherFound=matches(otherAfter,cn);
var unchanged=JSON.stringify(otherFound)===JSON.stringify(otherHits);
Log.log("VERIFY "+folder+": "+JSON.stringify(found));
Log.log("VERIFY "+other+": "+JSON.stringify(otherFound)+" | unchanged="+unchanged);
if(!unchanged)throw Error("CẢNH BÁO: bộ name ngoài đích đã thay đổi. Không tự sửa/xóa hoặc retry.");
if(ok&&verified)return Response.success("VERIFIED "+mode+" "+folder+": "+cn);
throw Error("Không xác nhận được cả API và kết quả đúng bộ name. Kiểm tra website trước khi thử lại.");
}catch(e){var msg=(attempted?"POST đã gửi; kiểm tra WikiCV trước khi retry. ":"Chưa gửi POST. ")+str(e.message||e);Log.log("STOP: "+msg);return Response.error(msg);}
}

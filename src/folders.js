// Read-only folder APIs and extension-local ordered selection.
function folderTarget(){
    var u=typeof probeUrl==="undefined"?"":str(probeUrl).trim(),info=null;
    if(!u){info=localBook.getInfo();if(info)u=str(info.path);}
    if(!u)throw Error("Nhập URL truyện hoặc chương");
    u=urlOf(u);var raw=str(readPage(u).text()),id=variable(raw,"bookId")||val(Html.parse(raw),"#bookId","value");
    if(!/^[a-f0-9]{24}$/i.test(id))throw Error("Không xác định bookId");
    rememberBookId(u,id);return {url:u,id:id,localId:info?str(info.id):""};
}
function folderHeaders(t,c){return {Cookie:c,Referer:t.url,"Accept-Language":"vi","X-Requested-With":"XMLHttpRequest","Cache-Control":"no-cache"};}
function folderList(t,c){
    var r=fetch(BASE+"/book-name-list?bookId="+encodeURIComponent(t.id),{headers:folderHeaders(t,c)});
    if(!r.ok)throw Error("book-name-list HTTP "+r.status);
    var a=[],seen={};r.html().select(".name-list").forEach(function(e){
        var x=e.select("input[name=nameListId]").first(),id=str(x.attr("value")).trim();
        if(!id||seen[id])return;seen[id]=true;
        var attrs=x.attributes(),n=val(e,".list-total p").replace(/[^\d]/g,"");
        a.push({id:id,label:val(e,".list-name p")||id,count:n?Number(n):null,indiv:str(x.attr("data-indiv"))==="1",checked:Object.prototype.hasOwnProperty.call(attrs,"checked")});
    });
    if(!a.length)throw Error("Không tìm thấy bộ name");return a;
}
function actualOrder(t,fs,c){
    var ids=folderCookieIds(c,t.id),valid={},indiv="";
    fs.forEach(function(x){valid[x.id]=true;if(x.indiv)indiv=x.id;});
    var a=[];ids.forEach(function(id){if(id==="INDIV"&&indiv)id=indiv;if(valid[id]&&a.indexOf(id)<0)a.push(id);});
    return a.length?a:fs.filter(function(x){return x.checked;}).map(function(x){return x.id;});
}
function nameRows(t,id,c){
    var u=BASE+"/name-list?bookId="+encodeURIComponent(t.id)+"&id="+encodeURIComponent(id)+"&_="+Date.now();
    var r=fetch(u,{headers:folderHeaders(t,c)});if(!r.ok)throw Error("name-list HTTP "+r.status);
    var j=r.json();if(!j||j.err!==0||!j.data||typeof j.data.content!=="string"||!j.data.content)throw Error("name-list response invalid");
    var a=[];Html.parse(j.data.content).select("#listName li").forEach(function(e){var cn=str(e.attr("data-ncn")).trim(),vi=str(e.attr("data-nvi")).trim();if(cn&&vi)a.push({cn:cn,vi:vi,lt:str(e.attr("data-lt"))});});
    if(!/id\s*=\s*["']listName["']/i.test(j.data.content))throw Error("Không xác định danh sách name");
    return {rows:a,canEdit:!!(j.data.is_admin||j.data.is_indiv)};
}
function selectionAction(mode){
try{
Log.log("WikiCV Plus v0.0.8.1 | "+mode);
var t=folderTarget(),original=configuredCookie(),current=readSelection(t.id),c=current?withFolderCookie(original,t.id,current):original,fs=folderList(t,c);
Log.log("Book: "+t.id);
if(mode==="folders"){fs.forEach(function(x){Log.log(x.id+" | "+x.label+" | "+(x.count===null?"?":x.count)+" name");});Log.log("Saved selection: "+JSON.stringify(current));Log.log("Applied order: "+JSON.stringify(actualOrder(t,fs,c)));return Response.success("Đã tải "+fs.length+" bộ name");}
if(mode==="reset"){localStorage.removeItem(selectionKey(t.id));var reset=folderList(t,withFolderCookie(original,t.id,folderCookieIds(original,t.id)));Log.log("Reset; cookie order: "+JSON.stringify(actualOrder(t,reset,original)));return Response.success("Đã bỏ cấu hình riêng cho truyện");}
if(mode==="select"){
    var input=typeof selectedFolders==="undefined"?"":str(selectedFolders).trim();
    if(!input)throw Error("Nhập ID bộ name theo thứ tự, ví dụ COMMON,INDIV");
    var ids=input.split(",").map(function(x){return x.trim();}),valid={},indiv="";
    fs.forEach(function(x){valid[x.id]=true;if(x.indiv)indiv=x.id;});
    ids=ids.map(function(x){return x==="INDIV"&&indiv?indiv:x;});
    if(ids.length>3)throw Error("Tối đa 3 bộ name");
    for(var i=0;i<ids.length;i++)if(!valid[ids[i]]||ids.indexOf(ids[i])!==i)throw Error("ID không hợp lệ hoặc trùng: "+ids[i]);
    var next=withFolderCookie(original,t.id,ids),verify=folderList(t,next);
    var checked=verify.filter(function(x){return x.checked;}).map(function(x){return x.id;});
    Log.log("Requested order: "+JSON.stringify(ids));Log.log("Server checked: "+JSON.stringify(checked));
    if(checked.length!==ids.length||ids.some(function(x){return checked.indexOf(x)<0;}))throw Error("Server chưa xác nhận đủ bộ name; không lưu cấu hình");
    localStorage.setItem(selectionKey(t.id),JSON.stringify(ids));if(JSON.stringify(readSelection(t.id))!==JSON.stringify(ids))throw Error("Lưu local thất bại");
    Log.log("Saved order: "+JSON.stringify(ids));return Response.success("Đã lưu lựa chọn. Tải lại chương để áp dụng.");
}
var target=typeof viewFolder==="undefined"?"ALL":str(viewFolder).trim()||"ALL",filter=typeof nameFilter==="undefined"?"":str(nameFilter).trim().toLowerCase(),total=0,shown=0,stored=0;
var selected=fs.filter(function(x){return target==="ALL"||x.id===target;});if(!selected.length)throw Error("ID bộ name không tồn tại");
for(var k=0;k<selected.length;k++){
    var item=selected[k],data=nameRows(t,item.id,c),rows=data.rows;
    Log.log("["+item.id+"] "+item.label+" | "+rows.length+" name | canEdit="+data.canEdit);total+=rows.length;
    // Cache entire folder as a single local record so deleted entries cannot persist in stale rows.
    localStorage.setItem("wiki_names:"+t.id+":"+item.id,JSON.stringify({folder:item,rows:rows,loadedAt:Date.now()}));
    try{if(localDatabase.upsert(t.localId,"wiki_names",t.id+":"+item.id,JSON.stringify({bookId:t.id,folder:item,rows:rows})))stored++;}catch(e){}
    for(var n=0;n<rows.length;n++){var line=rows[n].cn+"="+rows[n].vi;if(filter&&line.toLowerCase().indexOf(filter)<0)continue;if(shown<400)Log.log(line);shown++;}
}
Log.log("Total: "+total+" | Matches: "+shown+" | Database folders: "+stored);
if(shown>400)Log.log("Log giới hạn 400 name; dùng bộ lọc để xem phần còn lại.");
return Response.success("Đã tải "+total+" name; khớp "+shown);
}catch(e){Log.log("STOP: "+str(e.message||e));return Response.error(str(e.message||e));}
}

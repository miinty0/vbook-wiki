function folders(id){
var d=request("/book-name-list",{bookId:id}).html(),a=[];
d.select(".name-list").forEach(function(e){var v=val(e,"input[name=nameListId]","value");if(v)a.push({id:v,label:val(e,".list-name p")});});return a;
}
function getNames(id,folder){
var j=request("/name-list",{bookId:id,id:folder}).json();
if(!j||j.err!==0||!j.data)throw Error("name-list invalid");
var s=str(j.data.content),re=/<li\b[^>]*>/gi,m,count=0;
while((m=re.exec(s))!==null)if(/\bdata-ncn\s*=/.test(m[0]))count++;
return {count:count,canEdit:!!(j.data.is_admin||j.data.is_indiv)};
}

function commonSnapshot(id){
    var res=fetch(BASE+"/name-list?bookId="+encodeURIComponent(id)+"&id=COMMON",{headers:commonHeaders(id),queries:{_ : String(Date.now())}});
    if(!res.ok)throw Error("COMMON HTTP "+res.status);
    var j=res.json();
    if(!j||j.err!==0||!j.data||typeof j.data.content!=="string"||!j.data.content)throw Error("COMMON response invalid");
    var d=Html.parse(j.data.content),rows=[];
    d.select("#listName li").forEach(function(e){
        var cn=str(e.attr("data-ncn")).trim(),vi=str(e.attr("data-nvi")).trim();
        if(cn)rows.push({cn:cn,vi:vi});
    });
    if(!str(d.select("#listName").html()) && !/#listName|id\s*=\s*["']listName["']/i.test(j.data.content))throw Error("Cannot identify name list");
    return {rows:rows,canEdit:j.data.is_admin===true||j.data.is_admin===1};
}
function findCN(s,cn){return s.rows.filter(function(x){return x.cn===cn;});}

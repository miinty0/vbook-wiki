// Only WikiCV search URLs. Keep unknown/repeated server query fields intact.
function filterUrl(raw){
    raw=str(raw).trim();
    var m=/^(?:(?:https?:\/\/)?(?:www\.)?wikicv\.org)?\/tim-kiem\/?(?:\?([^#]*))?(?:#.*)?$/i.exec(raw);
    if(!m)return "";
    var pairs=(m[1]||"").split("&").filter(function(x){return !!x;}),out=[],qs=false;
    pairs.forEach(function(pair){
        var key=pair.split("=")[0],decoded;
        try{decoded=decodeURIComponent(key.replace(/\+/g," "));}catch(e){throw Error("Tham số URL không hợp lệ");}
        if(decoded==="start")return;
        if(decoded==="qs")qs=true;
        out.push(pair);
    });
    if(!qs)out.unshift("qs=1");
    return BASE+"/tim-kiem?"+out.join("&");
}
function filterPageUrl(raw,start){var u=filterUrl(raw);if(!u)throw Error("Chỉ hỗ trợ URL /tim-kiem của WikiCV");return u+"&start="+start;}
function filterExpression(raw){return /^[+-]/.test(str(raw).trim());}
function filterInput(raw){raw=str(raw).trim();return filterUrl(raw)||(filterExpression(raw)?raw:"");}
function filterRawRows(){
    var raw=typeof wikiSearchFilters==="undefined"?"[]":str(wikiSearchFilters),a;
    try{a=JSON.parse(raw);}catch(e){throw Error("Danh sách bộ lọc không phải JSON hợp lệ");}
    if(!Array.isArray(a))throw Error("Bộ lọc phải là danh sách");return a;
}
function filterCurrentText(){
    var a=filterRawRows(),out=[];
    a.forEach(function(x,i){
        if(typeof x!=="string")throw Error("Bộ lọc dòng "+(i+1)+" không hợp lệ");
        x=x.trim();if(!x||x.indexOf("|")>=0||filterUrl(x))return;
        if(!filterExpression(x))throw Error("Dòng "+(i+1)+": dùng +Tên tag hoặc -Tên tag");
        out.push(x);
    });
    return out.join(" ");
}
function filterRows(){
    var a=filterRawRows(),rows=[],errors=[],seen={};
    a.forEach(function(x,i){
        try{
            if(typeof x!=="string")throw Error("Không phải văn bản");
            var bar=x.indexOf("|"),title=bar<0?(filterExpression(x)?x.trim():"Bộ lọc "+(i+1)):x.slice(0,bar).trim(),u=filterInput(bar<0?x:x.slice(bar+1));
            if(!title||!u)throw Error("Dùng +Tên tag -Tên tag, hoặc Tên | URL /tim-kiem");
            var k="$"+title.toLowerCase();if(seen[k])throw Error("Tên trùng");
            seen[k]=true;rows.push({title:title,input:u,script:"advanced_search.js"});
        }catch(e){errors.push("Dòng "+(i+1)+": "+str(e.message||e));}
    });
    return {rows:rows,errors:errors};
}
function filterNamed(query){
    var key=str(query).trim().slice(1).trim().toLowerCase(),r=filterRows();
    for(var i=0;i<r.rows.length;i++)if(r.rows[i].title.toLowerCase()===key)return r.rows[i].input;
    throw Error("Không tìm thấy bộ lọc @"+key+(r.errors.length?"; "+r.errors.join("; "):""));
}

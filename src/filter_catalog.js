// Live checkbox/option catalog from /tim-kiem. No fixed tag IDs.
var FC_KEY="wiki_filter_catalog_v1",FC_TTL=86400000,FC_GROUPS=["status","official","gender","age","ending","genre","tag","ntag"],FC_LIMIT=20,FC_NONE="— Tất cả / không chọn —",FC_CURRENT="@lọc nâng cao";
function fcNorm(s){return str(s).trim().replace(/\s+/g," ").toLowerCase();}
function fcRead(){
    try{var x=JSON.parse(str(localStorage.getItem(FC_KEY)));if(x&&x.at&&x.groups&&FC_GROUPS.every(function(k){return Array.isArray(x.groups[k])&&x.groups[k].length>0;}))return x;}catch(e){}
    return null;
}
function fcParse(doc,old){
    var labels={},groups={},seen={};
    doc.select("label[for]").forEach(function(e){var id=str(e.attr("for"));if(id)labels["$"+id]=str(e.text()).trim();});
    FC_GROUPS.forEach(function(k){groups[k]=[];seen[k]={};});
    doc.select("input[type=checkbox][name]").forEach(function(e){
        var k=str(e.attr("name"));if(FC_GROUPS.indexOf(k)<0)return;
        var id=str(e.attr("value")),label=labels["$"+str(e.attr("id"))];
        if(!/^[a-f0-9]{24}$/i.test(id)||!label||seen[k]["$"+id])return;
        seen[k]["$"+id]=true;groups[k].push({id:id,name:label});
    });
    FC_GROUPS.forEach(function(k){if(!groups[k].length)throw Error("Thiếu nhóm "+k);});
    if(groups.tag.length<50||groups.tag.length!==groups.ntag.length||groups.tag.some(function(x){return !seen.ntag["$"+x.id];}))throw Error("Danh mục tag chưa đầy đủ");
    if(old&&groups.tag.length<old.groups.tag.length*0.75)throw Error("Danh mục tag giảm bất thường; giữ cache");
    ["tc","m","y"].forEach(function(k){
        groups[k]=[];doc.select("select[name="+k+"] option").forEach(function(e){var id=str(e.attr("value")),label=str(e.text()).trim();if(id&&label)groups[k].push({id:id,name:label});});
        if(!groups[k].length)throw Error("Thiếu lựa chọn "+k);
    });
    Object.keys(groups).forEach(function(k){
        var counts={};groups[k].forEach(function(x){var z="$"+fcNorm(x.name);counts[z]=(counts[z]||0)+1;});
        groups[k].forEach(function(x){x.label=counts["$"+fcNorm(x.name)]>1?x.name+" ["+x.id+"]":x.name;});
    });
    return {at:Date.now(),groups:groups};
}
function fcLoad(force){
    var old=fcRead();if(!force&&old&&Date.now()-old.at<FC_TTL)return old;
    // Back off after a failed refresh so each settings change does not hammer WikiCV.
    var last=Number(localStorage.getItem(FC_KEY+":attempt")||0);
    if(!force&&old&&Date.now()-last<300000)return old;
    if(!force&&!old&&Date.now()-last<300000)throw Error("Chưa tải được danh mục; dùng Refresh Search Filters");
    localStorage.setItem(FC_KEY+":attempt",String(Date.now()));
    try{
        var r=fetch(BASE+"/tim-kiem",{headers:searchHeaders()});if(!r.ok)throw Error("HTTP "+r.status);
        var next=fcParse(r.html(),old);localStorage.setItem(FC_KEY,JSON.stringify(next));return next;
    }catch(e){if(old&&!force){try{Log.log("FILTER CACHE: "+str(e.message||e));}catch(ignored){}return old;}throw e;}
}
function fcGet(k){try{return str(localConfig.getItem("wiki_af_"+k));}catch(e){return "";}}
function fcSelected(k){var v=fcGet(k);return v&&v!==FC_NONE?v:"";}
function fcFind(cat,k,value){
    var a=cat.groups[k]||[],hits=a.filter(function(x){return fcNorm(x.label)===fcNorm(value);});
    if(hits.length!==1)throw Error("Không còn hoặc không rõ lựa chọn "+k+": "+value+"; cập nhật và chọn lại");
    return hits[0].id;
}
function fcBuild(cat){
    var pairs=["qs=1"],tags={},excluded={};
    function add(k,v){pairs.push(encodeURIComponent(k)+"="+encodeURIComponent(v));}
    ["status","official","gender","age","ending","genre","tc"].forEach(function(k){var v=fcSelected(k);if(v)add(k,fcFind(cat,k,v));});
    ["tag","ntag"].forEach(function(k){var used=k==="tag"?tags:excluded;
        for(var i=1;i<=FC_LIMIT;i++){var v=fcSelected(k+"_"+i);if(!v)continue;var id=fcFind(cat,k,v);if(used["$"+id])continue;used["$"+id]=true;add(k,id);}
    });
    Object.keys(tags).forEach(function(id){if(excluded[id])throw Error("Một tag được chọn cả cần có và loại trừ");});
    var month=fcSelected("m"),year=fcSelected("y");
    if(month||year){if(!month||!year)throw Error("Chọn cả tháng và năm, hoặc bỏ cả hai");add("tf","1");add("m",fcFind(cat,"m",month));add("y",fcFind(cat,"y",year));}else add("tf","0");
    add("q",fcGet("q").trim());return BASE+"/tim-kiem?"+pairs.join("&");
}
function fcIsCurrent(q){return fcNorm(q)===fcNorm(FC_CURRENT);}
function fcSelect(cat,k,key,title){
    var a=(cat.groups[k]||[]).map(function(x){return x.label;});
    if(k==="tag"||k==="ntag")a.sort(function(a,b){return a.toLowerCase().localeCompare(b.toLowerCase());});
    a.unshift(FC_NONE);var saved=fcSelected(key);
    if(saved&&a.indexOf(saved)<0)a.push(saved);
    return {title:title,mode:"select",values:a,default:FC_NONE};
}
function fcSchema(){
    var cat=fcLoad(false),out={};
    out.wiki_af_q={title:"Tìm kiếm nâng cao · Từ khóa",mode:"input",default:""};
    var names={status:"Tình trạng",official:"Nguyên sang / Diễn sinh",gender:"Đối tượng",age:"Thời đại",ending:"Kết cục",genre:"Thể loại",tc:"Số chương"};
    Object.keys(names).forEach(function(k){out["wiki_af_"+k]=fcSelect(cat,k,k,names[k]);});
    ["tag","ntag"].forEach(function(k){
        var last=0;
        for(var i=1;i<=FC_LIMIT;i++)if(fcSelected(k+"_"+i))last=i;
        var count=Math.min(FC_LIMIT,last+1);
        for(var j=1;j<=count;j++)out["wiki_af_"+k+"_"+j]=fcSelect(cat,k,k+"_"+j,(k==="tag"?"Tag cần có":"Tag loại trừ")+" "+j);
    });
    out.wiki_af_m=fcSelect(cat,"m","m","Tháng");out.wiki_af_y=fcSelect(cat,"y","y","Năm");
    return out;
}

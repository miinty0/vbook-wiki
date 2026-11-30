// Live checkbox/option catalog from /tim-kiem. No fixed tag IDs.
var FC_KEY="wiki_filter_catalog_v1",FC_TTL=86400000,FC_GROUPS=["status","official","gender","age","ending","genre","tag","ntag"],FC_LIMIT=20,FC_SIGNED_LIMIT=40,FC_NONE="— Tất cả / không chọn —",FC_CURRENT="@lọc nâng cao";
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
// Keep legacy dynamic settings readable until the user changes each combined slot.
 // Slots 1..20 inherit old positive selections and 21..40 inherit exclusions,
 // compacted in that order; explicit "none" overrides the migrated default.
function fcLegacyTags(){
    var a=[];["tag","ntag"].forEach(function(k){
        for(var i=1;i<=FC_LIMIT;i++){var v=fcSelected(k+"_"+i);if(v)a.push((k==="tag"?"+":"-")+v);}
    });return a;
}
function fcSignedValue(i,legacy){
    var raw=fcGet("signed_tag_"+i);
    if(raw)return raw===FC_NONE?"":raw;
    return legacy[i-1]||"";
}
function fcSignedOptions(cat){
    var a=[];
    ["tag","ntag"].forEach(function(k){
        (cat.groups[k]||[]).forEach(function(x){a.push((k==="tag"?"+":"-")+x.label);});
    });
    a.sort(function(a,b){var c=a.slice(1).toLowerCase().localeCompare(b.slice(1).toLowerCase());return c||(a.charAt(0)==="+"?-1:1);});
    return [FC_NONE].concat(a);
}
// Signed text uses whitespace before each sign as separator. Multiword labels remain intact.
function fcTextTags(raw){
    raw=str(raw).trim();if(!filterExpression(raw))throw Error("Dùng +Tên tag hoặc -Tên tag");
    var a=raw.split(/\s+(?=[+-])/),out=[];
    a.forEach(function(x){x=x.trim();if(!/^[+-]\s*\S/.test(x))throw Error("Tag thiếu tên: "+x);out.push(x.charAt(0)+x.slice(1).trim());});
    return out;
}
function fcTextUrl(cat,raw){
    var a=fcTextTags(raw),pairs=["qs=1"],seen={};
    a.forEach(function(v){
        var k=v.charAt(0)==="+"?"tag":"ntag",name=v.slice(1),id=fcFind(cat,k,name),key="$"+id;
        if(seen[key]&&seen[key]!==k)throw Error("Tag vừa cần có vừa loại trừ: "+name);
        if(!seen[key]){seen[key]=k;pairs.push(k+"="+encodeURIComponent(id));}
    });
    return BASE+"/tim-kiem?"+pairs.join("&")+"&tf=0&q=";
}
function fcCurrentUrl(){
    var raw=filterCurrentText();
    if(raw)return fcTextUrl(fcLoad(false),raw);
    var legacy=fcLegacyTags(),has=false;
    for(var i=1;i<=FC_SIGNED_LIMIT;i++)if(fcSignedValue(i,legacy))has=true;
    ["status","official","gender","age","ending","genre","tc","m","y","q"].forEach(function(k){if(fcSelected(k))has=true;});
    if(!has)throw Error("Chưa có bộ lọc hiện tại. Thêm +Xuyên nhanh +Nữ công trong Bộ lọc tìm kiếm tùy chỉnh hoặc nhập trực tiếp vào Search.");
    return fcBuild(fcLoad(false));
}
function fcBuild(cat){
    var pairs=["qs=1"],tags={},excluded={};
    function add(k,v){pairs.push(encodeURIComponent(k)+"="+encodeURIComponent(v));}
    ["status","official","gender","age","ending","genre","tc"].forEach(function(k){var v=fcSelected(k);if(v)add(k,fcFind(cat,k,v));});
    var legacy=fcLegacyTags();
    for(var i=1;i<=FC_SIGNED_LIMIT;i++){
        var v=fcSignedValue(i,legacy);if(!v)continue;
        var sign=v.charAt(0);if(sign!=="+"&&sign!=="-")throw Error("Tag phải bắt đầu bằng + hoặc -: "+v);
        var k=sign==="+"?"tag":"ntag",id=fcFind(cat,k,v.slice(1)),used=k==="tag"?tags:excluded;
        if(used["$"+id])continue;used["$"+id]=true;add(k,id);
    }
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
    var legacy=fcLegacyTags(),last=0,options=fcSignedOptions(cat);
    for(var i=1;i<=FC_SIGNED_LIMIT;i++)if(fcSignedValue(i,legacy))last=i;
    var count=Math.min(FC_SIGNED_LIMIT,last+1);
    for(var j=1;j<=count;j++){
        var saved=fcSignedValue(j,legacy),values=options.slice();
        if(saved&&values.indexOf(saved)<0)values.push(saved);
        out["wiki_af_signed_tag_"+j]={title:"Tag "+j+" (+ cần có / - loại trừ)",mode:"select",values:values,default:saved||FC_NONE};
    }
    out.wiki_af_m=fcSelect(cat,"m","m","Tháng");out.wiki_af_y=fcSelect(cat,"y","y","Năm");
    return out;
}

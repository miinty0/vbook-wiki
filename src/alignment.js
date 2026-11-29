function readAlignment(html){
    var m=/\balignIndexes\s*=\s*(\[\s*(?:\[\s*\d+\s*,\s*\d+\s*\]\s*,?\s*)*\])/.exec(html);
    if(!m)return [];
    // Only parse validated numeric pairs, never execute page scripts.
    var a=[],pair=/\[\s*(\d+)\s*,\s*(\d+)\s*\]/g,p;
    while((p=pair.exec(m[1]))!==null)a.push([Number(p[1]),Number(p[2])]);
    for(var i=1;i<a.length;i++)if(a[i][0]<a[i-1][0]||a[i][1]<a[i-1][1])throw Error("Mapping không tăng");
    return a;
}
function chapterRecord(r,url){
    var html=str(r.text()),d=Html.parse(html),body=first(d,"#bookContentBody");
    if(!body)throw Error("Không thấy nội dung chương");
    var content=str(body.html());
    if(!content)throw Error("Nội dung chương rỗng");
    var t="";
    body.select("p").forEach(function(p){
        // Match the site's direct paragraph text; do not count nested markup.
        p.select("*").remove();
        t+=str(p.text()).trim();
    });
    t=t.replace(/Â·/g,"").trim();
    return {url:url,bookId:variable(html,"bookId")||val(d,"#bookId","value"),chapterId:variable(html,"chapterId"),part:null,text:t,align:readAlignment(html),content:content};
}
function ranges(rec,word){
    var out=[],pos=0,at;
    if(!word)return out;
    var hay=rec.text.toLowerCase(),needle=word.toLowerCase();
    if(hay.length!==rec.text.length||needle.length!==word.length)return out;
    while((at=hay.indexOf(needle,pos))!==-1&&out.length<20){
        var a=rec.align,b=null,c=null,end=at+word.length;
        for(var i=0;i<a.length;i++){if(a[i][0]<=at)b=a[i];else if(a[i][0]>=end){c=a[i];break;}}
        if(b&&c)out.push({vi:rec.text.slice(b[0],c[0]).trim(),start:b[1],end:c[1],exact:rec.text.slice(b[0],c[0]).trim().toLowerCase()===needle});
        pos=end;
    }
    return out;
}
function saveRecord(rec){
    try{
        var info=localBook.getInfo();
        if(info&&info.id)return localDatabase.upsert(str(info.id),"wiki_alignment",rec.url,JSON.stringify(rec));
        return false;
    }catch(e){return false;}
}

function mappingPage(url,raw,token,selectedCookie){
    var a=readAlignment(raw),key=discoverEditKey(raw);
    Log.log("Initial mapping: "+a.length+"; Add Name button token: "+!!key);
    if(key)token=key;
    if(a.length)return {raw:raw,token:token};
    if(!/\/truyen\/[^/]+\/[^/?#]+/.test(url))throw Error("URL không phải chương");
    if(!token)throw Error("Không thấy token Add Name trong HTML chương");
    raw=str(request(url,{},token,url,selectedCookie).text());
    a=readAlignment(raw);
    Log.log("Mapping after activation: "+a.length);
    if(!a.length)throw Error("Server không trả alignIndexes sau khi bật Add Name");
    return {raw:raw,token:token};
}

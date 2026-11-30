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


// Diagnostic only. Do not relax the existing range acceptance policy.
function mappingDiagnostics(rec,word){
    var t=rec.text,a=rec.align,hay=t.toLowerCase(),needle=word.toLowerCase();
    var d={word:word,url:rec.url,bookId:rec.bookId,chapterId:rec.chapterId,alignmentCount:a.length,textLength:t.length,firstPair:a.length?a[0]:null,lastPair:a.length?a[a.length-1]:null,occurrences:[],total:0,truncated:false};
    if(!needle||hay.length!==t.length||needle.length!==word.length){d.error="Empty or case-fold length mismatch";return d;}
    var at,pos=0;
    while((at=hay.indexOf(needle,pos))!==-1){
        var end=at+word.length,b=null,c=null,bi=-1,ci=-1;
        d.total++;pos=end;
        if(d.occurrences.length>=20){d.truncated=true;continue;}
        for(var i=0;i<a.length;i++){if(a[i][0]<=at){b=a[i];bi=i;}else if(a[i][0]>=end){c=a[i];ci=i;break;}}
        var v=b&&c?t.slice(b[0],c[0]):null;
        d.occurrences.push({viStart:at,viEnd:end,selected:t.slice(at,end),left:b,right:c,cnStart:b?b[1]:null,cnEnd:c?c[1]:null,mappedText:v,exact:v!==null&&v.trim().toLowerCase()===needle,before:t.slice(Math.max(0,at-45),at),after:t.slice(end,end+45),nearLeft:bi>=0?a.slice(Math.max(0,bi-2),bi+3):[],nearRight:ci>=0?a.slice(Math.max(0,ci-2),ci+3):[]});
    }
    return d;
}


// Native commands need only the first exact occurrence, even beyond the diagnostic cap.
function firstExactNameRange(rec,word){
    var t=rec.text,a=rec.align,hay=t.toLowerCase(),needle=word.toLowerCase();
    if(!needle||hay.length!==t.length||needle.length!==word.length)return null;
    var pos=0,at,li=-1,ri=0,occurrence=0;
    while((at=hay.indexOf(needle,pos))!==-1){
        var end=at+word.length;
        occurrence++;pos=end;
        while(li+1<a.length&&a[li+1][0]<=at)li++;
        ri=Math.max(ri,li+1);
        while(ri<a.length&&a[ri][0]<end)ri++;
        if(li<0||ri>=a.length)continue;
        var b=a[li],c=a[ri],v=t.slice(b[0],c[0]).trim();
        if(c[0]<=t.length&&c[1]>b[1]&&v.toLowerCase()===needle)return {vi:v,start:b[1],end:c[1],viStart:at,viEnd:end,occurrence:occurrence};
    }
    return null;
}

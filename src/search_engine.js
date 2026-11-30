// Search-specific parser; leave home/genre list behavior unchanged.
function searchHeaders(){var h={"User-Agent":"Mozilla/5.0 (Linux; Android 11; sdk_gphone64_x86_64 Build/RSR1.201013.001.A1) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36","Accept":"text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8","Accept-Language":"vi,en-US;q=0.9,en;q=0.8"};var c=configuredCookie().replace(/^"|"$/g,"");if(c)h.Cookie=c;return h;}
function searchLink(raw){
    raw=str(raw).trim();if(/^\/\/(?:www\.)?wikicv\.org\//i.test(raw))raw="https:"+raw;
    if(/^truyen\//.test(raw))raw="/"+raw;
    if(!/^(?:https:\/\/(?:www\.)?wikicv\.org)?\/truyen\/[^/?#]+\/?(?:[?#].*)?$/i.test(raw))return "";
    return bookUrl(raw.split("#")[0]);
}
function searchParse(doc,start,d){
    var rows=[],seen={};d.items=doc.select(".book-item").size();d.skipped=[];d.selectors={cover:0,title:0,tooltip:0,other:0};
    doc.select(".book-item").forEach(function(e){
        var name=val(e,"h5.book-title"),link="",selected="",raws=[];
        var selectors=["a.cover-wrapper","h5.book-title a","a.tooltipped","a[href]"],labels=["cover","title","tooltip","other"];
        for(var i=0;i<selectors.length&&!link;i++){
            e.select(selectors[i]).forEach(function(a){var raw=str(a.attr("href"));if(raw&&raws.length<8&&raws.indexOf(raw)<0)raws.push(raw);if(!link){var l=searchLink(raw);if(l){link=l;selected=labels[i];}}});
        }
        if(!name||!link){if(d.skipped.length<12)d.skipped.push({name:name,reason:!name?"missing title":"no valid book link",hrefs:raws});return;}
        if(seen["$"+link])return;seen["$"+link]=true;d.selectors[selected]++;
        rows.push({name:name,link:link,cover:coverUrl(val(e,"img","data-src")||val(e,"img","src")),description:"",host:BASE,tag:val(e,"p.book-gender")});
    });
    d.valid=rows.length;d.title=val(doc,"title");d.next=false;
    doc.select(".pagination li a").forEach(function(e){var h=str(e.attr("href")),m=/[?&]start=(\d+)/.exec(h);if(m&&Number(m[1])>start)d.next=true;});
    return rows;
}
function searchRun(query,page,legacy){
    query=str(query).trim();var p=Math.max(1,parseInt(page,10)||1),start=(p-1)*20,d={query:query,page:p,mode:legacy?"legacy":"alex-compatible"},rows=[];
    if(!query)return {rows:rows,next:"",debug:d};
    var custom=typeof fcIsCurrent==="function"&&fcIsCurrent(query)?fcCurrentUrl():query.charAt(0)==="@"?filterNamed(query):filterInput(query);
    if(filterExpression(custom))custom=fcTextUrl(fcLoad(false),custom);
    var direct=custom?"":searchLink(query),url=custom?filterPageUrl(custom,start):direct||BASE+"/tim-kiem?"+(legacy?"qs=1&q="+encodeURIComponent(query):"q="+encodeURIComponent(query)+"&qs=1")+"&start="+start;
    if(custom)d.mode="advanced";
    d.url=url;var r=fetch(url,{headers:legacy?readHeaders(url):searchHeaders()});d.http=r.status;d.finalUrl=str(r.url);
    if(!r.ok)return {rows:rows,next:"",debug:d,error:"HTTP "+r.status};
    var doc=r.html();
    if(direct){var name=val(doc,".cover-info h2");d.title=val(doc,"title");if(name)rows.push({name:name,link:direct,cover:coverUrl(val(doc,".book-info .cover-wrapper img","data-src")||val(doc,".book-info .cover-wrapper img","src")),description:"",host:BASE});d.valid=rows.length;return {rows:rows,next:"",debug:d};}
    rows=searchParse(doc,start,d);
    if(!rows.length&&/đăng nhập|dang nhap|login|access denied|just a moment/i.test(d.title||""))return {rows:rows,next:"",debug:d,error:"WikiCV yêu cầu đăng nhập hoặc chặn truy cập; kiểm tra cookie"};
    if(d.items>0&&!rows.length)return {rows:rows,next:"",debug:d,error:"Có danh sách truyện nhưng không đọc được kết quả"};
    return {rows:rows,next:d.next&&rows.length?String(p+1):"",debug:d};
}
function searchRemember(d){try{localStorage.setItem("wiki_search_last_v1",JSON.stringify(d));}catch(e){}}

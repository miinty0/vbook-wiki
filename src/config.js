var BASE = "https://wikicv.org";
function urlOf(s) {
    s = String(s || "");
    if (/^https:\/\/(?:www\.)?wikicv\.org(?:\/|$)/i.test(s)) return s.replace(/^https:\/\/www\./i,"https://");
    if (/^\/(?!\/)/.test(s)) return BASE+s;
    throw Error("URL WikiCV không hợp lệ");
}
function request(s, query, token, referer, selectedCookie) {
    var u=urlOf(s), h={"Accept-Language":"vi","X-Requested-With":"XMLHttpRequest"};
    var c=selectedCookie==null?configuredCookie():selectedCookie;
    if (token) c=withEditCookie(c,token);
    if(c) h.Cookie=c;
    if(referer) h.Referer=urlOf(referer);
    if(s==="/name/check"){
        h.Accept="application/json, text/javascript, */*; q=0.01";
        var pairs=[];
        for(var k in query)if(Object.prototype.hasOwnProperty.call(query,k)&&query[k]!=null)pairs.push(encodeURIComponent(k)+"="+encodeURIComponent(String(query[k])).replace(/%20/g,"+"));
        u+="?"+pairs.join("&");
        return fetch(u,{headers:h});
    }
    var r=fetch(u,{headers:h,queries:query||{}});
    if(!r.ok) throw Error("HTTP "+r.status);
    return r;
}
function str(x){return x==null?"":String(x);}
function variable(html,key){
    var m=new RegExp("\\b"+key+"\\s*=\\s*['\"]([^'\"]+)['\"]").exec(html);
    return m?m[1]:"";
}
function first(doc,selector){return doc.select(selector).first();}
function val(doc,selector,attr){var e=first(doc,selector);return e?str(attr?e.attr(attr):e.text()):"";}
function bookUrl(url){return urlOf(url).split("?")[0].split("/").slice(0,5).join("/");}
function editKey(url){return typeof editToken==="undefined"?"":str(editToken).trim();}
function withEditCookie(c,token){
    if(!token)return c;
    var re=/(?:^|;\s*)wkdth_bookEditName=([^;]*)/,m=re.exec(c),old=m?m[1].split("|").filter(function(x){return !!x;}):[];
    old=old.filter(function(x){return x!==token;});old.push(token);
    c=c.replace(/(?:^|;\s*)wkdth_bookEditName=[^;]*/g,"").replace(/^;\s*/,"");
    return c+(c?"; ":"")+"wkdth_bookEditName="+old.slice(-10).join("|");
}
function discoverEditKey(raw){
    var keys={};Html.parse(raw).select("[data-action=activateEditName]").forEach(function(e){
        var k=str(e.attr("data-id")).trim();if(/^[A-Za-z0-9~_-]{8,100}$/.test(k))keys[k]=true;
    });
    var a=Object.keys(keys);if(a.length>1)throw Error("Nhiều token Add Name khác nhau");return a.length===1?a[0]:"";
}

function coverUrl(s){s=str(s);if(/^\/\//.test(s))return "https:"+s;if(/^https?:\/\//i.test(s))return s;return s?BASE+"/"+s.replace(/^\//,""):"";}
function setting(k,v){return v==null?"":str(v).trim();}
function readPage(u){var r=fetch(urlOf(u),{headers:readHeaders(u)});if(!r.ok)throw Error("HTTP "+r.status);return r;}
function readHeaders(u){var h={"Accept":"text/html,application/xhtml+xml,*/*","Accept-Language":"vi","Referer":BASE+"/"};var c=typeof wikicvCookie==="undefined"?"":str(wikicvCookie).trim();if(c)h.Cookie=c;return h;}

function configuredCookie(){return typeof wikicvCookie==="undefined"?"":str(wikicvCookie).trim();}
function folderCookieIds(c,id){
    var m=/(?:^|;\s*)wkdth_bookNameList=([^;]*)/.exec(c),parts=m?m[1].split("|"):[];
    for(var i=0;i<parts.length;i++){var p=parts[i].indexOf("=");if(p>=0&&parts[i].slice(0,p)===id)return parts[i].slice(p+1).split(",").filter(function(x){return !!x;});}
    return [];
}
function withFolderCookie(c,id,ids){
    var re=/(?:^|;\s*)wkdth_bookNameList=([^;]*)/,m=re.exec(c),parts=m?m[1].split("|"):[],keep=[];
    for(var i=0;i<parts.length;i++)if(parts[i]&&parts[i].split("=")[0]!==id)keep.push(parts[i]);
    if(ids.length)keep.push(id+"="+ids.join(","));
    c=c.replace(/(?:^|;\s*)wkdth_bookNameList=[^;]*/g,"").replace(/^;\s*/,"");
    // Explicit empty cookie clears the jar value, including when no other book entries remain.
    return c+(c?"; ":"")+"wkdth_bookNameList="+keep.slice(-37).join("|");
}
function selectionKey(id){return "wiki_selection:"+id;}
function readSelection(id){
    var v=localStorage.getItem(selectionKey(id));if(v==null||v==="")return null;
    var a=JSON.parse(str(v));if(!Array.isArray(a)||a.length<1||a.length>3)throw Error("Invalid saved selection");return a;
}
function bookIdCacheKey(url){return "wiki_book_id:"+bookUrl(url);}
function knownBookId(url){try{return str(localStorage.getItem(bookIdCacheKey(url)));}catch(e){return "";}}
function rememberBookId(url,id){if(/^[a-f0-9]{24}$/i.test(id))try{localStorage.setItem(bookIdCacheKey(url),id);}catch(e){}}
function editSyncEnabled(){return typeof editNameSync==="undefined"||str(editNameSync)==="true";}
function autoReadKey(id){return "wiki_auto_read_v1:"+id;}
function autoReadIds(id){var v=localStorage.getItem(autoReadKey(id));if(v){var a=JSON.parse(str(v));if(Array.isArray(a)&&a.length&&a.length<=2)return a;}return ["COMMON","INDIV"];}
function readerCookie(url,c){
    var id=knownBookId(url);if(!id||!c)return c;
    return withFolderCookie(c,id,autoReadIds(id));
}

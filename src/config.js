var BASE = "https://wikicv.org";
function urlOf(s) {
    s = String(s || "");
    if (/^https:\/\/(?:www\.)?wikicv\.org(?:\/|$)/i.test(s)) return s.replace(/^https:\/\/www\./i,"https://");
    if (/^\/(?!\/)/.test(s)) return BASE+s;
    throw Error("URL WikiCV không hợp lệ");
}
function request(s, query, token, referer) {
    var u=urlOf(s), h={"Accept-Language":"vi","X-Requested-With":"XMLHttpRequest"};
    var c=typeof wikicvCookie==="undefined"?"":String(wikicvCookie).trim();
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

var BASE = "https://wikicv.org";
function urlOf(s) {
    s = String(s || "");
    if (/^https:\/\/(?:www\.)?wikicv\.org(?:\/|$)/i.test(s)) return s.replace(/^https:\/\/www\./i,"https://");
    if (/^\/(?!\/)/.test(s)) return BASE+s;
    throw Error("URL WikiCV không hợp lệ");
}
function request(s, query, token) {
    var u=urlOf(s), h={"Accept-Language":"vi","X-Requested-With":"XMLHttpRequest"};
    var c=typeof wikicvCookie==="undefined"?"":String(wikicvCookie).trim();
    if (token) {
        var found=/(?:^|;\s*)wkdth_bookEditName=([^;]*)/.exec(c);
        var old=found?found[1].split("|"):[];
        if (old.indexOf(token)<0) old.push(token);
        c=c.replace(/(?:^|;\s*)wkdth_bookEditName=[^;]*/g,"").replace(/^;\s*/,"");
        c+=(c?"; ":"")+"wkdth_bookEditName="+old.slice(-10).join("|");
    }
    if(c) h.Cookie=c;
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
function editKey(url){var k=typeof editToken==="undefined"?"":str(editToken).trim();if(k)return k;var slug=bookUrl(url).split("/").pop();var m=/-([A-Za-z0-9_-]{16})$/.exec(slug);return m?m[1]:"";}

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
function readHeaders(u){var h={"Accept":"text/html,application/xhtml+xml,*/*","Accept-Language":"vi","Referer":BASE+"/"};var c=configuredCookie();if(c)h.Cookie=c;return h;}

function configuredCookie(){return typeof wikicvCookie==="undefined"?"":str(wikicvCookie).replace(/^\s*Cookie:\s*/i,"").replace(/[\r\n]+/g,"").trim().replace(/^"|"$/g,"");}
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

// Static server filter parameters; no network needed to render settings.
function applyStaticFilters(u){
 if(!/\/tim-kiem(?:\?|$)/.test(u))return u;
 u=u.replace(/([?&])qs=2(?=&|$)/,'$1qs=1');
 var pairs=[];function add(k,v){if(v&&!new RegExp('[?&]'+k+'=').test(u))pairs.push(k+'='+encodeURIComponent(v));}
 add('qs','1');add('vo','1');
 var v_so=typeof WIKI_SORT==="undefined"?"":str(WIKI_SORT);var m_so={"Mặc định":"","Đọc nhiều nhất":"","Rating cao nhất":"2","Mới nhất":"4"};if(Object.prototype.hasOwnProperty.call(m_so,v_so))add("so",m_so[v_so]);
 var v_status=typeof WIKI_STATUS==="undefined"?"":str(WIKI_STATUS);var m_status={"Tất cả":"","Hoàn thành":"5794f03dd7ced228f4419191","Còn tiếp":"5794f03dd7ced228f4419192","Tạm ngưng":"5921225a12fb5546f4b9e100","Chưa xác minh":"59c6a50112fb553750272b0a"};if(Object.prototype.hasOwnProperty.call(m_status,v_status))add("status",m_status[v_status]);
 var v_gender=typeof WIKI_GENDER==="undefined"?"":str(WIKI_GENDER);var m_gender={"Tất cả":"","Ngôn tình":"5794f03dd7ced228f4419195","Nam sinh":"5794f03dd7ced228f4419196","Đam mỹ":"5794f03dd7ced228f4419197","Bách hợp":"5794f03dd7ced228f4419198","Nữ tôn":"5794f03dd7ced228f4419199","Không CP":"5794f03dd7ced228f441919a","Đa nguyên":"6867732623deea6af9481d15"};if(Object.prototype.hasOwnProperty.call(m_gender,v_gender))add("gender",m_gender[v_gender]);
 var v_official=typeof WIKI_OFFICIAL==="undefined"?"":str(WIKI_OFFICIAL);var m_official={"Tất cả":"","Nguyên sang":"5794f03dd7ced228f4419193","Diễn sinh":"5794f03dd7ced228f4419194"};if(Object.prototype.hasOwnProperty.call(m_official,v_official))add("official",m_official[v_official]);
 var v_tc=typeof WIKI_LENGTH==="undefined"?"":str(WIKI_LENGTH);var m_tc={"Tất cả":"","1 - 20":"1","21 - 50":"2","51 - 100":"3","101 - 200":"4","201 - 300":"5","301 - 500":"6","501 - 1000":"7","Trên 1000":"8"};if(Object.prototype.hasOwnProperty.call(m_tc,v_tc))add("tc",m_tc[v_tc]);
 var v_age=typeof WIKI_AGE==="undefined"?"":str(WIKI_AGE);var m_age={"Tất cả":"","Cổ đại":"5794f03dd7ced228f441919b","Cận đại":"5794f03dd7ced228f441919c","Hiện đại":"5794f03dd7ced228f441919d","Tương lai":"5794f03dd7ced228f441919e","Giả tưởng lịch sử":"6748055223deea071cb36cd5"};if(Object.prototype.hasOwnProperty.call(m_age,v_age))add("age",m_age[v_age]);
 var v_ending=typeof WIKI_ENDING==="undefined"?"":str(WIKI_ENDING);var m_ending={"Tất cả":"","HE":"5794f03dd7ced228f441919f","SE":"5794f03dd7ced228f44191a0","OE":"5794f03dd7ced228f44191a1"};if(Object.prototype.hasOwnProperty.call(m_ending,v_ending))add("ending",m_ending[v_ending]);
 var v_genre=typeof WIKI_GENRE==="undefined"?"":str(WIKI_GENRE);var m_genre={"Tất cả":"","Huyền huyễn":"57d17c94d7ced218fcd2734b","Tiên hiệp":"5794f03dd7ced228f44191a4","Võ hiệp":"5794f03dd7ced228f44191a3","Khoa học viễn tưởng":"5794f03dd7ced228f44191a9","Mạt thế":"5794f03dd7ced228f44191ac","Sinh tồn":"5fd54e6523deea0a1a87e9b9","Tranh bá":"5a1ce8f512fb556782b06f7e","Quân sự":"6785b91d23deea36d63efe7f","Quan trường":"5b10edd012fb550d90428316","Kinh thương":"5794f03dd7ced228f44191d4","Xây dựng":"5fd3abb623deea0a1a87e9b5","Huyền học":"58458dc2d7ced23af03679c5","Trinh thám":"5794f03dd7ced228f44191a7","Kinh dị":"5794f03dd7ced228f44191a6","Làm ruộng":"5794f03dd7ced228f44191c0","Manga anime":"5794f03dd7ced228f44191a8","Phim ảnh":"596bd83012fb557cb030fc5a","Làm sự nghiệp":"6785c24e23deea36d63efe8e","Tình cảm":"5794f03dd7ced228f44191a2"};if(Object.prototype.hasOwnProperty.call(m_genre,v_genre))add("genre",m_genre[v_genre]);
 return pairs.length?u+(u.indexOf('?')<0?'?':'&')+pairs.join('&'):u;
}
function wikiLoginWall(doc){return /Đăng nhập để xem nội dung/i.test(str(doc.text()));}
function wikiLoginHint(){return 'WikiCV yêu cầu đăng nhập. Mở https://wikicv.org trong trình duyệt vBook, đăng nhập, đóng trình duyệt rồi thử lại. Nếu app không chia sẻ phiên, dùng Cookie WikiCV tùy chọn.';}

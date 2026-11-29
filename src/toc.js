load("config.js");
load("crypto.js");
function execute(url){try{
var html=str(readPage(bookUrl(url)).text()),id=variable(html,"bookId"),key=variable(html,"signKey"),m=/function\s+fuzzySign\s*\([^)]*\)\s*\{\s*return\s+\w+\.substring\((\d+)\)/.exec(html);
if(!id||!key)return Response.error("Thiếu bookId/signKey");
var offset=m?Number(m[1]):10,rows=[],seen={};
for(var start=0;start<10020;start+=501){
var raw=key+start+501,sign=CryptoJS.SHA256(raw.slice(offset)+raw.slice(0,offset)).toString(),d=readPage(BASE+"/book/index?bookId="+encodeURIComponent(id)+"&start="+start+"&size=501&signKey="+encodeURIComponent(key)+"&sign="+encodeURIComponent(sign)).html(),els=d.select(".chapter-name a.truncate"),added=0;
els.forEach(function(e){var u=str(e.attr("href")),n=str(e.text());if(!u||!n||u.indexOf("chuong-")<0||seen[u])return;seen[u]=true;rows.push({name:n,url:urlOf(u),host:BASE});added++;});
if(els.size()<501||!added)break;
}
return rows.length?Response.success(rows):Response.error("Mục lục rỗng");
}catch(e){return Response.error(str(e.message));}}
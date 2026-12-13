function listPage(url,page){var start=(Math.max(1,parseInt(page,10)||1)-1)*20;
url=urlOf(url).replace(/([?&])start=[^&]*/g,"$1").replace(/[?&]$/,"").replace(/\?&/g,"?");
url=applyStaticFilters(url);
url+=(url.indexOf("?")<0?"?":"&")+"start="+start;
var doc=readPage(url).html(),rows=[],seen={};
doc.select(".book-item").forEach(function(e){var raw=val(e,"a.tooltipped","href")||val(e,"a.cover-wrapper","href"),name=val(e,"h5.book-title");if(!raw||!name)return;var link;try{link=bookUrl(raw);}catch(err){return;}if(link.indexOf("/truyen/")<0||seen[link])return;seen[link]=true;
rows.push({name:name,link:link,cover:coverUrl(val(e,"img","data-src")||val(e,"img","src")),description:"",host:BASE,tag:val(e,"p.book-gender")});});
if(!rows.length&&wikiLoginWall(doc))return Response.error(wikiLoginHint());
var next=false;doc.select(".pagination li a").forEach(function(e){var h=str(e.attr("href")),m=/[?&]start=(\d+)/.exec(h);if(m&&Number(m[1])>start)next=true;});
return Response.success(rows,next&&rows.length?String(start/20+2):null);}

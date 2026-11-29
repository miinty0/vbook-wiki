load("config.js");
function execute(url){try{
var d=request(bookUrl(url)).html(),name=val(d,".cover-info h2"),author="",status="";
if(!name)return Response.error("Không tìm thấy truyện");
d.select(".cover-info p").forEach(function(p){var t=str(p.text());if(t.indexOf("Tác giả")>=0)author=val(p,"a");if(t.indexOf("Tình trạng")>=0)status=t;});
var desc=first(d,".book-desc-detail");
return Response.success({name:name,author:author,cover:val(d,".book-info .cover-wrapper img","data-src")||val(d,".book-info .cover-wrapper img","src"),description:desc?str(desc.html()):"",ongoing:status.indexOf("Hoàn")<0,host:BASE});
}catch(e){return Response.error(str(e.message));}}
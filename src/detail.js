load("config.js");
function execute(url){try{var d=readPage(bookUrl(url)).html(),name=val(d,".cover-info h2"),author="",status="",genres=[];
if(!name)return Response.error("Không tìm thấy thông tin truyện");
d.select(".cover-info p").forEach(function(p){var t=str(p.text());if(t.indexOf("Tác giả")>=0)author=val(p,"a");if(t.indexOf("Tình trạng")>=0)status=val(p,"a")||t;});
d.select(".book-desc > p").first().select("a").forEach(function(a){var h=str(a.attr("href")),t=str(a.text());if(h&&t)try{genres.push({title:t,input:urlOf(h),script:"gen.js"});}catch(e){}});
return Response.success({name:name,author:author,cover:coverUrl(val(d,".book-info .cover-wrapper img","data-src")||val(d,".book-info .cover-wrapper img","src")),description:str(d.select(".book-desc-detail").html()),ongoing:!/Hoàn|Completed|Full|完结/i.test(status),host:BASE,genres:genres});
}catch(e){return Response.error(str(e.message||e));}}
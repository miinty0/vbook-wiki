load("config.js");
function execute(q,page){
try{
var p=Math.max(1,parseInt(page,10)||1),d=request("/tim-kiem",{q:q,qs:"1",start:String((p-1)*20)}).html(),a=[],seen={};
d.select(".book-item").forEach(function(e){
var link=val(e,"a.cover-wrapper","href"),name=val(e,"h5.book-title");if(!link||!name||seen[link])return;seen[link]=true;
var cover=val(e,"img","data-src")||val(e,"img","src");
a.push({name:name,link:urlOf(link),cover:cover,host:BASE});
});return Response.success(a,a.length>=20?String(p+1):"");
}catch(e){return Response.error(str(e.message));}
}
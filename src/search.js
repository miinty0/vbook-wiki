load("config.js");
load("list.js");
function execute(q,page){try{return listPage(BASE+"/tim-kiem?qs=1&q="+encodeURIComponent(q),page);}catch(e){return Response.error(str(e.message||e));}}
load("config.js");
load("list.js");
function execute(url,page){try{return listPage(url,page);}catch(e){return Response.error(str(e.message||e));}}
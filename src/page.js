load("config.js");
function execute(url){try{return Response.success([bookUrl(url)]);}catch(e){return Response.error(str(e.message||e));}}
load("config.js");
load("search_filters.js");
load("search_engine.js");
load("filter_catalog.js");
function execute(q,page){try{var r=searchRun(q,page,false);searchRemember(r.debug);if(r.error)return Response.error(r.error);return Response.success(r.rows,r.next);}catch(e){return Response.error(str(e.message||e));}}
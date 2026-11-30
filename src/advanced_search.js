load("config.js");
load("search_filters.js");
load("search_engine.js");
load("filter_catalog.js");
function execute(url,page){try{if(!fcIsCurrent(url)&&!filterInput(url))return Response.error("URL bộ lọc WikiCV không hợp lệ");var r=searchRun(url,page,false);searchRemember(r.debug);return r.error?Response.error(r.error):Response.success(r.rows,r.next);}catch(e){return Response.error(str(e.message||e));}}

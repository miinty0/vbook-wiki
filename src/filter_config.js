load("config.js");
load("search_filters.js");
load("search_engine.js");
load("filter_catalog.js");
function execute(){try{return Response.success(fcSchema());}catch(e){try{Log.log("FILTER: "+str(e.message||e));}catch(ignored){}return Response.success({wiki_af_catalog_error:{title:"Không tải được danh mục: "+str(e.message||e)+" · Dùng bộ lọc tùy chỉnh +Tên tag hoặc Refresh Search Filters",mode:"input",default:""}});}}

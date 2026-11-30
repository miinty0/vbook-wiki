load("config.js");
load("search_filters.js");
load("search_engine.js");
load("filter_catalog.js");
function execute(){try{
    var q=typeof searchDebugQuery==="undefined"?"":str(searchDebugQuery).trim();
    if(!q){var old=localStorage.getItem("wiki_search_last_v1");if(old)q=JSON.parse(str(old)).query;}
    if(!q)throw Error("Nhập từ khóa Search Debug hoặc tìm kiếm trước");
    Log.log("WikiCV Plus v0.0.9.4 | Search Debug");
    var r=searchRun(q,"1",false);Log.log("NEW: "+JSON.stringify(r.debug));
    r.rows.slice(0,10).forEach(function(x){Log.log("RESULT: "+x.name+" | "+x.link);});
    if(!r.rows.length&&!searchLink(q)){var old=searchRun(q,"1",true);Log.log("OLD REQUEST: "+JSON.stringify(old.debug));old.rows.slice(0,10).forEach(function(x){Log.log("OLD RESULT: "+x.name+" | "+x.link);});}
    return Response.success("Kết quả parser mới: "+r.rows.length+"; xem log.");
}catch(e){return Response.error(str(e.message||e));}}
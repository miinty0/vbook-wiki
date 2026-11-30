load("config.js");
load("search_filters.js");
load("search_engine.js");
load("filter_catalog.js");
function execute(){try{var c=fcLoad(true);return Response.success("Đã cập nhật "+c.groups.tag.length+" tag từ WikiCV. Mở lại cài đặt để chọn.");}catch(e){return Response.error("Không cập nhật được; cache cũ không bị xóa. "+str(e.message||e));}}

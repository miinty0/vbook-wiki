function folders(id){
var d=request("/book-name-list",{bookId:id}).html(),a=[];
d.select(".name-list").forEach(function(e){var v=val(e,"input[name=nameListId]","value");if(v)a.push({id:v,label:val(e,".list-name p")});});return a;
}
function getNames(id,folder){
var j=request("/name-list",{bookId:id,id:folder}).json();
if(!j||j.err!==0||!j.data)throw Error("name-list invalid");
var s=str(j.data.content),re=/<li\b[^>]*>/gi,m,count=0;
while((m=re.exec(s))!==null)if(/\bdata-ncn\s*=/.test(m[0]))count++;
return {count:count,canEdit:!!(j.data.is_admin||j.data.is_indiv)};
}

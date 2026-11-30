#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),https=require("node:https"),vm=require("node:vm");
function options(argv){
 const out={args:[],input:[]};
 for(let i=0;i<argv.length;i++){let s=argv[i];if(["--url","--root","--timeout","--out","--query","--page","--input"].includes(s)){if(i+1===argv.length)throw Error("Missing "+s);let v=argv[++i];if(s==="--input")out.input.push(v);else out[s.slice(2)]=v;}else if(s.startsWith("--"))throw Error("Unknown option "+s);else out.args.push(s);}
 return out;
}
function envFile(dir){let f=path.join(dir,".env"),o={};if(fs.existsSync(f))for(let l of fs.readFileSync(f,"utf8").split(/\r?\n/)){let m=/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(l);if(m)o[m[1]]=m[2].replace(/^(['"])(.*)\1$/,"$2");}return o;}
function project(start){let p=path.resolve(start);while(!fs.existsSync(path.join(p,"plugin.json"))){let up=path.dirname(p);if(up===p)throw Error("plugin.json not found; use --root");p=up;}return p;}
function payload(root){let plugin=fs.readFileSync(path.join(root,"plugin.json"),"utf8"),manifest=JSON.parse(plugin),src={};for(let n of fs.readdirSync(path.join(root,"src"))){if(n.endsWith(".js")&&fs.lstatSync(path.join(root,"src",n)).isFile())src[n]=fs.readFileSync(path.join(root,"src",n),"utf8");}let icon=path.join(root,"icon.png");return {manifest,src,body:{plugin,icon:fs.existsSync(icon)?fs.readFileSync(icon).toString("base64"):"",src:JSON.stringify(src)}};}
function request(base,route,body,timeout){
 let u=new URL(route,base);if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw Error("Invalid server URL");
 return new Promise((resolve,reject)=>{let b=body===undefined?null:JSON.stringify(body),lib=u.protocol==="https:"?https:http;
 const r=lib.request(u,{method:b===null?"GET":"POST",headers:b===null?{}:{"Content-Type":"application/json","Content-Length":Buffer.byteLength(b)}},res=>{let chunks=[],size=0;res.on("data",c=>{size+=c.length;if(size>64*1024*1024)r.destroy(Error("Response exceeds 64 MB"));else chunks.push(c);});res.on("error",reject);res.on("end",()=>{let raw=Buffer.concat(chunks).toString("utf8");if(res.statusCode!==200)return reject(Error("HTTP "+res.statusCode+" "+route+"; check Developer Server compatibility"));if(route==="/extension/docs"&&!raw.trim().startsWith("{"))return resolve(raw);try{resolve(JSON.parse(raw));}catch(e){reject(Error("Invalid JSON from "+route));}});});
 r.on("error",reject);r.setTimeout(timeout,()=>r.destroy(Error("Timeout "+route)));r.end(b===null?undefined:b);
 });
}
function validate(p){for(let [n,s] of Object.entries(p.src))new vm.Script(s,{filename:n});let scripts=p.manifest.script||{};for(let n of Object.values(scripts))if(!p.src[n])throw Error("Missing script "+n);for(let a of Object.values(p.manifest.actions||{}))if(!p.src[a.script])throw Error("Missing action "+a.script);return Object.keys(p.src).length;}
function check(r){if(!r||r.code!==200)throw Error(r&&r.message||"Developer Server error");return r;}
function envelope(r){check(r);if(!r.data||r.data.code!==0)throw Error(r.data&&r.data.data||"Missing successful Response envelope");return r.data;}
function scriptName(s){s=s.replace(/\\/g,"/");if(s.startsWith("src/"))s=s.slice(4);if(!/^[\w.-]+\.js$/.test(s)||s.includes(".."))throw Error("Use a filename in src/");return s;}
function log(r){if(r&&r.log)console.log("[LOG FROM DEVICE]\n"+r.log);}
async function run(argv){
 const o=options(argv),cmd=o.args.shift(),env=envFile(__dirname),url=o.url||process.env.VBOOK_URL||env.VBOOK_URL||"http://127.0.0.1:8080",timeout=Number(o.timeout||process.env.VBOOK_TIMEOUT_MS||env.VBOOK_TIMEOUT_MS||60000);
 if(!Number.isFinite(timeout)||timeout<=0)throw Error("Invalid timeout");
 const call=(route,body)=>request(url,route,body,timeout);
 if(cmd==="connect"){console.log(check(await call("/connect")));return;}
 if(cmd==="docs"){let r=await call("/extension/docs");console.log(typeof r==="string"?r:JSON.stringify(r,null,2));return;}
 if(!cmd||cmd==="help"){console.log("vbook connect | docs | validate | debug <script> [--input value ...] | install | build | test-all | test-search | test-genre | test-config | test-catalog\nOptions: --url URL --root PATH --timeout MS --query TEXT --page N --out PATH");return;}
 const root=project(o.root||process.cwd()),p=payload(root),count=validate(p);
 if(cmd==="validate"){console.log("[OK] "+count+" scripts, manifest references valid (Node syntax only)");return;}
 async function test(s,args){s=scriptName(s);if(!p.src[s])throw Error("Missing "+s);console.log("[TEST] "+s+" "+JSON.stringify(args));let r=await call("/extension/test",{...p.body,input:JSON.stringify({script:s,vararg:args.map(String)})});log(r);return envelope(r);}
 if(cmd==="debug"){let s=o.args.shift();if(!s)throw Error("Specify script");console.log(JSON.stringify(await test(s,o.input),null,2));return;}
 if(cmd==="install"){check(await call("/extension/install",p.body));console.log("[OK] Development extension installed; config/actions included");return;}
 if(cmd==="build"){let r=check(await call("/extension/build",p.body)),out=path.resolve(o.out||path.join(root,"plugin.zip"));let b=Buffer.from(r.data||"","base64");if(b.length<4||b.readUInt32LE(0)!==0x04034b50)throw Error("Invalid ZIP");fs.writeFileSync(out,b);console.log("[OK] "+out+" "+b.length+" bytes");return;}
 if(cmd==="test-search"){let q=o.query||"+Xuyên nhanh +Nữ công",r=await test("search.js",[q,o.page||"1"]);console.log(JSON.stringify(r,null,2));return;}
 if(cmd==="test-config"){let r=await test("filter_config.js",[]);console.log("[CONFIG KEYS]",Object.keys(r.data||{}));if(r.data&&r.data.wiki_af_catalog_error)throw Error(r.data.wiki_af_catalog_error.title);if(!r.data||!r.data.wiki_af_signed_tag_1)throw Error("Expected dynamic tag field missing");console.log("[OK] schema returned; UI rendering requires manual verification");return;}
 if(cmd==="test-catalog"){console.log(JSON.stringify(await test("refresh_search_filters.js",[]),null,2));return;}
 if(cmd==="test-genre"){let r=await test("genre.js",[]);console.log(JSON.stringify(r,null,2));return;}
 if(cmd==="test-all"){
  let h=(await test("home.js",[])).data;if(!Array.isArray(h)||!h.length)throw Error("Empty home");
  let list=(await test(h[0].script,[h[0].input,"1"])).data;if(!Array.isArray(list)||!list.length)throw Error("Empty list");
  let book=new URL(list[0].link,list[0].host||p.manifest.metadata.source).href;
  let d=(await test("detail.js",[book])).data;if(!d||!d.name)throw Error("Empty detail");
  let tocUrl=book;if(p.manifest.script.page){let a=(await test("page.js",[book])).data;if(!Array.isArray(a)||!a.length)throw Error("Empty TOC pages");tocUrl=a[0];}
  let toc=(await test("toc.js",[tocUrl])).data;if(!Array.isArray(toc)||!toc.length)throw Error("Empty TOC");
  // Deliberately omit chapter by default: WikiCV chap.js can trigger name writes.
  console.log("[OK] Read-only home/list/detail/TOC; chapter and Name writes not exercised");return;
 }
 throw Error("Unknown command "+cmd);
}
module.exports={options,project,payload,validate,request,envelope,scriptName,run};
if(require.main===module)run(process.argv.slice(2)).catch(e=>{console.error("[ERROR] "+e.message);process.exitCode=1;});

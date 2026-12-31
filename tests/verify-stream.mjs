import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import ts from "typescript"
const code=ts.transpileModule(readFileSync("src/app/api/v1/chat/completions/stream.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const recorded=[]
const fixtures={
 "@/lib/config":{key:"local",base:"http://fixture.invalid",strong:"strong"},
 "@/lib/telemetry":{store:()=>({append:async e=>recorded.push(e)})},
 "@/lib/pricing":{cost:(m,i,o)=>(i+o)*(m==="strong"?2:1)}
}
let valid=true
const fake=async (_,opts)=>{
 assert.ok(JSON.parse(opts.body).stream_options.include_usage)
 const source=new ReadableStream({start(controller){
 const send=text=>controller.enqueue(new TextEncoder().encode(text))
 send('data: {"choices":[{"delta":{"content":"He')
 send('llo"}}]}\r\n\r\n')
 if(valid)send('data: {"usage":{"prompt_tokens":4,"completion_tokens":2}}\n\ndata: [DONE]\n\n')
 controller.close()
 }})
 return new Response(source,{headers:{"Content-Type":"text/event-stream"}})
}
const target={}
new Function("exports","require","fetch",code)(target,name=>fixtures[name],fake)
const run=async()=> (await target.stream(new Request("http://localhost"),"{}","scope","id","cheap","short",performance.now())).text()
const good=await run()
assert.match(good,/Hello/)
assert.match(good,/\[DONE\]/)
assert.equal(recorded[0].baseline,12)
assert.equal(recorded[0].cost,6)
valid=false
assert.match(await run(),/Stream interrupted/)
assert.equal(recorded.length,1)
console.log("Stream fixture checks passed")

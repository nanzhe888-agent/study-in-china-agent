import {createServer} from "node:http";
import test from "node:test";
import assert from "node:assert/strict";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";
import {StreamableHTTPClientTransport} from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import {fileURLToPath} from "node:url";

test("External MCP client calls all three tools against a local empty catalog",async t=>{
  const api=createServer((req,res)=>{
    res.setHeader("Content-Type","application/json");
    res.end(JSON.stringify({status:"no_verified_match",programs:[]}));
  });
  await new Promise(resolve=>api.listen(0,"127.0.0.1",resolve));
  t.after(()=>api.close());
  const client=new Client({name:"catalog-qa",version:"1"});
  const transport=process.env.TEST_MCP_PORT ?
    new StreamableHTTPClientTransport(new URL("http://127.0.0.1:"+Number(process.env.TEST_MCP_PORT)+"/mcp")) :
    new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL("./server.mjs",import.meta.url))],
      env:{CHINAPATH_ORIGIN:"http://127.0.0.1:"+api.address().port}});
  try {
    await client.connect(transport);
    const {tools}=await client.listTools();
    assert.equal(tools.length,3);
    for (const tool of tools) {
      assert.equal(tool.annotations.readOnlyHint,true);
      const result=await client.callTool({name:tool.name,arguments:tool.name==="search_china_programs"?
        {degree:"Bachelor",field:"QA-EMPTY",language:"English",intake:"2027 Fall"}:{id:"admission_project:missing"}});
      assert.equal(result.structuredContent?.status,"no_verified_match",JSON.stringify(result));
    }
  } finally { await client.close(); }
});

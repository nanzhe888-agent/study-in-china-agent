import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { z } from "zod";

const api = new URL(process.env.CHINAPATH_ORIGIN || "https://chinapath.org");
if (api.protocol !== "https:" && !["localhost","127.0.0.1"].includes(api.hostname)) throw Error("Use HTTPS");
const id = z.string().regex(/^admission_project:[\w-]{1,140}$/);
const field = z.string().trim().min(1).max(100);
function createServer() {
  const server = new McpServer({name:"chinapath-study-in-china",version:"0.1.0"});
  function tool(name,description,inputSchema,fit=false) {
    server.registerTool(name,{description,inputSchema:z.object(inputSchema).strict(),
      annotations:{readOnlyHint:true,openWorldHint:true}},async args=>{
      try {
        const url = new URL(fit?"/api/v1/fit":"/api/v1/programs",api);
        if(!fit) url.search = new URLSearchParams(args).toString();
        const response=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:"error",
          ...(fit?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(args)}:{})});
        if(!response.ok) throw Error();
        const result=await response.json();
        if(!Array.isArray(result.programs)) throw Error();
        return {structuredContent:result,content:[{type:"text",text:JSON.stringify(result)}]};
      } catch {
        return {isError:true,content:[{type:"text",text:"ChinaPath is unavailable. Do not infer eligibility or a lack of programs."}]};
      }
    });
  }
  tool("search_china_programs","Find current verified programs by exact field, degree, language and intake. Use no personal identifiers.",{
    field,degree:z.enum(["Bachelor","Master","PhD","Associate","Non-degree","Vocational Bachelor"]),
    language:z.enum(["English","Chinese","French","Arabic"]),intake:field.describe("For example 2027 Fall"),schoolSlug:field.optional()});
  tool("check_official_requirements","Read current official requirements and evidence for one returned program ID.",{id});
  tool("evaluate_admission_fit","Check supplied criteria only. Never predict admission. Ask permission before sending grades or budget.",{
    id,hsk:z.number().int().min(1).max(6).optional(),gpaPercent:z.number().min(0).max(100).optional(),ielts:z.number().min(0).max(9).optional(),
    annualBudgetCny:z.number().min(0).max(1e9).optional()},true);
  return server;
}
if (!process.env.MCP_PORT) {
  await createServer().connect(new StdioServerTransport());
} else {
  const app=createMcpExpressApp({host:"127.0.0.1"});
  app.post("/mcp",async(req,res)=>{
    if(req.headers.origin) return res.sendStatus(403);
    const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
    const server=createServer();
    res.on("close",()=>void server.close());
    await server.connect(transport);
    await transport.handleRequest(req,res,req.body);
  });
  app.all("/mcp",(_,res)=>res.sendStatus(405));
  app.listen(Number(process.env.MCP_PORT),"127.0.0.1");
}

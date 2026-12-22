# ChinaPath Study in China Agent

Search degree programs in China, check published requirements and compare a student's criteria with the evidence available for one intake.

## Connect in two steps

1. Add **https://chinapath.org/mcp** as a Streamable HTTP server in your MCP client. Public read-only access needs no API key.
2. Copy [study-in-china](skills/study-in-china) into your client's skills directory or [download the Skill](https://chinapath.org/study-in-china.zip). The Skill guides the conversation. The connected tools supply live data.

Try asking: “Find Chinese-taught bachelor's programs in Physical Education for fall 2027. Show the official source for tuition and tell me what costs are missing.”

[Developer guide](https://chinapath.org/developers) · [ChinaPath](https://chinapath.org/)

## Tool sequence

1. Call `search_china_programs` with exact catalog fields, for example

```json
{"degree":"Bachelor","field":"Physical Education","language":"Chinese","intake":"2027 Fall"}
```

2. Pass a returned `id` to `check_official_requirements`. Check the intake, evidence URL and verification date before quoting a fee or deadline.
3. With permission, call `evaluate_admission_fit` with that ID and optional metrics such as `annualBudgetCny`. An unknown living cost leaves the total budget unresolved.

Never send names, contact details or identity documents. A missing match only describes catalog coverage. Results cannot guarantee admission or funding. Opening a continuation link does not submit a consultation.

## Local adapter for stdio clients

Use Node.js 22.13+ and npm. The adapter sends queries to ChinaPath over HTTPS by default.

```sh
git clone https://github.com/nanzhe888-agent/study-in-china-agent.git
cd study-in-china-agent
npm ci
npm test
```

Replace the example path with the absolute path on your computer.

```json
{"mcpServers":{"chinapath":{"command":"node","args":["/absolute/path/to/study-in-china-agent/server.mjs"]}}}
```

For local HTTP, run `MCP_PORT=3378 node server.mjs` and connect to `http://127.0.0.1:3378/mcp`. Keep it on loopback. Browser origins are blocked. Only override `CHINAPATH_ORIGIN` for a trusted compatible API.

The default test runs against a temporary local fixture. To check the hosted MCP server with synthetic inputs, run `node verify.mjs https://chinapath.org`. The catalog changes over time, so the example can expire.

## License

MIT for this repository's code and Skill. University documents, trademarks and hosted catalog data are outside this license.

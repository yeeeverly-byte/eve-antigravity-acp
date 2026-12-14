// Local only: no agy process, account, or model request.
import assert from 'node:assert/strict'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { McpToolBridge } from '../dist/bridge/mcp-bridge.js'
const bridge = new McpToolBridge(), clients = []
let stage = 'listen'
async function connect(owner) {
  const client = new Client({name:'eve-doctor',version:'1.0.0'})
  clients.push(client)
  const transport = new StreamableHTTPClientTransport(new URL(bridge.url), {
    requestInit:{headers:{authorization:`Bearer ${bridge.tokenFor(owner)}`}}
  })
  await client.connect(transport)
  return client
}
const tools = name => [{name,description:'Local echo',parameters:{type:'object',properties:{}}}]
const check = async (client,name) => {
  assert.deepEqual((await client.listTools()).tools.map(t=>t.name),[name])
  const r = await client.callTool({name,arguments:{}})
  assert.equal(r.content[0].text,name)
}
try {
  await bridge.start()
  const start = (owner,name) => {
    bridge.beginRound(tools(name),owner)
    return bridge.onParked(owner,c=>void bridge.deliverResults([{callId:c.callId,text:name,isError:false}]))
  }
  stage='parallel list + call'
  const detach=start('A','echo_a'); start('B','echo_b')
  const [a,b]=await Promise.all([connect('A'),connect('B')])
  await Promise.all([check(a,'echo_a'),check(b,'echo_b')])
  stage='rotate A and reject stale credential'
  const old=bridge.tokenFor('A')
  detach(); start('A','echo_new')
  const res=await fetch(bridge.url,{method:'POST',headers:{authorization:`Bearer ${old}`,'content-type':'application/json',accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})})
  assert.equal(res.status,401)
  stage='reconnect A + preserve B'
  await Promise.all([check(await connect('A'),'echo_new'),check(b,'echo_b')])
  console.log('PASS: local MCP list, call, isolation, stale token rejection and reconnect. No model tested.')
} catch {
  console.error(`FAIL: ${stage}. Check loopback access and package versions.`); process.exitCode=1
} finally {
  await Promise.allSettled(clients.map(c=>c.close())); await bridge.close()
}

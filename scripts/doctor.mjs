// Local only: no agy process, account, or model request.
import assert from 'node:assert/strict'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { McpToolBridge } from '../dist/bridge/mcp-bridge.js'

const bridge = new McpToolBridge()
const clients = []
let stage = 'listen'

async function connect(owner) {
  const client = new Client({ name: 'eve-doctor', version: '2.4.0-eve.1' })
  clients.push(client)
  const transport = new StreamableHTTPClientTransport(new URL(bridge.url), {
    requestInit: { headers: { authorization: `Bearer ${bridge.tokenFor(owner)}` } },
  })
  await client.connect(transport)
  return client
}

const tools = (name) => [{ name, description: 'Local echo', parameters: { type: 'object', properties: {} } }]

async function check(client, name) {
  const listed = (await client.listTools()).tools.map((t) => t.name)
  assert.deepEqual(listed, [name])
  const result = await client.callTool({ name, arguments: {} })
  assert.equal(result.content[0].text, name)
}

try {
  await bridge.start()
  const start = (owner, name) => {
    bridge.beginRound(tools(name), owner)
    return bridge.onParked(owner, (c) => void bridge.deliverResults([{ callId: c.callId, text: name, isError: false }]))
  }

  stage = 'initial preload gate'
  const detach = start('A', 'echo_a')
  start('B', 'echo_b')
  assert.equal(bridge.hasListedCurrentTools('A'), false)
  assert.equal(bridge.hasListedCurrentTools('B'), false)

  stage = 'parallel list + call + preload readiness'
  const [a, b] = await Promise.all([connect('A'), connect('B')])
  await Promise.all([check(a, 'echo_a'), check(b, 'echo_b')])
  assert.equal(bridge.hasListedCurrentTools('A'), true)
  assert.equal(bridge.hasListedCurrentTools('B'), true)
  const diagA = bridge.scopeDiagnostics('A')
  assert.ok(diagA && diagA.lastListedVersion === diagA.toolsVersion)

  stage = 'rotate A, reset preload gate, and reject stale credential'
  const old = bridge.tokenFor('A')
  detach()
  start('A', 'echo_new')
  assert.equal(bridge.hasListedCurrentTools('A'), false)
  assert.equal(bridge.hasListedCurrentTools('B'), true)
  const res = await fetch(bridge.url, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${old}`,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  })
  assert.equal(res.status, 401)

  stage = 'reconnect A + preserve B'
  await Promise.all([check(await connect('A'), 'echo_new'), check(b, 'echo_b')])
  assert.equal(bridge.hasListedCurrentTools('A'), true)
  assert.equal(bridge.hasListedCurrentTools('B'), true)
  console.log(
    'PASS: local MCP preload gate, list, call, isolation, stale token rejection and reconnect. No model tested.',
  )
} catch {
  console.error(`FAIL: ${stage}. Check loopback access and package versions.`)
  process.exitCode = 1
} finally {
  await Promise.allSettled(clients.map((c) => c.close()))
  await bridge.close()
}

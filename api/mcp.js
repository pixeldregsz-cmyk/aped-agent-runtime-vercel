// Vercel serverless entry for the ApEd ape runtime MCP endpoint.
//
// Vercel routes /api/mcp here; vercel.json rewrites /mcp to /api/mcp so the
// public endpoint stays /mcp, same as the standalone HTTP server.
//
// The handler mirrors server.js's --http branch exactly: stateless — a
// fresh McpServer + transport per request, both closed when the response
// finishes. All tools are pure reads, so nothing is lost. No signing, no
// keys, no write tools (see server.js).

import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createMcpServer } from '../server.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.writeHead(405, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'method not allowed: stateless endpoint, POST only' },
        id: null,
      }),
    );
    return;
  }
  let body;
  {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      res.writeHead(400, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32700, message: 'parse error' }, id: null }));
      return;
    }
  }
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  const server = createMcpServer();
  res.on('close', async () => {
    await transport.close().catch(() => {});
    await server.close().catch(() => {});
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, body);
}

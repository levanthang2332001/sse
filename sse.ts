import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import http from "node:http";
import { z } from "zod";

// Schema cho tool parameters
const addSchema = z.object({
  a: z.number(),
  b: z.number(),
});

// Tạo MCP Server instance
function createMCPServer() {
  const server = new Server(
    {
      name: "sse-server",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Đăng ký tool "add"
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: "add",
          description: "Add two numbers together",
          inputSchema: {
            type: "object",
            properties: {
              a: {
                type: "number",
                description: "First number",
              },
              b: {
                type: "number",
                description: "Second number",
              },
            },
            required: ["a", "b"],
          },
        },
      ],
    };
  });

  // Xử lý tool execution
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (request.params.name === "add") {
      const validated = addSchema.parse(request.params.arguments);
      const result = validated.a + validated.b;

      return {
        content: [
          {
            type: "text",
            text: String(result),
          },
        ],
      };
    }

    throw new Error(`Unknown tool: ${request.params.name}`);
  });

  return server;
}

// Store active transports by session ID
const transports = new Map<string, SSEServerTransport>();

// Tạo HTTP server với Node.js native
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host}`);

  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // SSE endpoint - Establish SSE connection
  if (url.pathname === "/sse" && req.method === "GET") {
    console.log("📡 New SSE connection established");

    try {
      // Tạo MCP server instance mới cho connection này
      const mcpServer = createMCPServer();

      // Tạo SSE transport với Node.js native response
      const transport = new SSEServerTransport("/message", res);

      // Store transport by session ID
      const sessionId = transport.sessionId;
      transports.set(sessionId, transport);

      // Setup cleanup on close
      transport.onclose = () => {
        console.log(`🔌 SSE connection closed for session ${sessionId}`);
        transports.delete(sessionId);
      };

      // Connect server với transport
      await mcpServer.connect(transport);

      console.log(`✅ MCP server connected via SSE transport (session: ${sessionId})`);
    } catch (error) {
      console.error("❌ Error establishing SSE connection:", error);
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Failed to establish SSE connection" }));
      }
    }
    return;
  }

  // POST endpoint - Handle messages from client
  if (url.pathname === "/message" && req.method === "POST") {
    console.log("📨 Received POST to /message");

    // Get session ID from query parameter
    const sessionId = url.searchParams.get("sessionId");

    if (!sessionId) {
      console.error("❌ No session ID provided");
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Missing sessionId parameter" }));
      return;
    }

    // Get transport for this session
    const transport = transports.get(sessionId);

    if (!transport) {
      console.error(`❌ No active transport for session: ${sessionId}`);
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Session not found" }));
      return;
    }

    try {
      // Read request body
      let body = "";
      req.on("data", (chunk) => {
        body += chunk.toString();
      });

      req.on("end", async () => {
        try {
          const parsedBody = JSON.parse(body);
          console.log("📩 Message received:", parsedBody.method || "unknown");

          // Handle the message with transport
          await transport.handlePostMessage(req, res, parsedBody);
        } catch (error) {
          console.error("❌ Error parsing message:", error);
          if (!res.headersSent) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Invalid JSON" }));
          }
        }
      });
    } catch (error) {
      console.error("❌ Error handling POST message:", error);
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Internal server error" }));
      }
    }
    return;
  }

  // Health check
  if (url.pathname === "/health" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        status: "ok",
        server: "sse-mcp-server",
        version: "1.0.0",
      })
    );
    return;
  }

  // Root endpoint
  if (url.pathname === "/" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        name: "sse-server",
        version: "1.0.0",
        transport: "SSE + HTTP (MCP SDK)",
        endpoints: {
          sse: "/sse",
          health: "/health",
        },
        tools: ["add"],
        description: "MCP Server using @modelcontextprotocol/sdk with SSE transport",
      })
    );
    return;
  }

  // 404
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

// Start server
const port = process.env.PORT ? parseInt(process.env.PORT) : 3001;

server.listen(port, () => {
  console.log(`🚀 MCP SSE Server running on http://localhost:${port}`);
  console.log(`📡 SSE endpoint: http://localhost:${port}/sse`);
  console.log(`💚 Health check: http://localhost:${port}/health`);
}).on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${port} is already in use. Please:`);
    console.error(`   1. Stop the other server running on port ${port}`);
    console.error(`   2. Or set a different port: PORT=3002 pnpm start`);
    process.exit(1);
  } else {
    console.error('❌ Server error:', err);
    process.exit(1);
  }
});
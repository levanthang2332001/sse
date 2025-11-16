import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

async function testMCPServer() {
  console.log("🚀 Starting MCP Client test...\n");

  const serverUrl = "http://localhost:3001";

  try {
    // Tạo SSE client transport
    const transport = new SSEClientTransport(new URL(`${serverUrl}/sse`));

    // Tạo MCP client
    const client = new Client(
      {
        name: "test-client",
        version: "1.0.0",
      },
      {
        capabilities: {},
      }
    );

    // Kết nối tới server
    console.log("📡 Connecting to MCP server...");
    await client.connect(transport);
    console.log("✅ Connected successfully!\n");

    // List available tools
    console.log("🔧 Listing available tools...");
    const toolsResponse = await client.listTools();
    console.log("Available tools:", JSON.stringify(toolsResponse.tools, null, 2));
    console.log("");

    // Test tool: add
    console.log("➕ Testing 'add' tool with a=5, b=3...");
    const addResult = await client.callTool({
      name: "add",
      arguments: {
        a: 5,
        b: 3,
      },
    });
    console.log("Result:", JSON.stringify(addResult, null, 2));
    console.log("");

    // Test với số khác
    console.log("➕ Testing 'add' tool with a=100, b=250...");
    const addResult2 = await client.callTool({
      name: "add",
      arguments: {
        a: 100,
        b: 250,
      },
    });
    console.log("Result:", JSON.stringify(addResult2, null, 2));
    console.log("");

    // Đóng kết nối
    console.log("👋 Closing connection...");
    await client.close();
    console.log("✅ Test completed successfully!");
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

// Chạy test
testMCPServer();


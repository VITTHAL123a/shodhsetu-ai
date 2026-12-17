import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

export type ConfiguredMcpServer = {
  id: string;
  url: string;
  token: string;
};

type ConnectedServer = {
  config: ConfiguredMcpServer;
  client: Client;
};

export type ExposedMcpTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  serverId: string;
  originalName: string;
};

const ID_PATTERN = /^[a-z][a-z0-9_-]{0,31}$/;

function parseServers(): ConfiguredMcpServer[] {
  const raw = process.env.SHODHSETU_MCP_SERVERS;
  let servers: ConfiguredMcpServer[];
  if (raw) {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("SHODHSETU_MCP_SERVERS must be a JSON array.");
    servers = parsed as ConfiguredMcpServer[];
  } else {
    const url = process.env.SHODHSETU_MCP_URL;
    const token = process.env.SHODHSETU_MCP_TOKEN;
    if (!url || !token) return [];
    servers = [{ id: "shodhsetu", url, token }];
  }

  if (servers.length > 8) throw new Error("At most 8 MCP servers may be configured.");
  const seen = new Set<string>();
  for (const server of servers) {
    if (!server || !ID_PATTERN.test(server.id) || seen.has(server.id)) {
      throw new Error("Each MCP server needs a unique lowercase id.");
    }
    seen.add(server.id);
    const endpoint = new URL(server.url);
    if (endpoint.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && endpoint.hostname === "localhost")) {
      throw new Error("MCP server URLs must use HTTPS in production.");
    }
    if (!server.token || server.token.length < 32) throw new Error(`MCP server "${server.id}" needs a token of at least 32 characters.`);
  }
  return servers;
}

export async function connectConfiguredMcpServers() {
  const configs = parseServers();
  const connected: ConnectedServer[] = [];
  try {
    for (const config of configs) {
      const client = new Client({ name: "shodhsetu-ai-client", version: "0.3.0" });
      const transport = new StreamableHTTPClientTransport(new URL(config.url), {
        requestInit: { headers: { Authorization: `Bearer ${config.token}` } }
      });
      await client.connect(transport);
      connected.push({ config, client });
    }

    const tools: ExposedMcpTool[] = [];
    for (const server of connected) {
      const listed = await server.client.listTools();
      for (const tool of listed.tools) {
        tools.push({
          name: `${server.config.id}__${tool.name}`,
          description: (tool.description || tool.title || tool.name).slice(0, 1200),
          inputSchema: (tool.inputSchema || { type: "object", properties: {} }) as Record<string, unknown>,
          serverId: server.config.id,
          originalName: tool.name
        });
      }
    }

    return {
      tools,
      async callTool(exposedName: string, args: Record<string, unknown>) {
        const tool = tools.find((item) => item.name === exposedName);
        if (!tool) throw new Error("The requested MCP tool is not available.");
        const server = connected.find((item) => item.config.id === tool.serverId);
        if (!server) throw new Error("MCP server connection is unavailable.");
        return server.client.callTool({ name: tool.originalName, arguments: args });
      },
      async close() {
        await Promise.allSettled(connected.map(({ client }) => client.close()));
      }
    };
  } catch (error) {
    await Promise.allSettled(connected.map(({ client }) => client.close()));
    throw error;
  }
}

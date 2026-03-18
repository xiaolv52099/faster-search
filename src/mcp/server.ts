import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { SearchService } from '@main/search-service';
import { TOOLS } from './tools';
import { handleToolCall } from './handlers';
import { isPortAvailable, findAvailablePort } from '@shared/port-utils';

export class MCPServer {
  private server: Server;
  private searchService: SearchService;
  private allowedWorkspaces: string[];
  private isRunning: boolean = false;
  private configuredPort: number;
  private actualPort: number;

  constructor(searchService: SearchService, allowedWorkspaces: string[], port: number = 3000) {
    this.searchService = searchService;
    this.allowedWorkspaces = allowedWorkspaces;
    this.configuredPort = port;
    this.actualPort = port;
    this.server = new Server(
      {
        name: 'faster-search',
        version: '0.1.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: TOOLS,
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      return handleToolCall(request, this.searchService, this.allowedWorkspaces);
    });
  }

  updateAllowedWorkspaces(workspaces: string[]): void {
    this.allowedWorkspaces = workspaces;
  }

  updatePort(port: number): void {
    this.configuredPort = port;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      throw new Error('MCP server is already running');
    }

    // 检查配置的端口是否可用
    const portAvailable = await isPortAvailable(this.configuredPort);
    if (!portAvailable) {
      // 端口被占用，自动查找可用端口
      console.error(`Port ${this.configuredPort} is in use, finding available port...`);
      this.actualPort = await findAvailablePort(this.configuredPort + 1);
      console.error(`Using port ${this.actualPort} instead`);
    } else {
      this.actualPort = this.configuredPort;
    }

    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    this.isRunning = true;

    console.error(`MCP server started on port ${this.actualPort}`);
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    await this.server.close();
    this.isRunning = false;

    console.error('MCP server stopped');
  }

  getStatus(): { running: boolean; configuredPort: number; actualPort: number; portInUse: boolean } {
    return {
      running: this.isRunning,
      configuredPort: this.configuredPort,
      actualPort: this.actualPort,
      portInUse: this.configuredPort !== this.actualPort
    };
  }
}

import { MCPServer } from './server';
import { SearchService } from '@main/search-service';
import { NodeConfigManager } from './node-config-manager';

async function main() {
  const configManager = new NodeConfigManager();
  const searchService = new SearchService(configManager);
  const mcpConfig = configManager.getMCPConfig();

  const server = new MCPServer(
    searchService,
    mcpConfig.allowedWorkspaces,
    mcpConfig.port
  );

  await server.start();

  const shutdown = async () => {
    await server.stop();
    process.exit(0);
  };

  process.on('SIGINT', () => {
    shutdown().catch((error) => {
      console.error(error);
      process.exit(1);
    });
  });

  process.on('SIGTERM', () => {
    shutdown().catch((error) => {
      console.error(error);
      process.exit(1);
    });
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

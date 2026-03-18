# FasterSearch - Quick Start Guide

## Installation

### Step 1: Install Dependencies

```bash
npm install
```

This will install all required dependencies including:
- Electron
- React and Ant Design
- ripgrep (@vscode/ripgrep)
- MCP SDK
- And other utilities

### Step 2: Development

Run the application in development mode:

```bash
npm run dev
```

This will:
- Start the Vite dev server for the renderer process
- Launch Electron with hot reload enabled
- Open DevTools automatically

### Step 3: Build

Build the application for production:

```bash
npm run build
```

This compiles both the main and renderer processes.

### Step 4: Package

Create distributable packages:

```bash
# For current platform
npm run dist

# For Windows specifically
npm run dist:win

# For macOS specifically
npm run dist:mac
```

The packaged application will be in the `release` directory.

## Project Structure

```
FasterSearch/
├── src/
│   ├── main/                    # Electron main process
│   │   ├── index.ts            # Application entry point
│   │   ├── config-manager.ts   # Configuration management
│   │   ├── search-service.ts   # Search service wrapper
│   │   ├── auto-launch.ts      # Auto-launch functionality
│   │   └── tray.ts             # System tray management
│   │
│   ├── renderer/                # React UI (renderer process)
│   │   ├── App.tsx             # Main application component
│   │   ├── components/         # UI components
│   │   │   ├── SearchSettings.tsx
│   │   │   ├── SystemSettings.tsx
│   │   │   └── MCPSettings.tsx
│   │   └── index.tsx           # Renderer entry point
│   │
│   ├── core/                    # Core search logic
│   │   ├── ripgrep-wrapper.ts  # ripgrep integration
│   │   ├── concurrent-search.ts # Concurrent search manager
│   │   └── file-search.ts      # File search engine
│   │
│   ├── mcp/                     # MCP server implementation
│   │   ├── server.ts           # MCP server
│   │   ├── tools.ts            # Tool definitions
│   │   └── handlers.ts         # Request handlers
│   │
│   └── shared/                  # Shared code
│       ├── types.ts            # TypeScript types
│       ├── config.ts           # Configuration types
│       └── constants.ts        # Constants
│
├── build/                       # Build assets (icons, etc.)
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Configuration

The application stores its configuration in:
- **Windows**: `%APPDATA%\faster-search\config.json`
- **macOS**: `~/Library/Application Support/faster-search/config.json`

## MCP Integration

### Claude Desktop Setup

1. Build and install FasterSearch
2. Find the installation path:
   - Windows: `C:\Program Files\FasterSearch\FasterSearch.exe`
   - macOS: `/Applications/FasterSearch.app/Contents/MacOS/FasterSearch`

3. Edit Claude Desktop config:
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`

4. Add FasterSearch:

```json
{
  "mcpServers": {
    "faster-search": {
      "command": "C:\\Program Files\\FasterSearch\\FasterSearch.exe",
      "args": ["--mcp-server"]
    }
  }
}
```

5. Restart Claude Desktop

### Testing MCP Integration

In Claude Desktop, you can now use:

```
Search for "TODO" in my project at /path/to/project
```

Claude will use FasterSearch's `search_content` tool to perform the search.

## Development Tips

### Hot Reload

The development server supports hot reload for the renderer process. Changes to React components will update immediately.

For main process changes, the Electron window will restart automatically.

### Debugging

- **Renderer Process**: Use Chrome DevTools (opens automatically in dev mode)
- **Main Process**: Use VS Code debugger or add `console.log` statements

### Adding New Features

1. **New Search Feature**: Add to `src/core/`
2. **New MCP Tool**: Add to `src/mcp/tools.ts` and implement handler in `src/mcp/handlers.ts`
3. **New UI Component**: Add to `src/renderer/components/`
4. **New Configuration**: Update `src/shared/config.ts`

## Troubleshooting

### ripgrep Not Found

If you get an error about ripgrep not being found:

```bash
npm install @vscode/ripgrep --force
```

### Build Errors

Clear the build cache:

```bash
rm -rf dist node_modules
npm install
npm run build
```

### MCP Server Not Starting

Check the logs in:
- Windows: `%APPDATA%\faster-search\logs\`
- macOS: `~/Library/Logs/faster-search/`

## Next Steps

1. **Add Icons**: Place icon files in the `build/` directory
2. **Customize Settings**: Modify default configuration in `src/shared/config.ts`
3. **Add Tests**: Create test files alongside source files
4. **Documentation**: Update README.md with your changes

## Resources

- [Electron Documentation](https://www.electronjs.org/docs)
- [React Documentation](https://react.dev/)
- [Ant Design Components](https://ant.design/components/overview/)
- [MCP Specification](https://modelcontextprotocol.io/)
- [ripgrep User Guide](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md)

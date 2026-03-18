# FasterSearch

A high-performance cross-platform file search tool with MCP (Model Context Protocol) integration for AI tools.

## Features

- **Fast Content Search**: Powered by ripgrep for lightning-fast text search
- **File Name Search**: Quickly find files by name pattern
- **Concurrent Search**: Execute multiple searches simultaneously
- **MCP Integration**: Seamlessly integrate with Claude Desktop and other AI tools
- **GUI Configuration**: Easy-to-use settings interface
- **System Tray**: Run in the background with system tray support
- **Auto-launch**: Optional startup with your system

## Installation

### Windows
1. Download `FasterSearch-Setup.exe` from the releases page
2. Run the installer
3. Launch FasterSearch from the Start Menu

### macOS
1. Download `FasterSearch.dmg` from the releases page
2. Open the DMG and drag FasterSearch to Applications
3. Launch FasterSearch from Applications

## Usage

### Standalone Application

Launch FasterSearch and configure your search preferences in the Settings tab:

- **Search Settings**: Configure concurrency, file types, and ignore patterns
- **System Settings**: Set up auto-launch and tray behavior
- **MCP Settings**: Enable MCP server for AI tool integration

### MCP Integration with Claude Desktop

1. Enable the MCP server in FasterSearch settings
2. Add the following to your `claude_desktop_config.json`:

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

3. Restart Claude Desktop
4. FasterSearch tools will be available in Claude

### Available MCP Tools

- **search_content**: Search for content within files
  - Supports regex patterns
  - File type filtering
  - Configurable result limits

- **search_files**: Search for files by name pattern
  - Fast file name matching
  - Respects ignore patterns

- **concurrent_search**: Execute multiple searches in parallel
  - Improved performance for multiple queries
  - Automatic result deduplication

## Configuration

### Search Settings

- **Max Concurrency**: Number of simultaneous searches (1-16)
- **File Types to Include**: Patterns for files to search (e.g., `*.ts`, `*.py`)
- **File Types to Exclude**: Patterns for files to ignore (e.g., `*.log`, `*.bin`)
- **Directories to Ignore**: Directories to skip (e.g., `node_modules`, `.git`)

### Default File Types

Includes common programming languages:
- JavaScript/TypeScript (`.js`, `.ts`, `.jsx`, `.tsx`)
- Python (`.py`)
- Java (`.java`)
- Go (`.go`)
- Rust (`.rs`)
- C/C++ (`.c`, `.cpp`, `.h`, `.hpp`)
- And many more...

## Development

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Package for distribution
npm run dist
```

### Project Structure

```
FasterSearch/
├── src/
│   ├── main/           # Electron main process
│   ├── renderer/       # React UI
│   ├── core/           # Search engine logic
│   ├── mcp/            # MCP server implementation
│   └── shared/         # Shared types and constants
├── package.json
└── vite.config.ts
```

## Technology Stack

- **Electron**: Cross-platform desktop framework
- **React**: UI framework
- **TypeScript**: Type-safe development
- **Ant Design**: UI component library
- **ripgrep**: High-performance search engine
- **MCP SDK**: Model Context Protocol integration

## Performance

- Small projects (< 1000 files): < 100ms
- Medium projects (1000-10000 files): < 500ms
- Large projects (> 10000 files): < 2s

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues and feature requests, please visit the [GitHub Issues](https://github.com/yourusername/faster-search/issues) page.

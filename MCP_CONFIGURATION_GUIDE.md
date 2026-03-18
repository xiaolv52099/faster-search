# FasterSearch MCP 配置指南

## Claude Desktop 配置

### 1. 找到配置文件

**Windows**:
```
%APPDATA%\Claude\claude_desktop_config.json
```
完整路径通常是：
```
C:\Users\你的用户名\AppData\Roaming\Claude\claude_desktop_config.json
```

**macOS**:
```
~/Library/Application Support/Claude/claude_desktop_config.json
```

### 2. 配置方式

#### 方式 A：使用开发模式（当前推荐）

如果你还在开发阶段，使用以下配置：

```json
{
  "mcpServers": {
    "faster-search": {
      "command": "D:\\codehub\\FasterSearch\\node_modules\\.bin\\electron.cmd",
      "args": [
        "D:\\codehub\\FasterSearch\\dist\\main\\index.js",
        "--mcp-server"
      ],
      "env": {
        "NODE_ENV": "production"
      }
    }
  }
}
```

**注意**：
- 将 `D:\\codehub\\FasterSearch` 替换为你的实际项目路径
- Windows 路径使用双反斜杠 `\\`
- 确保已经运行过 `npm run build`

#### 方式 B：使用打包后的应用（生产环境）

打包应用后使用：

**Windows**:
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

**macOS**:
```json
{
  "mcpServers": {
    "faster-search": {
      "command": "/Applications/FasterSearch.app/Contents/MacOS/FasterSearch",
      "args": ["--mcp-server"]
    }
  }
}
```

### 3. 配置多个 MCP 服务器

如果你有多个 MCP 服务器，配置如下：

```json
{
  "mcpServers": {
    "faster-search": {
      "command": "D:\\codehub\\FasterSearch\\node_modules\\.bin\\electron.cmd",
      "args": [
        "D:\\codehub\\FasterSearch\\dist\\main\\index.js",
        "--mcp-server"
      ]
    },
    "other-mcp-server": {
      "command": "path/to/other/server",
      "args": ["--mcp"]
    }
  }
}
```

### 4. 验证配置

1. **保存配置文件**
2. **完全退出 Claude Desktop**（不是最小化，是完全退出）
3. **重新启动 Claude Desktop**
4. **检查连接状态**：
   - 在 Claude Desktop 中查看设置或状态栏
   - 应该能看到 "faster-search" 服务器
   - 状态应该显示为已连接

### 5. 测试搜索功能

在 Claude Desktop 对话中输入：

```
请在 D:\codehub\FasterSearch\src 目录中搜索包含 "MCPServer" 的文件
```

如果配置成功，Claude 会使用 FasterSearch 进行搜索并返回结果。

## 其他 MCP 客户端配置

### Cline (VS Code 扩展)

在 VS Code 设置中添加：

```json
{
  "cline.mcpServers": {
    "faster-search": {
      "command": "D:\\codehub\\FasterSearch\\node_modules\\.bin\\electron.cmd",
      "args": [
        "D:\\codehub\\FasterSearch\\dist\\main\\index.js",
        "--mcp-server"
      ]
    }
  }
}
```

### Continue (VS Code 扩展)

在 `~/.continue/config.json` 中添加：

```json
{
  "mcpServers": [
    {
      "name": "faster-search",
      "command": "D:\\codehub\\FasterSearch\\node_modules\\.bin\\electron.cmd",
      "args": [
        "D:\\codehub\\FasterSearch\\dist\\main\\index.js",
        "--mcp-server"
      ]
    }
  ]
}
```

### Zed Editor

在 Zed 设置中添加：

```json
{
  "context_servers": {
    "faster-search": {
      "command": "D:\\codehub\\FasterSearch\\node_modules\\.bin\\electron.cmd",
      "args": [
        "D:\\codehub\\FasterSearch\\dist\\main\\index.js",
        "--mcp-server"
      ]
    }
  }
}
```

## 打包应用

如果你想打包 FasterSearch 为独立应用：

### 1. 安装打包依赖

```bash
npm install -D electron-builder
```

### 2. 配置 package.json

添加打包脚本：

```json
{
  "scripts": {
    "build": "tsc && vite build",
    "dist": "npm run build && electron-builder",
    "dist:win": "npm run build && electron-builder --win",
    "dist:mac": "npm run build && electron-builder --mac"
  }
}
```

### 3. 创建 electron-builder 配置

创建 `electron-builder.yml`:

```yaml
appId: com.fastersearch.app
productName: FasterSearch
directories:
  output: release
  buildResources: build
files:
  - dist/**/*
  - node_modules/**/*
  - package.json
win:
  target:
    - nsis
  icon: build/icon.ico
mac:
  target:
    - dmg
  icon: build/icon.icns
  category: public.app-category.developer-tools
linux:
  target:
    - AppImage
  icon: build/icon.png
  category: Development
```

### 4. 打包

```bash
# Windows
npm run dist:win

# macOS
npm run dist:mac

# 所有平台
npm run dist
```

### 5. 使用打包后的应用

打包完成后，在 Claude Desktop 配置中使用：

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

## 配置说明

### 必需参数

- **command**: 可执行文件路径
  - 开发模式：`electron.cmd` 或 `electron`
  - 生产模式：应用的 `.exe` 或 `.app` 路径

- **args**: 命令行参数
  - 必须包含 `--mcp-server` 标志
  - 开发模式需要指定 `index.js` 路径

### 可选参数

- **env**: 环境变量
  ```json
  "env": {
    "NODE_ENV": "production",
    "DEBUG": "mcp:*"
  }
  ```

- **cwd**: 工作目录
  ```json
  "cwd": "D:\\codehub\\FasterSearch"
  ```

## 常见问题

### 问题 1：找不到 electron.cmd

**解决方案**：
```bash
# 确保已安装依赖
npm install

# 检查 electron 是否存在
dir node_modules\.bin\electron.cmd
```

### 问题 2：路径包含空格

**解决方案**：
使用双反斜杠和引号：
```json
"command": "C:\\Program Files\\FasterSearch\\FasterSearch.exe"
```

### 问题 3：权限问题

**解决方案**：
- Windows: 以管理员身份运行 Claude Desktop
- macOS: 在系统偏好设置中授予权限

### 问题 4：配置不生效

**解决方案**：
1. 检查 JSON 格式是否正确（使用 JSON 验证器）
2. 完全退出并重启 Claude Desktop
3. 查看 Claude Desktop 日志文件

## 调试

### 查看日志

**Claude Desktop 日志位置**：

Windows:
```
%APPDATA%\Claude\logs\
```

macOS:
```
~/Library/Logs/Claude/
```

### 测试 MCP 服务器

直接运行测试：

```bash
# 开发模式
cd D:\codehub\FasterSearch
npm run build
node dist/main/index.js --mcp-server

# 应该看到 "MCP server started" 消息
```

### 使用 MCP Inspector

```bash
npx @modelcontextprotocol/inspector
```

配置连接：
- 类型：stdio
- 命令：`node`
- 参数：`["D:\\codehub\\FasterSearch\\dist\\main\\index.js", "--mcp-server"]`

## 下一步

配置成功后：
1. 在 FasterSearch 设置中添加工作目录
2. 在 Claude Desktop 中测试搜索功能
3. 根据需要调整文件类型过滤和忽略规则
4. 享受快速的代码搜索体验！

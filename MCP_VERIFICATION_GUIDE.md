# MCP 功能验证指南

## 前置准备

### 1. 配置工作目录白名单

在 FasterSearch 设置中：
1. 打开"MCP 设置"标签页
2. 在"允许的工作目录"部分添加测试目录
   - 例如：`D:\codehub\FasterSearch`（当前项目目录）
   - 或者你的其他项目目录
3. 确保目录显示为"目录有效"（绿色勾）

### 2. 启动 MCP 服务器

在"MCP 设置"中：
1. 确保"启用 MCP 服务器"开关已打开
2. 查看状态显示为"运行中"（绿色）
3. 记录当前使用的端口号

## 方法一：通过 Claude Desktop 验证（推荐）

### 1. 配置 Claude Desktop

找到 Claude Desktop 配置文件：
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`

添加以下配置：

```json
{
  "mcpServers": {
    "faster-search": {
      "command": "D:\codehub\FasterSearch\node_modules\.bin\electron.cmd",
      "args": [
        "D:\codehub\FasterSearch\dist\main\index.js",
        "--mcp-server"
      ]
    }
  }
}
```

**注意**：将路径替换为你的实际路径

### 2. 测试搜索功能

在 Claude Desktop 对话中测试：

#### 测试 1：搜索文件内容
```
请在 D:\codehub\FasterSearch 目录中搜索包含 "MCPServer" 的文件
```

#### 测试 2：搜索文件名
```
请在 D:\codehub\FasterSearch 目录中查找所有 .tsx 文件
```

#### 测试 3：工作目录白名单验证
```
请在 C:\Windows 目录中搜索文件
```
应该被拒绝，返回错误信息。

## 验证检查清单

### ✅ 基本功能
- [ ] MCP 服务器成功启动
- [ ] Claude Desktop 能识别 faster-search 服务器
- [ ] 能列出所有可用工具（3个）

### ✅ 搜索功能
- [ ] search_content 能搜索文件内容
- [ ] search_files 能搜索文件名
- [ ] concurrent_search 能并发执行多个搜索

### ✅ 安全功能
- [ ] 工作目录白名单生效
- [ ] 尝试访问未授权目录被拒绝

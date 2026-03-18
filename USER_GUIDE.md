# 🚀 FasterSearch 使用指南

## 快速开始

### 1. 启动应用

```bash
# 开发模式（推荐用于测试）
npm run dev

# 生产模式
npm run build
npm start
```

应用启动后，你会看到：
- ✅ Vite 开发服务器启动
- ✅ Electron 窗口打开
- ✅ MCP 服务器启动（如果已启用）

### 2. 使用界面

应用包含三个主要设置页面：

#### 搜索设置
- **并发数量**: 调整并发搜索数量（1-16）
- **包含文件类型**: 添加要搜索的文件类型（如 `*.js`, `*.py`）
- **排除文件类型**: 添加要忽略的文件类型（如 `*.log`, `*.bin`）
- **忽略目录**: 添加要忽略的目录（如 `node_modules`, `.git`）

#### 系统设置
- **开机自启动**: 启用/禁用开机自动启动
- **最小化到托盘**: 最小化时隐藏到系统托盘
- **关闭到托盘**: 关闭窗口时隐藏到托盘而不是退出

#### MCP 设置
- **启用 MCP 服务器**: 开启/关闭 MCP 服务器
- **服务器端口**: 配置 MCP 服务器端口（默认 3000）
- **集成指南**: 查看如何与 Claude Desktop 集成

### 3. 配置 Claude Desktop

1. 找到 Claude Desktop 配置文件：
   - **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
   - **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`

2. 添加 FasterSearch 配置：

```json
{
  "mcpServers": {
    "faster-search": {
      "command": "D:\\codehub\\FasterSearch\\node_modules\\.bin\\electron.cmd",
      "args": [".", "--mcp-server"],
      "cwd": "D:\\codehub\\FasterSearch"
    }
  }
}
```

**注意**:
- 将路径替换为你的实际项目路径
- Windows 路径使用双反斜杠 `\\`
- 开发模式下使用上述配置
- 打包后使用可执行文件路径

3. 重启 Claude Desktop

4. 在 Claude 中测试：
```
请在 D:\codehub\FasterSearch 目录中搜索 "FasterSearch"
```

Claude 会使用 FasterSearch 的 `search_content` 工具进行搜索。

---

## 功能详解

### 1. 文件内容搜索

**功能**: 在文件中搜索文本内容

**MCP 工具**: `search_content`

**参数**:
- `pattern`: 搜索模式（文本或正则表达式）
- `path`: 搜索路径
- `regex`: 是否使用正则表达式（默认 false）
- `case_sensitive`: 是否大小写敏感（默认 false）
- `file_types`: 文件类型过滤（可选）
- `max_results`: 最大结果数（默认 1000）

**示例**:
```json
{
  "pattern": "function main",
  "path": "./src",
  "regex": false,
  "case_sensitive": false,
  "max_results": 100
}
```

### 2. 文件名搜索

**功能**: 搜索文件名

**MCP 工具**: `search_files`

**参数**:
- `pattern`: 文件名模式
- `path`: 搜索路径
- `regex`: 是否使用正则表达式（默认 false）

**示例**:
```json
{
  "pattern": "config",
  "path": "./",
  "regex": false
}
```

### 3. 并发搜索

**功能**: 同时执行多个搜索查询

**MCP 工具**: `concurrent_search`

**参数**:
- `queries`: 搜索查询数组

**示例**:
```json
{
  "queries": [
    {
      "pattern": "TODO",
      "path": "./src"
    },
    {
      "pattern": "FIXME",
      "path": "./src"
    },
    {
      "pattern": "HACK",
      "path": "./src"
    }
  ]
}
```

---

## 配置说明

### 默认配置

```typescript
{
  search: {
    maxConcurrency: 4,
    fileTypes: {
      include: [
        // 编程语言
        '*.js', '*.ts', '*.jsx', '*.tsx',
        '*.py', '*.java', '*.go', '*.rs',
        '*.cpp', '*.c', '*.h', '*.hpp',
        // 配置文件
        '*.json', '*.yaml', '*.yml',
        // 文档
        '*.md', '*.txt',
        // Web
        '*.html', '*.css', '*.scss'
      ],
      exclude: [
        '*.log', '*.bin', '*.exe',
        '*.jpg', '*.png', '*.gif',
        '*.pdf', '*.zip'
      ]
    },
    ignoreDirs: [
      'node_modules', '.git', '.svn',
      'dist', 'build', 'target'
    ]
  },
  system: {
    autoLaunch: false,
    minimizeToTray: true,
    closeToTray: true
  },
  mcp: {
    enabled: true,
    port: 3000
  }
}
```

### 配置文件位置

- **Windows**: `%APPDATA%\faster-search\config.json`
- **macOS**: `~/Library/Application Support/faster-search/config.json`

### 修改配置

1. **通过 UI**: 在应用的设置页面修改
2. **手动编辑**: 直接编辑配置文件（需要重启应用）

---

## 系统托盘

### 托盘菜单

右键点击托盘图标显示菜单：
- **Show FasterSearch**: 显示主窗口
- **Settings**: 打开设置页面
- **Quit**: 退出应用

### 托盘行为

- **最小化到托盘**: 最小化时窗口隐藏到托盘
- **关闭到托盘**: 点击关闭按钮时隐藏到托盘
- **完全退出**: 从托盘菜单选择 "Quit"

---

## 性能优化建议

### 1. 调整并发数

- **小型项目** (<1000 文件): 2-4 并发
- **中型项目** (1000-10000 文件): 4-8 并发
- **大型项目** (>10000 文件): 8-16 并发

### 2. 文件类型过滤

只包含需要搜索的文件类型，排除不需要的：
- 排除二进制文件（.exe, .dll, .so）
- 排除图片文件（.jpg, .png, .gif）
- 排除压缩文件（.zip, .tar, .gz）

### 3. 目录忽略

忽略不需要搜索的目录：
- `node_modules` - npm 依赖
- `.git` - Git 仓库
- `dist`, `build` - 构建输出
- `__pycache__` - Python 缓存

### 4. 限制搜索结果

设置合理的 `max_results` 值：
- 快速查看: 10-50
- 一般搜索: 100-500
- 详细搜索: 1000+

---

## 故障排除

### 应用无法启动

```bash
# 清理并重新构建
rm -rf dist node_modules
npm install
npm run build
npm run dev
```

### ripgrep 找不到

```bash
# 重新安装 ripgrep
npm install @vscode/ripgrep --force
```

### MCP 服务器无法连接

1. 检查端口是否被占用：
```bash
netstat -ano | findstr :3000
```

2. 更改 MCP 端口（在设置中）

3. 检查防火墙设置

### 搜索速度慢

1. 减少搜索范围（指定具体目录）
2. 增加文件类型过滤
3. 减少并发数（避免资源竞争）
4. 检查是否搜索了大型二进制文件

### 配置不保存

1. 检查配置文件权限
2. 手动创建配置目录：
```bash
# Windows
mkdir %APPDATA%\faster-search

# macOS
mkdir -p ~/Library/Application\ Support/faster-search
```

---

## 高级用法

### 正则表达式搜索

```json
{
  "pattern": "function\\s+\\w+\\(",
  "path": "./src",
  "regex": true
}
```

### 大小写敏感搜索

```json
{
  "pattern": "TODO",
  "path": "./src",
  "case_sensitive": true
}
```

### 特定文件类型搜索

```json
{
  "pattern": "import",
  "path": "./src",
  "file_types": ["*.ts", "*.tsx"]
}
```

### 批量搜索

```json
{
  "queries": [
    { "pattern": "TODO", "path": "./src" },
    { "pattern": "FIXME", "path": "./src" },
    { "pattern": "HACK", "path": "./src" },
    { "pattern": "XXX", "path": "./src" }
  ]
}
```

---

## 快捷键（计划中）

目前应用不支持快捷键，但计划添加：
- `Ctrl/Cmd + ,` - 打开设置
- `Ctrl/Cmd + Q` - 退出应用
- `Ctrl/Cmd + H` - 隐藏到托盘

---

## 更新日志

### v0.1.0 (2026-03-17)
- ✅ 初始版本发布
- ✅ 基本搜索功能
- ✅ MCP 服务器集成
- ✅ 桌面应用 GUI
- ✅ 配置管理
- ✅ 系统托盘
- ✅ 自动启动

---

## 反馈与支持

### 报告问题
1. 查看 `TEST_REPORT.md` 了解已知问题
2. 查看 `TODO.md` 了解计划功能
3. 在项目仓库提交 Issue

### 功能请求
欢迎提出新功能建议！

### 贡献代码
欢迎提交 Pull Request！

---

**祝使用愉快！** 🎉

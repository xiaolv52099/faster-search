# FasterSearch 使用指南

## 当前状态

由于打包过程中遇到代码签名工具的权限问题，我们提供以下几种使用方式：

## 方式 1：直接运行（推荐用于开发和测试）

### 启动应用

```bash
cd D:\codehub\FasterSearch
npm start
```

或者双击 `start.bat` 文件

### 特性

- ✅ 启动后自动进入后台运行
- ✅ 不会自动打开主窗口
- ✅ 通过系统托盘图标访问设置
- ✅ 单实例运行（防止重复启动）
- ✅ 支持多语言（中文/英文）
- ✅ 端口自动检测和分配

### 系统托盘操作

启动后，在系统托盘（任务栏右下角）找到 FasterSearch 图标：
- **单击图标**：打开设置界面
- **右键菜单**：
  - 打开设置
  - 退出

## 方式 2：配置 Claude Desktop（MCP 集成）

### 配置文件位置

Windows: `%APPDATA%\Claude\claude_desktop_config.json`

### 配置内容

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

### 使用步骤

1. **配置工作目录白名单**
   - 启动 FasterSearch
   - 点击系统托盘图标打开设置
   - 进入"MCP 设置"标签页
   - 添加允许搜索的工作目录（如：`D:\codehub\FasterSearch`）

2. **启用 MCP 服务器**
   - 在 MCP 设置中打开"启用 MCP 服务器"开关
   - 查看状态显示为"运行中"

3. **配置 Claude Desktop**
   - 创建或编辑上述配置文件
   - 完全退出并重启 Claude Desktop

4. **测试搜索功能**
   在 Claude Desktop 中输入：
   ```
   请在 D:\codehub\FasterSearch\src 目录中搜索包含 "MCPServer" 的文件
   ```

## 功能说明

### 1. 单实例运行

- 应用启动时会检查是否已有实例在运行
- 如果已有实例，新启动会被阻止，并显示已有窗口
- 避免了重复启动和资源浪费

### 2. 后台运行

- 启动后不会自动显示主窗口
- 应用在后台运行，通过系统托盘访问
- 关闭窗口时默认最小化到托盘（可在设置中修改）

### 3. 多语言支持

- 默认语言：中文
- 支持语言：中文、英文
- 在"系统设置"中切换语言

### 4. 端口管理

- 默认端口：3000
- 如果端口被占用，自动分配下一个可用端口
- 在 MCP 设置中查看实际使用的端口
- 可以手动修改端口（修改后自动重启服务器）

### 5. 工作目录白名单

- 只有在白名单中的目录才允许被搜索
- 防止 AI 访问敏感目录
- 支持添加多个工作目录
- 实时验证目录有效性

## 常见问题

### Q1: 如何打开设置界面？

A: 点击系统托盘（任务栏右下角）的 FasterSearch 图标

### Q2: 如何完全退出应用？

A: 右键点击系统托盘图标，选择"退出"

### Q3: 端口被占用怎么办？

A: 应用会自动检测并分配可用端口，在 MCP 设置中可以看到实际使用的端口号

### Q4: Claude Desktop 找不到 MCP 服务器？

A:
1. 检查配置文件路径是否正确
2. 确保路径使用双反斜杠 `\\`
3. 完全退出并重启 Claude Desktop
4. 确保 FasterSearch 的 MCP 服务器已启动

### Q5: 搜索被拒绝？

A: 检查搜索路径是否在工作目录白名单中

### Q6: 如何设置开机自启动？

A: 在"系统设置"中打开"开机自启动"开关

## 开发模式

如果需要调试：

```bash
# 启动开发服务器
npm run dev

# 构建
npm run build

# 启动应用
npm start
```

## 技术架构

- **前端**: React + TypeScript + Ant Design
- **后端**: Electron + Node.js
- **搜索引擎**: ripgrep
- **MCP 协议**: @modelcontextprotocol/sdk
- **国际化**: react-i18next

## 下一步计划

1. 解决打包权限问题（需要管理员权限或代码签名证书）
2. 添加更多语言支持
3. 优化搜索性能
4. 添加搜索历史记录
5. 支持自定义搜索模板

## 反馈和支持

如果遇到问题，请检查：
1. 应用日志
2. 系统托盘图标状态
3. MCP 服务器状态
4. Claude Desktop 日志

## 文件说明

- `start.bat` - Windows 启动脚本
- `dist/` - 构建输出目录
- `src/` - 源代码
- `MCP_CONFIGURATION_GUIDE.md` - MCP 配置详细指南
- `MULTILANG_AND_PORT.md` - 多语言和端口管理说明
- `PACKAGING_GUIDE.md` - 打包指南

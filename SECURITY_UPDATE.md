# FasterSearch 安全性改进 - 工作目录白名单

## 🔒 新增功能：路径安全验证

为了提高安全性，FasterSearch 现在要求配置**允许的工作目录白名单**。只有在白名单中的目录及其子目录才允许被搜索。

## 主要改进

### 1. 工作目录白名单配置

- **位置**: MCP 设置页面 → 允许的工作目录
- **功能**: 添加/删除允许搜索的目录
- **验证**: 自动检查目录是否存在和有效
- **安全**: 防止 AI 访问敏感目录

### 2. 路径参数化

- **之前**: 搜索路径写死在配置文件中
- **现在**: 搜索路径通过参数传递
- **优势**: AI 可以根据上下文自动选择搜索路径

### 3. 自动路径验证

每次搜索请求都会验证：
- ✅ 搜索路径是否在允许的工作目录内
- ✅ 路径是否存在且可访问
- ❌ 拒绝访问未授权的目录

## 使用方法

### 步骤 1: 配置工作目录

1. 打开 FasterSearch 应用
2. 进入 "MCP 设置" 标签页
3. 在 "允许的工作目录" 卡片中：
   - 点击 "浏览" 选择目录
   - 或直接输入路径
   - 点击 "添加" 按钮

**示例**:
```
D:\projects
D:\work\myapp
C:\Users\YourName\Documents\code
```

### 步骤 2: 保存配置

配置会自动保存到：
- Windows: `%APPDATA%\faster-search\config.json`
- macOS: `~/Library/Application Support/faster-search/config.json`

### 步骤 3: 重启 MCP 服务器

如果 MCP 服务器正在运行，需要重启才能应用新配置：
1. 在 MCP 设置中关闭服务器
2. 重新启动服务器

或者重启 Claude Desktop。

### 步骤 4: 在 Claude 中使用

现在可以在 Claude 中指定搜索路径：

```
请在 D:\projects\myapp 目录中搜索 "TODO"
```

Claude 会自动使用 FasterSearch 的 `search_content` 工具，并传递路径参数。

## 安全机制

### 路径验证规则

1. **白名单检查**: 搜索路径必须在配置的工作目录内
2. **路径规范化**: 自动处理相对路径和符号链接
3. **子目录允许**: 工作目录的所有子目录都允许访问

### 错误提示

如果尝试搜索未授权的目录，会收到错误：

```
路径 "C:\Windows\System32" 不在允许的工作目录内。
允许的工作目录：
  - D:\projects
  - D:\work\myapp
```

## 配置示例

### 最小配置（单个项目）

```json
{
  "mcp": {
    "enabled": true,
    "port": 3000,
    "allowedWorkspaces": [
      "D:\\projects\\myapp"
    ]
  }
}
```

### 推荐配置（多个项目）

```json
{
  "mcp": {
    "enabled": true,
    "port": 3000,
    "allowedWorkspaces": [
      "D:\\projects",
      "D:\\work",
      "C:\\Users\\YourName\\Documents\\code"
    ]
  }
}
```

### 开发环境配置

```json
{
  "mcp": {
    "enabled": true,
    "port": 3000,
    "allowedWorkspaces": [
      "D:\\dev\\frontend",
      "D:\\dev\\backend",
      "D:\\dev\\mobile",
      "D:\\dev\\scripts"
    ]
  }
}
```

## 最佳实践

### ✅ 推荐做法

1. **只添加项目目录**
   ```
   D:\projects\myapp
   D:\work\client-project
   ```

2. **使用父目录**（如果有多个相关项目）
   ```
   D:\projects  （包含所有项目）
   ```

3. **定期审查**
   - 移除不再使用的项目目录
   - 检查目录是否仍然有效

### ❌ 不推荐做法

1. **不要添加系统目录**
   ```
   C:\Windows
   C:\Program Files
   /etc
   /usr
   ```

2. **不要添加整个磁盘**
   ```
   C:\
   D:\
   /
   ```

3. **不要添加敏感目录**
   ```
   C:\Users\YourName\Documents
   ~/.ssh
   ~/.aws
   ```

## 迁移指南

### 从旧版本升级

如果你之前使用的是没有工作目录配置的版本：

1. **首次启动**: 会看到警告提示未配置工作目录
2. **添加目录**: 在 MCP 设置中添加你的项目目录
3. **测试搜索**: 确认搜索功能正常工作

### Claude Desktop 配置无需更改

Claude Desktop 的配置文件不需要修改，仍然使用：

```json
{
  "mcpServers": {
    "faster-search": {
      "command": "path/to/FasterSearch.exe",
      "args": ["--mcp-server"]
    }
  }
}
```

## 故障排查

### 问题 1: 搜索被拒绝

**症状**: Claude 提示 "路径不在允许的工作目录内"

**解决**:
1. 检查工作目录配置
2. 确认搜索路径在配置的目录内
3. 重启 MCP 服务器

### 问题 2: 目录显示为无效

**症状**: 工作目录旁边显示红色 X

**解决**:
1. 检查目录是否存在
2. 检查是否有访问权限
3. 使用绝对路径
4. 移除并重新添加

### 问题 3: 配置未生效

**症状**: 修改配置后搜索仍然失败

**解决**:
1. 保存配置
2. 重启 MCP 服务器
3. 或重启 Claude Desktop
4. 或重启 FasterSearch 应用

## API 变更

### MCP 工具参数

所有搜索工具现在都**要求** `path` 参数：

#### search_content
```json
{
  "pattern": "TODO",
  "path": "D:\\projects\\myapp",  // 必需
  "regex": false,
  "case_sensitive": false
}
```

#### search_files
```json
{
  "pattern": "*.ts",
  "path": "D:\\projects\\myapp",  // 必需
  "regex": false
}
```

#### concurrent_search
```json
{
  "queries": [
    {
      "pattern": "TODO",
      "path": "D:\\projects\\myapp"  // 每个查询都必需
    },
    {
      "pattern": "FIXME",
      "path": "D:\\projects\\myapp"
    }
  ]
}
```

## 技术细节

### 路径验证实现

```typescript
// 检查路径是否在允许的工作目录内
PathValidator.isPathAllowed(searchPath, allowedWorkspaces)

// 规范化路径
const normalizedPath = path.resolve(searchPath);

// 检查是否以工作目录开头
normalizedPath.startsWith(normalizedWorkspace)
```

### 配置存储

```typescript
interface MCPConfig {
  enabled: boolean;
  port: number;
  allowedWorkspaces: string[];  // 新增
}
```

## 更新日志

### v0.2.0 (2026-03-17)

**新增**:
- ✅ 工作目录白名单配置
- ✅ 路径安全验证
- ✅ 工作目录管理 UI
- ✅ 路径参数化搜索

**改进**:
- ✅ MCP 工具描述更新
- ✅ 错误提示更友好
- ✅ 配置界面优化

**安全**:
- ✅ 防止未授权目录访问
- ✅ 路径规范化处理
- ✅ 实时路径验证

## 反馈

如有问题或建议，请查看：
- `USER_GUIDE.md` - 用户指南
- `MCP_VERIFICATION_GUIDE.md` - MCP 验证指南
- `TROUBLESHOOTING.md` - 故障排查

---

**重要提示**: 这是一个重要的安全更新，强烈建议所有用户升级并配置工作目录白名单。

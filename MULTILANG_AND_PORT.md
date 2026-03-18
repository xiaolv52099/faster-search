# 多语言和端口管理功能实现

## 新增功能

### 1. 多语言支持

应用现在支持中文和英文两种语言：

- **默认语言**: 中文（zh-CN）
- **可选语言**: 英文（en-US）
- **切换方式**: 在"系统设置"标签页中选择语言

#### 实现细节

- 使用 `react-i18next` 和 `i18next` 实现国际化
- 语言文件位置：
  - `src/renderer/i18n/locales/zh-CN.json` - 中文翻译
  - `src/renderer/i18n/locales/en-US.json` - 英文翻译
- Ant Design 组件也会根据语言自动切换

#### 配置结构

```typescript
interface SystemConfig {
  autoLaunch: boolean;
  minimizeToTray: boolean;
  closeToTray: boolean;
  language: 'zh-CN' | 'en-US'; // 新增
}
```

### 2. 端口管理增强

MCP 服务器端口管理功能得到增强：

#### 功能特性

1. **端口配置**
   - 在 MCP 设置中可以修改端口号
   - 端口范围：1024-65535
   - 修改后自动重启 MCP 服务器

2. **端口冲突检测**
   - 启动时自动检测配置的端口是否可用
   - 如果端口被占用，自动查找下一个可用端口
   - 最多尝试 100 个端口

3. **端口状态显示**
   - 显示配置的端口号
   - 显示实际使用的端口号
   - 如果端口被占用，显示警告提示

#### 实现细节

**配置结构**：
```typescript
interface MCPConfig {
  enabled: boolean;
  port: number;           // 配置的端口号
  actualPort?: number;    // 实际使用的端口号（新增）
  allowedWorkspaces: string[];
}
```

**端口工具**（`src/shared/port-utils.ts`）：
```typescript
// 检查端口是否可用
function isPortAvailable(port: number): Promise<boolean>

// 查找可用端口
function findAvailablePort(startPort: number, maxAttempts?: number): Promise<number>
```

**MCP 服务器状态**：
```typescript
interface MCPStatus {
  running: boolean;
  configuredPort: number;  // 配置的端口
  actualPort: number;      // 实际使用的端口
  portInUse: boolean;      // 端口是否被占用
}
```

## 使用方法

### 切换语言

1. 打开 FasterSearch 设置
2. 进入"系统设置"标签页
3. 在"语言"下拉框中选择：
   - 简体中文
   - English
4. 界面立即切换到选择的语言

### 配置端口

1. 打开 FasterSearch 设置
2. 进入"MCP 设置"标签页
3. 在"服务器端口"输入框中输入端口号（1024-65535）
4. 如果 MCP 服务器正在运行，会自动重启
5. 查看端口状态：
   - **配置端口**: 您设置的端口号
   - **实际端口**: 服务器实际使用的端口号
   - 如果两者不同，说明配置的端口被占用，系统自动分配了新端口

### 端口被占用的处理

如果启动时配置的端口被占用：

1. 系统会自动查找下一个可用端口
2. 在设置界面会显示警告提示
3. 显示实际使用的端口号
4. 建议：
   - 关闭占用端口的程序
   - 或者修改配置使用新的端口号

## 技术实现

### 文件变更

**新增文件**：
- `src/renderer/i18n/index.ts` - i18n 配置
- `src/renderer/i18n/locales/zh-CN.json` - 中文翻译
- `src/renderer/i18n/locales/en-US.json` - 英文翻译
- `src/shared/port-utils.ts` - 端口工具函数

**修改文件**：
- `src/shared/config.ts` - 添加 language 和 actualPort 字段
- `src/mcp/server.ts` - 添加端口检测和自动分配逻辑
- `src/main/index.ts` - 添加端口变更时的重启逻辑
- `src/renderer/App.tsx` - 集成 i18n
- `src/renderer/components/SystemSettings.tsx` - 添加语言选择
- `src/renderer/components/MCPSettings.tsx` - 添加端口状态显示
- `src/renderer/components/WorkspaceManager.tsx` - 国际化文本

### 依赖包

新增依赖：
```json
{
  "dependencies": {
    "react-i18next": "^latest",
    "i18next": "^latest"
  }
}
```

## 测试

### 语言切换测试

1. 启动应用，默认显示中文
2. 切换到英文，所有文本应立即更新
3. 重启应用，语言设置应保持
4. Ant Design 组件（日期选择器、表单等）也应切换语言

### 端口管理测试

1. **正常启动**：
   - 配置端口 3000
   - 启动应用
   - 验证 MCP 服务器在 3000 端口运行

2. **端口被占用**：
   - 先启动一个程序占用 3000 端口
   - 启动 FasterSearch
   - 验证自动分配到 3001 或其他可用端口
   - 验证设置界面显示警告

3. **端口修改**：
   - 在设置中修改端口号
   - 验证 MCP 服务器自动重启
   - 验证新端口生效

4. **端口范围验证**：
   - 尝试输入小于 1024 的端口（应被拒绝）
   - 尝试输入大于 65535 的端口（应被拒绝）

## 注意事项

1. **语言切换**：
   - 语言切换是即时的，无需重启应用
   - 配置会自动保存

2. **端口配置**：
   - 修改端口时，如果 MCP 服务器正在运行，会自动重启
   - 端口号必须在 1024-65535 范围内
   - 如果配置的端口被占用，系统会自动分配可用端口
   - 建议使用 3000-9999 范围内的端口

3. **Claude Desktop 集成**：
   - 如果实际端口与配置端口不同，需要在 Claude Desktop 配置中使用实际端口
   - 建议确保配置的端口可用，避免端口冲突

## 后续优化建议

1. **语言支持**：
   - 添加更多语言（日语、韩语等）
   - 支持自动检测系统语言

2. **端口管理**：
   - 添加端口测试功能
   - 显示端口占用的程序信息
   - 支持自定义端口范围

3. **用户体验**：
   - 添加语言切换动画
   - 端口冲突时提供更详细的解决方案
   - 添加配置导入/导出功能

# 🚀 FasterSearch 快速开始

## 最简单的验证方法（3 步）

### 步骤 1: 运行验证脚本

```bash
cd D:\codehub\FasterSearch
node test-mcp.js
```

这会测试：
- ✅ ripgrep 是否正常工作
- ✅ 文件内容搜索功能
- ✅ 文件名搜索功能
- ✅ 自动生成 Claude Desktop 配置

### 步骤 2: 配置 Claude Desktop

1. 打开配置文件：
   ```
   %APPDATA%\Claude\claude_desktop_config.json
   ```

2. 复制测试脚本输出的配置，应该类似：
   ```json
   {
     "mcpServers": {
       "faster-search": {
         "command": "D:\\codehub\\FasterSearch\\node_modules\\.bin\\electron.cmd",
         "args": ["D:\\codehub\\FasterSearch", "--mcp-server"],
         "cwd": "D:\\codehub\\FasterSearch"
       }
     }
   }
   ```

3. 保存文件

### 步骤 3: 在 Claude 中测试

1. **重启 Claude Desktop**

2. **测试工具列表**：
   ```
   你现在有哪些可用的工具？
   ```

   应该看到：
   - search_content
   - search_files
   - concurrent_search

3. **测试搜索**：
   ```
   请在 D:\codehub\FasterSearch 目录中搜索 "FasterSearch"
   ```

   应该返回包含该关键词的文件列表和匹配内容。

---

## 更多测试示例

### 搜索 TODO 注释
```
请在 D:\codehub\FasterSearch\src 目录中搜索所有 TODO 注释
```

### 查找 TypeScript 文件
```
请列出 D:\codehub\FasterSearch\src 目录中所有的 .ts 文件
```

### 搜索函数定义
```
请在 D:\codehub\FasterSearch\src\core 目录中搜索所有的 export class 定义
```

### 并发搜索多个关键词
```
请在 D:\codehub\FasterSearch 目录中同时搜索 "TODO"、"FIXME" 和 "HACK"
```

---

## 故障排查

### 问题：Claude 看不到工具

**解决方法**：
1. 检查配置文件路径是否正确
2. 确保使用双反斜杠 `\\`
3. 重启 Claude Desktop
4. 查看 Claude Desktop 的日志

### 问题：搜索无结果

**解决方法**：
1. 确认搜索路径正确
2. 使用绝对路径
3. 检查文件类型过滤设置

### 问题：MCP 服务器无法启动

**解决方法**：
```bash
# 重新构建
npm run build

# 测试手动启动
npm run dev
```

---

## 成功标志

✅ `node test-mcp.js` 运行成功
✅ Claude 可以看到 FasterSearch 工具
✅ 搜索返回正确结果
✅ 搜索速度快（毫秒级）

---

## 需要帮助？

查看详细文档：
- `MCP_VERIFICATION_GUIDE.md` - 完整验证指南
- `USER_GUIDE.md` - 用户使用指南
- `TEST_REPORT.md` - 测试报告

---

**祝使用愉快！** 🎉

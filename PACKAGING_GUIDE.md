# FasterSearch 打包说明

## 打包进度

当前正在执行 Windows 打包：
- 状态：下载 Electron 运行时
- 大小：108 MB
- 预计时间：3-10 分钟（取决于网络速度）

## 打包命令

```bash
# Windows 打包
npm run dist:win

# macOS 打包
npm run dist:mac

# 所有平台
npm run dist
```

## 打包输出

打包完成后，文件将位于：
```
release/
├── win-unpacked/              # 未打包的应用文件
│   └── FasterSearch.exe       # 可执行文件
└── FasterSearch-0.1.0.exe     # NSIS 安装程序
```

## 使用打包后的应用

### 方式 1：直接运行

```
release\win-unpacked\FasterSearch.exe
```

### 方式 2：安装后使用

运行 `FasterSearch-0.1.0.exe` 安装程序，默认安装到：
```
C:\Program Files\FasterSearch\
```

## 配置 Claude Desktop

安装后，在 Claude Desktop 配置文件中使用：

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

或者使用未打包版本：

```json
{
  "mcpServers": {
    "faster-search": {
      "command": "D:\\codehub\\FasterSearch\\release\\win-unpacked\\FasterSearch.exe",
      "args": ["--mcp-server"]
    }
  }
}
```

## 打包配置

打包配置位于 `package.json` 的 `build` 字段：

```json
{
  "build": {
    "appId": "com.fastersearch.app",
    "productName": "FasterSearch",
    "directories": {
      "output": "release"
    },
    "files": [
      "dist/**/*",
      "package.json"
    ],
    "win": {
      "target": ["nsis"],
      "icon": "build/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true
    }
  }
}
```

## 打包优化

### 减小体积

1. **排除不必要的文件**：
```json
"files": [
  "dist/**/*",
  "package.json",
  "!node_modules/**/{README,readme}.md",
  "!node_modules/**/{CHANGELOG,changelog}.md"
]
```

2. **使用 asar 打包**：
```json
"asar": true
```

3. **压缩**：
```json
"compression": "maximum"
```

### 加快打包速度

1. **使用本地缓存**：
   - Electron 运行时会缓存在 `~/.electron`
   - 第二次打包会快很多

2. **只打包当前平台**：
```bash
npm run dist:win  # 只打包 Windows
```

## 常见问题

### 问题 1：下载 Electron 很慢

**解决方案**：
1. 使用国内镜像：
```bash
npm config set electron_mirror https://npmmirror.com/mirrors/electron/
```

2. 或手动下载并放到缓存目录：
```
%LOCALAPPDATA%\electron\Cache\
```

### 问题 2：打包失败

**解决方案**：
1. 清理并重新构建：
```bash
rm -rf dist release
npm run build
npm run dist:win
```

2. 检查 node_modules：
```bash
rm -rf node_modules
npm install
```

### 问题 3：图标不显示

**解决方案**：
确保 `build/icon.ico` 存在且格式正确：
- 格式：ICO
- 尺寸：256x256 或多尺寸
- 位深：32 位

### 问题 4：安装程序无法运行

**解决方案**：
1. 以管理员身份运行
2. 检查 Windows Defender 是否拦截
3. 添加代码签名（生产环境）

## 代码签名（可选）

生产环境建议添加代码签名：

```json
{
  "win": {
    "certificateFile": "path/to/cert.pfx",
    "certificatePassword": "password",
    "signingHashAlgorithms": ["sha256"],
    "sign": "./sign.js"
  }
}
```

## 自动更新（可选）

配置自动更新功能：

```json
{
  "publish": {
    "provider": "github",
    "owner": "your-username",
    "repo": "faster-search"
  }
}
```

## 下一步

打包完成后：
1. 测试安装程序
2. 测试应用功能
3. 配置 Claude Desktop
4. 验证 MCP 功能
5. 分发给用户

## 监控打包进度

打包日志位于：
```
C:\Users\admin\AppData\Local\Temp\claude\...\tasks\bf349a4my.output
```

可以使用以下命令查看：
```bash
tail -f <日志文件路径>
```

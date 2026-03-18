@echo off
echo ========================================
echo FasterSearch MCP 快速验证脚本
echo ========================================
echo.

echo [1/5] 检查项目目录...
if not exist "package.json" (
    echo ❌ 错误: 请在 FasterSearch 项目根目录运行此脚本
    pause
    exit /b 1
)
echo ✅ 项目目录正确

echo.
echo [2/5] 检查依赖安装...
if not exist "node_modules" (
    echo ❌ 错误: 依赖未安装，请运行 npm install
    pause
    exit /b 1
)
echo ✅ 依赖已安装

echo.
echo [3/5] 检查构建产物...
if not exist "dist\main\index.js" (
    echo ⚠️  警告: 构建产物不存在，正在构建...
    call npm run build
    if errorlevel 1 (
        echo ❌ 构建失败
        pause
        exit /b 1
    )
)
echo ✅ 构建产物存在

echo.
echo [4/5] 测试 ripgrep...
node -e "const rg = require('@vscode/ripgrep'); console.log('✅ ripgrep 路径:', rg.rgPath);"
if errorlevel 1 (
    echo ❌ ripgrep 测试失败
    pause
    exit /b 1
)

echo.
echo [5/5] 生成 Claude Desktop 配置...
echo.
echo 请将以下配置添加到 Claude Desktop 配置文件中：
echo.
echo Windows: %%APPDATA%%\Claude\claude_desktop_config.json
echo.
echo {
echo   "mcpServers": {
echo     "faster-search": {
echo       "command": "%CD%\\node_modules\\.bin\\electron.cmd",
echo       "args": ["%CD%", "--mcp-server"],
echo       "cwd": "%CD%"
echo     }
echo   }
echo }
echo.

echo ========================================
echo ✅ 验证完成！
echo ========================================
echo.
echo 下一步:
echo 1. 复制上面的配置到 Claude Desktop 配置文件
echo 2. 重启 Claude Desktop
echo 3. 在 Claude 中测试: "请在 %CD% 目录中搜索 FasterSearch"
echo.
echo 或者运行 'npm run dev' 启动 GUI 应用
echo.
pause

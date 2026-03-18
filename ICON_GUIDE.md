# 图标转换指南

## 当前状态

已创建的图标文件：
- ✅ `build/icon.svg` - 主应用图标 (256x256)
- ✅ `build/tray-icon.svg` - 系统托盘图标 (16x16)
- ✅ `assets/tray-icon.png` - 临时占位符

## 需要的图标格式

### Windows
- `build/icon.ico` - 多尺寸 ICO 文件 (16, 32, 48, 256)

### macOS
- `build/icon.icns` - ICNS 文件 (包含多个尺寸)

### 系统托盘
- `assets/tray-icon.png` - PNG 文件 (16x16 或 32x32)

## 方法 1: 使用在线工具（最简单）

### 转换为 ICO (Windows)
1. 访问 https://www.icoconverter.com/
2. 上传 `build/icon.svg`
3. 选择尺寸: 16, 32, 48, 256
4. 下载并保存为 `build/icon.ico`

### 转换为 ICNS (macOS)
1. 访问 https://iconverticons.com/online/
2. 上传 `build/icon.svg`
3. 选择 ICNS 格式
4. 下载并保存为 `build/icon.icns`

### 转换托盘图标
1. 访问 https://www.iloveimg.com/resize-image
2. 上传 `build/tray-icon.svg`
3. 调整大小为 32x32 像素
4. 下载并保存为 `assets/tray-icon.png`

## 方法 2: 使用命令行工具

### 安装 ImageMagick
```bash
# Windows (使用 Chocolatey)
choco install imagemagick

# macOS (使用 Homebrew)
brew install imagemagick
```

### 转换命令

```bash
# 转换为 PNG (多个尺寸)
magick build/icon.svg -resize 256x256 build/icon-256.png
magick build/icon.svg -resize 128x128 build/icon-128.png
magick build/icon.svg -resize 48x48 build/icon-48.png
magick build/icon.svg -resize 32x32 build/icon-32.png
magick build/icon.svg -resize 16x16 build/icon-16.png

# 转换为 ICO (Windows)
magick build/icon-16.png build/icon-32.png build/icon-48.png build/icon-256.png build/icon.ico

# 转换托盘图标
magick build/tray-icon.svg -resize 32x32 assets/tray-icon.png
```

### macOS ICNS 转换
```bash
# 创建 iconset 目录
mkdir build/icon.iconset

# 生成所需尺寸
magick build/icon.svg -resize 16x16 build/icon.iconset/icon_16x16.png
magick build/icon.svg -resize 32x32 build/icon.iconset/icon_16x16@2x.png
magick build/icon.svg -resize 32x32 build/icon.iconset/icon_32x32.png
magick build/icon.svg -resize 64x64 build/icon.iconset/icon_32x32@2x.png
magick build/icon.svg -resize 128x128 build/icon.iconset/icon_128x128.png
magick build/icon.svg -resize 256x256 build/icon.iconset/icon_128x128@2x.png
magick build/icon.svg -resize 256x256 build/icon.iconset/icon_256x256.png
magick build/icon.svg -resize 512x512 build/icon.iconset/icon_256x256@2x.png
magick build/icon.svg -resize 512x512 build/icon.iconset/icon_512x512.png
magick build/icon.svg -resize 1024x1024 build/icon.iconset/icon_512x512@2x.png

# 转换为 ICNS
iconutil -c icns build/icon.iconset -o build/icon.icns
```

## 方法 3: 使用 electron-icon-builder

### 安装
```bash
npm install -g electron-icon-builder
```

### 使用
```bash
# 从 SVG 生成所有格式
electron-icon-builder --input=build/icon.svg --output=build --flatten
```

这会自动生成：
- `build/icons/icon.ico` (Windows)
- `build/icons/icon.icns` (macOS)
- 多个 PNG 尺寸

## 方法 4: 使用 Inkscape (专业工具)

### 安装 Inkscape
- Windows: https://inkscape.org/release/
- macOS: `brew install --cask inkscape`

### 导出命令
```bash
# 导出为 PNG
inkscape build/icon.svg --export-filename=build/icon-256.png --export-width=256 --export-height=256
inkscape build/tray-icon.svg --export-filename=assets/tray-icon.png --export-width=32 --export-height=32
```

## 快速测试（无需转换）

如果你想快速测试应用而不转换图标，可以：

1. **临时方案**: 应用会尝试加载图标，如果失败会使用默认图标
2. **跳过托盘图标**: 注释掉 `src/main/tray.ts` 中的图标加载代码
3. **使用 PNG**: 将 SVG 手动转换为 PNG 并使用

## 验证图标

转换完成后，验证文件：

```bash
# 检查文件是否存在
ls -la build/icon.ico
ls -la build/icon.icns
ls -la assets/tray-icon.png

# 检查文件大小（应该不为空）
du -h build/icon.ico
du -h build/icon.icns
du -h assets/tray-icon.png
```

## 推荐方案

**最快速**: 使用在线工具（方法 1）
**最专业**: 使用 electron-icon-builder（方法 3）
**最灵活**: 使用 ImageMagick（方法 2）

## 注意事项

1. **ICO 文件**: 必须包含多个尺寸 (16, 32, 48, 256)
2. **ICNS 文件**: 必须包含 Retina 显示屏的 @2x 版本
3. **托盘图标**: 建议使用 32x32，系统会自动缩放
4. **透明背景**: 确保图标有透明背景（PNG/ICO/ICNS）

## 完成后

转换完成后，重新构建应用：

```bash
npm run build
npm run dist
```

打包后的应用将包含正确的图标。

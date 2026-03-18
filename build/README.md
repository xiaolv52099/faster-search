# Placeholder for application icons

## Required Icons

- `icon.ico` - Windows icon (256x256)
- `icon.icns` - macOS icon (512x512)
- `tray-icon.png` - System tray icon (16x16 or 32x32)

## Creating Icons

You can use tools like:
- https://www.icoconverter.com/ for ICO files
- https://iconverticons.com/online/ for ICNS files
- Or use electron-icon-builder

## Temporary Solution

For development, you can use any PNG image and convert it:

```bash
npm install -g electron-icon-builder
electron-icon-builder --input=./icon.png --output=./build
```

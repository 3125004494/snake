# 游蛇

一款使用 Phaser、TypeScript 和 Vite 构建的极简现代街机贪吃蛇游戏，同时提供 Web 版和 Windows 桌面版。

## 下载 Windows 桌面版

前往 [GitHub Releases](https://github.com/3125004494/snake/releases/latest) 下载最新版本。首版支持 Windows 10/11 x64：

- `YouShe-Setup-<version>-x64.exe`：一键安装版，安装后可从开始菜单启动和卸载。
- `YouShe-Portable-<version>-x64.zip`：免安装版，解压后直接运行 `游蛇.exe`。
- `SHA256SUMS.txt`：安装版与便携版的 SHA-256 校验值。

安装版不会创建桌面快捷方式。安装版和便携版使用当前 Windows 用户的同一应用数据目录，卸载时保留最高分和设置。

首版未进行代码签名，Windows SmartScreen 可能显示“未知发布者”。确认文件来自本仓库 Releases 后，点击“更多信息”，再点击“仍要运行”。

## 玩法

- 普通果实让蛇成长，并在 4 秒连击窗口内提高得分倍率。
- 游戏随得分逐渐提速并生成障碍。
- 金色特殊果实提供额外分数和短暂减速效果。
- 支持方向键、WASD、触屏滑动和移动端方向按钮。
- 自动保存最高分、静音设置和操作提示状态。

## 本地开发

需要 Node.js 22。

```bash
npm ci
npm run dev
```

启动带 Vite 热更新的 Windows 桌面版：

```bash
npm run dev:desktop
```

## 验证与打包

```bash
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run pack:win
npm run build:release-artifacts
npm run test:desktop
```

`pack:win` 生成 `release/win-unpacked`，`build:release-artifacts` 从同一解包目录生成最终安装版、便携版和校验文件，随后 `test:desktop` 验证这批发布字节。需要一次性执行本地打包时，也可以运行 `npm run dist:win`。

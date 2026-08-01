# 游蛇 v{{VERSION}}

游蛇是一款极简现代街机贪吃蛇游戏。吃下普通果实可成长并积累连击倍率，金色特殊果实会提供额外分数和短暂减速；游戏会随得分提高速度并生成障碍。支持方向键、WASD、触屏滑动和移动端方向按钮。

## 下载与运行

- `YouShe-Setup-{{VERSION}}-x64.exe`：一键安装版。运行安装程序后，从 Windows 开始菜单启动或卸载。
- `YouShe-Portable-{{VERSION}}-x64.zip`：免安装版。解压整个压缩包后运行 `游蛇.exe`，不要直接在压缩包内启动。

安装版和便携版共享当前 Windows 用户的应用数据目录。覆盖安装或卸载不会删除最高分和设置。

## 系统要求

- Windows 10 或 Windows 11
- x64 处理器

## SmartScreen 提示

此版本未进行代码签名，Windows SmartScreen 可能显示“未知发布者”。请确认文件下载自本仓库 Releases，然后点击“更多信息” -> “仍要运行”。

## 校验下载文件

同一 Release 中的 `SHA256SUMS.txt` 包含安装版和便携版的 SHA-256。可在 PowerShell 中核对：

```powershell
Get-FileHash .\YouShe-Setup-{{VERSION}}-x64.exe -Algorithm SHA256
Get-FileHash .\YouShe-Portable-{{VERSION}}-x64.zip -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
```

两个 `Get-FileHash` 输出的哈希值应分别与 `SHA256SUMS.txt` 中对应文件名的记录一致。

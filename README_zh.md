[English](./README.md) | 中文

# Four Seasons Composer

Four Seasons Composer 是适用于 Antigravity Desktop 的四季主题插件，会为首页和对话输入框加上春、夏、秋、冬的配色和轻柔动效。

## 安装插件

安装前需要准备好 Antigravity Desktop 和 Node.js 20 或更高版本（无需运行 `npm install`）。

```bash
git clone https://github.com/ttianeo/agy-sesson.git
cd agy-sesson
npm run install-plugin
```

运行 `npm run install-plugin` 会把插件复制到 Antigravity 的插件目录（macOS/Linux 为 `~/.gemini/config/plugins/agy-seasons`，Windows 为 `%USERPROFILE%\.gemini\config\plugins\agy-seasons`），不会改动你的其他 Antigravity 设置。

如果在 Antigravity Desktop 里没有立刻看到 **Four Seasons Composer**，刷新或重启一次 Antigravity Desktop 即可。

- **更新插件**：在 `agy-sesson` 目录中运行 `git pull`，再运行一次 `npm run install-plugin`，你保存的季节设置不会丢失。
- **卸载插件**：在 Antigravity Desktop 中打开 **Four Seasons Composer** 插件页面进行卸载即可。

## 包含的主题

共包含 5 组主题，每组都同时提供**深色（Dark）**和**浅色（Light）**两种模式：

| 主题名称 | 界面效果 |
| :--- | :--- |
| **Four Seasons (Auto)** | 按当前日期自动切换对应季节的主题 |
| **Four Seasons: Spring** | 粉色樱花、飘落的花瓣和柔和的粉色配色 |
| **Four Seasons: Summer** | 深色模式下是萤火虫和水波纹；浅色模式下是斜射阳光和光斑 |
| **Four Seasons: Autumn** | 飘落的红叶、金黄色落叶和温暖的橙色配色 |
| **Four Seasons: Winter** | 缓缓飘落的雪花和清爽的冷蓝色配色 |

所有主题都支持 Antigravity Desktop 的 **Strong Contrast**（高对比度）选项，也会跟随系统的“减少动态效果”设置自动停止动画。

## 如何启用主题

1. 在 Antigravity Desktop 中打开 **Four Seasons Composer** 插件页面。
2. 在 **Themes** 列表中，找到 **Four Seasons (Auto)** 或任意单个季节主题，点击 **Apply** 即可启用。

你也可以随时在 **Settings > Appearance > Preset** 中切换主题。

## 自动切换季节

启用 **Four Seasons (Auto)** 后，每次开启新对话时，插件都会按当前日期自动更新成对应季节的主题。

支持三种季节划分方式：

- **气象四季（默认）**：春季（3-5 月）、夏季（6-8 月）、秋季（9-11 月）、冬季（12-2 月）
- **二十四节气**：按立春、立夏、立秋、立冬切换
- **天文四季**：按春分、夏至、秋分、冬至切换

同时也支持**北半球（默认）**和**南半球**设置。

## 在对话中调整设置

你可以直接在聊天框里告诉 Antigravity，让它帮你切换季节、修改季节划分方式、切换南北半球或查看当前状态。例如：

- “把输入框主题切换到冬天”
- “恢复按日期自动切换季节”
- “把自动季节规则改成二十四节气”
- “切换成南半球”

如果自动切换季节后界面没有立刻刷新，重新打开 **Four Seasons Composer** 插件页面，再点一次 **Four Seasons (Auto)** 的 **Apply** 即可。

## 恢复默认主题

如果想关闭四季主题，打开 **Settings > Appearance > Preset**，选回 **Default** 即可。

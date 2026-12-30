<div align="center">

<img src="./docs/assets/logo.svg" alt="Four Seasons Composer logo" width="88" height="88" />

<h1>Four Seasons Composer</h1>

<p>Seasonal themes for Antigravity Desktop with Spring, Summer, Autumn, and Winter colors and gentle animations around your input box.</p>

<p>
  <a href="https://ttianeo.github.io/agy_seasons/"><img src="https://img.shields.io/badge/Live%20Preview-GitHub%20Pages-ec4899" alt="Live Preview" /></a>
  <img src="https://img.shields.io/badge/Antigravity-Desktop-6366f1" alt="Antigravity Desktop" />
  <img src="https://img.shields.io/badge/Node.js-20%2B-339933" alt="Node.js 20+" />
  <img src="https://img.shields.io/badge/Modes-Dark%20%26%20Light-0ea5e9" alt="Dark & Light" />
  <img src="https://img.shields.io/badge/License-MITNC--1.1-f59e0b" alt="License: MITNC-1.1" />
</p>

English | [中文](./README_zh.md)

[Live Preview](https://ttianeo.github.io/agy_seasons/) · [Installation](#installation) · [Themes](#themes) · [How to Apply](#how-to-apply) · [Automatic Seasons](#automatic-seasons) · [Control Panel](#control-panel) · [Chat Commands](#chat-commands)

</div>

---

### Dark Mode

![Four Seasons Composer — Dark Mode (Spring, Summer, Autumn, Winter)](./docs/assets/preview-dark.png)

### Light Mode

![Four Seasons Composer — Light Mode (Spring, Summer, Autumn, Winter)](./docs/assets/preview-light.png)

---

## Installation

You need **Antigravity Desktop** and **Node.js 20 or newer**.

```bash
npx @tianeo/agy-seasons
```

<details>
<summary>Install from source instead</summary>

```bash
git clone https://github.com/ttianeo/agy_seasons.git
cd agy_seasons
npm run install-plugin
```

</details>

The installer copies the plugin into Antigravity's plugin folder (`~/.gemini/config/plugins/agy-seasons` on macOS/Linux, or `%USERPROFILE%\.gemini\config\plugins\agy-seasons` on Windows) without changing your other Antigravity settings.

If **Four Seasons Composer** does not show up right away in Antigravity Desktop, refresh or restart Antigravity Desktop once.

- **Update:** Run `npx @tianeo/agy-seasons` again (or `git pull && npm run install-plugin` if installed from source). Your saved season settings stay intact.
- **Uninstall:** Open the **Four Seasons Composer** plugin page in Antigravity Desktop and uninstall it there.

## Themes

All 5 themes include both **Dark** and **Light** modes:

| Theme Name | What You See |
| :--- | :--- |
| **Four Seasons (Auto)** | Switches automatically to match the current season |
| **Four Seasons: Spring** | Pink cherry blossoms, floating petals, and soft pink colors |
| **Four Seasons: Summer** | Fireflies and water ripples in Dark mode; soft sunbeams and light spots in Light mode |
| **Four Seasons: Autumn** | Falling red and golden autumn leaves with warm orange colors |
| **Four Seasons: Winter** | Gently falling snowflakes and cool blue colors |

Every theme also works with Antigravity Desktop's **Strong Contrast** option and follows your system's **Reduce Motion** setting.

## How to Apply

1. Open the **Four Seasons Composer** plugin page in Antigravity Desktop.
2. Under **Themes**, click **Apply** on **Four Seasons (Auto)** or on any single season you want to use.

You can switch themes anytime under **Settings > Appearance > Preset**.

## Automatic Seasons

When you use **Four Seasons (Auto)**, the plugin checks the date each time you start a new chat and updates the theme for the current season.

You can pick from three season calendars:

| Calendar | How Seasons Switch |
| :--- | :--- |
| **Meteorological** *(default)* | Spring (Mar–May), Summer (Jun–Aug), Autumn (Sep–Nov), Winter (Dec–Feb) |
| **24 Solar Terms** | Switches on Start of Spring, Start of Summer, Start of Autumn, and Start of Winter |
| **Astronomical** | Switches on the spring and autumn equinoxes and the summer and winter solstices |

Both the **Northern** *(default)* and **Southern** hemispheres are supported.

## Control Panel

The plugin includes a lightweight **Four Seasons** control panel right inside Antigravity Desktop:

- Open it from the side pane **+** menu (**Four Seasons**), or ask Antigravity to open the Four Seasons control panel in chat.
- Click once to switch **Season** (`Auto`, `Spring`, `Summer`, `Autumn`, `Winter`), **Calendar** (`Meteorological`, `24 Solar Terms`, `Astronomical`), or **Hemisphere** (`North`, `South`).
- Changes apply directly to **Four Seasons (Auto)** and follow your active Dark or Light host theme automatically.

## Chat Commands

You can ask Antigravity directly in chat to change your season, calendar rule, or hemisphere:

| Action | Example Message in Chat |
| :--- | :--- |
| Lock to a single season | *"Switch the input box theme to winter"* |
| Return to automatic seasons | *"Switch back to automatic seasons"* |
| Change the season calendar | *"Use the 24 solar terms calendar for automatic seasons"* |
| Switch hemispheres | *"Set my hemisphere to south"* |
| Check current settings | *"Show my current season theme status"* |

If the colors do not refresh right away after an automatic season change, open the **Four Seasons Composer** plugin page and click **Apply** on **Four Seasons (Auto)** again.

## Switch Back to Default

To turn off the seasonal theme, go to **Settings > Appearance > Preset** and choose **Default**.

## License

Released under the [MIT + No Capture License (MITNC-1.1)](./LICENSE).

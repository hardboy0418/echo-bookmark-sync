# 第三方依赖声明

本项目基于开源生态构建，并使用 npm 管理依赖。直接运行依赖包括：

| 依赖 | 用途 | 许可证 |
| --- | --- | --- |
| `chokidar` | 监听浏览器书签文件变化 | MIT |
| `fs-extra` | 文件读写与复制工具 | MIT |

开发与构建依赖包括：

| 依赖 | 用途 | 许可证 |
| --- | --- | --- |
| `electron` | 桌面应用运行时 | MIT |
| `electron-builder` | macOS/Windows 安装包构建 | MIT |

`package-lock.json` 中记录了完整的传递依赖版本。当前依赖树主要使用 MIT、ISC、BSD、Apache-2.0、BlueOak、WTFPL、CC0 与 Python-2.0 等宽松许可证。

发布源码或安装包时，请保留本文件、`LICENSE` 文件以及 npm 依赖包自带的许可证声明。

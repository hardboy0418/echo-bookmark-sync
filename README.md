# Echo 书签同步

<p align="center">
  <img src="assets/icon.png" width="120" height="120" alt="Echo 书签同步图标">
</p>

<p align="center">
  <strong>打破 Chrome 与 ChatGPT Atlas (macOS) 的数据壁垒，实现书签的无缝流动与智能同步。</strong>
</p>

## ⚡ 项目概述

**Echo 书签同步** 是一个本地化书签同步工具，专为 macOS 用户设计。它旨在解决传统浏览器（Chrome）与新兴 AI 生产力工具（ChatGPT Atlas）之间的数据孤岛问题。

本仓库是基于 [JinHanAI/echo-bookmark-sync](https://github.com/JinHanAI/echo-bookmark-sync) 的修改版，保留原项目的 MIT 许可证声明，并在此基础上加入了后台状态栏运行、中文界面、镜像同步策略、配置持久化、测试覆盖与 macOS 图标适配等改动。

相比于其他同步工具，Echo 拥有 **🚀 四大核心优势**：

1.  **🔁 双向无感同步**
    不仅支持 Chrome 到 Atlas 的同步，也支持 Atlas 到 Chrome 的反向更新。无论您在哪里添加、修改或删除书签，另一端都会即时响应，如回声般自然。

2.  **🕵️‍♂️ 零配置智能检测**
    告别繁琐的路径配置。Echo 内置智能检测算法，启动即自动定位 Chrome 配置文件与 Atlas 数据存储位置，开箱即用。

3.  **📝 透明化回声日志**
    拒绝黑盒操作。所有同步行为（新增、删除、重命名）都会在日志中清晰呈现。独特的"变更检测"功能，能精准识别出 **同链接不同名** 的书签，让差异一目了然。

4.  **🔒 隐私与安全优先**
    遵循"数据不离地"原则。所有逻辑均在本地运行，绝不上传任何书签数据到云端服务器。内置时间戳冲突解决机制，最大程度防止数据意外覆盖。

## 🚀 快速开始

### 1. 安装应用
对于普通用户，无需配置环境，直接下载安装即可使用。

1.  前往本仓库的 Releases 页面下载最新的 `.dmg` 安装包。
2.  双击 `.dmg` 文件，将 `Echo 书签同步` 拖入 **应用程序** 文件夹。
3.  在启动台（Launchpad）中点击图标运行。

### 2. 使用指南
*   **自动同步**：推荐模式。点击"启动自动同步"后，软件将后台监控文件变化，实时同步。
*   **手动同步**：适合单次整理。点击"手动同步一次"，软件会进行全量比对并合并差异。

## 🔧 源码启动指南

如果您是开发者，由于本项目完全开源，您可以从源码启动进行二次开发。

### 环境要求
*   Node.js >= 16.0.0
*   npm

### 启动步骤

1.  **克隆项目**
    ```bash
    git clone https://github.com/hardboy0418/echo-bookmark-sync.git
    cd echo-bookmark-sync
    ```

2.  **安装依赖**
    ```bash
    npm install
    # 推荐使用 npm 或 yarn
    ```

3.  **启动开发模式**
    ```bash
    npm run dev
    ```

4.  **构建应用**
    ```bash
    npm run build-mac
    ```

## 🏗️ 技术栈列表

*   **核心框架**：Electron, Node.js
*   **文件监控**：Chokidar
*   **构建工具**：Electron-Builder

## 🙏 原项目与归属说明

本项目基于 [JinHanAI/echo-bookmark-sync](https://github.com/JinHanAI/echo-bookmark-sync) 修改而来。原项目采用 MIT 许可证，允许复制、修改、发布和再分发。

本修改版主要变更：

*   macOS 后台状态栏运行，不占用 Dock。
*   全面中文化界面、菜单与说明文档。
*   Chrome 与 Atlas 的镜像同步策略：指定方向同步时，目标端会严格保持与源端一致。
*   配置自动保存与后台自动启动同步。
*   新增单元测试与 macOS App/状态栏图标。

发布本项目源码或安装包时，请保留 `LICENSE` 与 `THIRD_PARTY_NOTICES.md`。

## ⚠️ 免责声明

**重要提醒：本项目仅供学习、学术研究和个人提效使用**

1.  **合规性声明**：
    *   本项目完全免费、开源，仅用于辅助个人数据管理。
    *   严禁将本项目用于任何非法用途或侵犯第三方权益的行为。

2.  **数据安全免责**：
    *   尽管我们实现了冲突检测机制，但在极端情况下（如文件损坏、权限错误）仍可能存在数据风险。
    *   **建议定期备份您的 Chrome 书签**（书签管理器 -> 导出书签）。
    *   作者不对因使用本工具导致的任何直接或间接数据丢失承担责任。

3.  **技术免责**：
    *   本项目按"现状"提供，不提供任何明示或暗示的保证。
    *   使用者应自行评估项目的适用性和风险。

4.  **非官方声明**：
    *   本项目不是 Google、Chrome、OpenAI 或 ChatGPT Atlas 的官方产品。
    *   Chrome、ChatGPT Atlas 等名称归其各自权利人所有，仅用于说明兼容对象。

使用本项目即表示您已同意并接受上述所有条款。

## 📄 许可证

本项目采用 **MIT 许可证**。详细信息请参阅 [LICENSE](LICENSE) 文件。

第三方依赖许可证说明请参阅 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

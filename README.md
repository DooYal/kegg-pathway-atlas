# 人类通路图谱 · Human KEGG Pathway Atlas

把人类 KEGG pathway 的 ID、名称和官方分类收进一张可放大的层次图。点一个扇区或搜索一个 ID，就能高亮那条通路、看到它所在的脉络；有经过人工核验的开放替代图谱时，还可以继续读图。界面、分类、通路名称和全部交互文案都有中文与英文两套。

作者：**Deepseek**

**在线使用：<https://dooyal.github.io/kegg-pathway-atlas/>**

![桌面版全景图](docs/screenshots/atlas-overview.png)

![English overview](docs/screenshots/atlas-overview-en.png)

## 它是什么

- 一张包含全部 **373 条人类 KEGG pathway** 的径向层次图（2026-12-25 快照）。
- **6 个一级分类、46 个二级分类**；从内到外依次是分类、子分类、通路。
- **完整双语**：中文 / English 切换会更新界面、一级和二级分类、全部 373 条通路显示名、搜索、提示、弹层、错误信息、ARIA 文案和页面标题；两种语言的名称都可以用于搜索。开关在页面右上角，选择会记住并写入 `?lang=`。
- 点击扇区放大，点击通路或搜索 `hsa04010` 这样的 ID 高亮，其余扇区自动压暗。
- 每个通路有可分享的 `#hsa04010` 链接、KEGG 官方英文名、中文显示名、分类路径和 KEGG 官方条目入口。
- **40 条通路**映射到 **40 张**经过人工核对标题与范围的 WikiPathways CC0 开放图。可在站内放大、缩小、拖动查看，也可在 WikiPathways 官方查看器里做节点级交互；没有可靠对应的通路会明确说明，不用模糊匹配凑数。
- **1,830 个 HGNC 基因符号**来自这 40 张 WikiPathways 开放图的 HGNC 注释，可以直接搜索，例如 `TP53`、`CDK2`。展开详情中的基因列表并点一个符号，也能查看含该基因的其他开放图通路；这些是开放图的基因注释，不是 KEGG 官方基因成员表。
- 移动端、键盘搜索、完整 ID 索引、URL 后退/前进、无动画偏好和印刷级静态导出都可用。页面没有登录、追踪脚本或后端。

![选中一条通路并查看开放图谱](docs/screenshots/atlas-selected.png)

![输入 TP53 查找包含该基因的已核验开放图通路](docs/screenshots/atlas-gene-search.png)

## English

The atlas is fully bilingual. Use the **中文 / English** switch at the top right; the page remembers your choice and writes it to `?lang=en` so a shared link opens in the same language. The switch covers the interface, top-level and subcategory names, all 373 pathway display names, search, tooltips, dialogs, errors, ARIA copy, and the document title.

Search accepts either language: try `hsa04010`, `MAPK`, `glycolysis`, `糖酵解`, or `细胞因子`. You can also search the HGNC symbols from the 40 reviewed open maps, such as `TP53` or `CDK2`, and select a gene in the map details to look for other mapped pathways. KEGG's official English name remains the canonical source field; Chinese names are editorial display translations. Deep links such as <https://dooyal.github.io/kegg-pathway-atlas/?lang=en#hsa04060> restore the selected pathway and language.

## 怎么用

1. **切换语言**：右上角选“中文”或“English”。选择会记住，也会写进链接的 `?lang=` 参数；两种语言的名字都可以直接搜索。
2. **搜索**：输入完整 ID、ID 片段、名称或开放图中的基因符号，例如 `hsa04010`、`04010`、`MAPK`、`glycolysis`、`糖酵解`、`TP53`。按 `/` 可直接跳到搜索框。
3. **选中**：在搜索结果中按 `↑` `↓` 和 `Enter`，或点击一条结果；也可以在图里点击通路扇区。
4. **放大分类**：点击图上的分类扇区或下方六个图例按钮；点击中心的圆、左上角的“全部 / All”或“重置视图 / Reset view”回到全景。
5. **查看开放图谱**：选中带映射的通路后，右侧会出现 WikiPathways 的本地 SVG 预览；点击预览打开站内查看器，可用按钮、拖动、`Ctrl/⌘ + 滚轮`、`+` / `−` / `0` 和方向键缩放、平移或复位。节点级信息仍到 WikiPathways 官方查看器继续看。
6. **分享**：选中后复制地址，例如 <https://dooyal.github.io/kegg-pathway-atlas/#hsa04060> 或 <https://dooyal.github.io/kegg-pathway-atlas/?lang=en#hsa04060>。未知或已移除的 ID 会给出说明而不会白屏。
7. **完整索引**：点击“全部索引 / Full index”查看按分类排列的全部 373 个 ID，支持筛选。
8. **按基因查找**：选中一条有开放图的通路，展开“开放图中的基因”，点击基因符号就会把它设为搜索词，列出其他包含该符号的开放图通路。基因符号只覆盖有已核验开放图的通路，不是 KEGG 官方基因集。

## 数据的边界

这个站有两个不同的层次：

- **索引层**：KEGG pathway 的 ID、官方英文名与分类。中文显示名是本站的编辑性译文，不是 KEGG 官方译名。KEGG 是 Kanehisa Laboratories 的数据库产品，名称和 ID 仅用于识别与链接；其[使用条款](https://www.kegg.jp/kegg/legal.html)仍然适用。
- **开放图谱层**：来自 [WikiPathways](https://www.wikipathways.org/) 的 CC0 内容。其[条款](https://www.wikipathways.org/terms.html)允许再分发。它们是可能有用的替代模型，**不是** KEGG 原图的复刻，完整性与范围可能不同。

本仓库**不包含** KEGG 的图、KGML、基因、反应或化合物条目，也不在浏览器实时请求 KEGG。站内可搜索的基因符号只来自 40 张 WikiPathways 开放图的 HGNC 注释，不是 KEGG 官方基因集。页面与 KEGG、WikiPathways 都没有隶属或背书关系。逐项说明见 [NOTICE.md](NOTICE.md)。

我们比较过 KEGG API 查看器、KEGGemUP、BioEMMA、kegg-map-kit 与 Escher/BiGG 资源；为什么没有直接部署它们、代码许可与图面许可的区别，记录在 [docs/source-selection.md](docs/source-selection.md)。

> 关于 R 的 `pathview` 包：`pathview()` 可以下载 KEGG 图并在本地渲染，但下载工具本身不会改变 KEGG 对数据和图面的许可，也不能据此主张可公开再分发。若只做个人或学术分析，可在相应条款下使用它；若要把这些图公开放到网站上，仍应先取得 KEGG 的许可。拿到许可后，完全可以用 `pathview` 产物替换或补充开放图谱层。

### 数据快照与核验

- 所有页面数据来自 `src/generated/atlas.json` 这一份冻结快照，不在运行时抓取数据库。
- `data/open-pathway-crosswalk.json` 是唯一的 KEGG → WikiPathways 对应表。首版先用规范化标题找候选（忽略大小写、重音与标点），再人工浏览核对；`basis` 只有 `exact_title` 和 `reviewed_alias`。模糊相似度不会进入正式映射。
- `data/zh-names.json` 是人工维护的中文显示名表，覆盖全部 373 条通路、6 个一级分类和 46 个二级分类；它不替换 KEGG / WikiPathways 的官方英文名称字段。
- 开放图里的 `geneSymbols` 取自 WikiPathways `findPathwaysByXref.json` 的 `hgnc` 字段（`hgnc.symbol:*`）。只保留 `WP*` 的人类 HGNC 符号，不使用自由文本 `datanodes` 或错写到 HGNC 字段里的非符号 xref。基因只属于对应的开放图，不会自动把这个关系扩展成 KEGG 官方基因集。
- 一个 KEGG 通路未来可以对应多个开放图；当前没有一对多条目。
- 每张预览的 SHA-256 存在快照中。`npm run data:check` 会核对总数、分类、去重、ID 形状、预览文件与校验和。
- 来源 URL、抓取日期与校验和都在 `src/generated/atlas.json` 的 `meta.sources`。

<details>
<summary>当前快照数字</summary>

| 项目 | 数量 |
| --- | ---: |
| 人类 KEGG pathway | 373 |
| 一级分类 | 6 |
| 二级分类 | 46 |
| 有经验证的开放图谱的通路 | 40 |
| WikiPathways CC0 预览 | 40 |
| 开放图中的 HGNC 基因符号（去重） | 1,830 |
| 中文显示名 | 373 条通路 + 46 个子分类 |

</details>

## 本地运行

需要 Node.js 22 或更新版本（本项目用 Node 24 构建）。

```bash
npm ci
npm run dev
# http://127.0.0.1:5173/kegg-pathway-atlas/

npm run data:check
npm test
npm run typecheck
npm run build
npm run preview
```

浏览器测试：

```bash
npx playwright install chromium firefox webkit
npm run test:e2e
```

也可只跑一个引擎：`npx playwright test --project=chromium`。End-to-end 测试覆盖搜索、键盘、深链接、历史、索引、开放图谱弹层、中英切换与持久化、移动视口、减弱动画，以及 Chromium 下中英文界面的 axe 严重/严重级以上问题为零。

本机在 Windows 上运行 Playwright 的 WebKit 需要额外的系统 DLL；默认的本地命令在 Windows 上跳过 WebKit，在 Linux CI 中则运行 Chromium、Firefox、WebKit 三套。若本机已具备 WebKit 依赖，可用 `ATLAS_TEST_WEBKIT=1 npm run test:e2e` 强制包含。

部署后的只读冒烟检查：`npm run verify:public`（默认访问线上 GitHub Pages 地址，也可用 `ATLAS_PUBLIC_URL` 覆盖；也会检查公开站点的英文切换）。

### 截图 / README 预览

截图是 `docs/screenshots/` 下的真实站点截图。重新截取时先在一个终端运行 `npm run dev -- --host 127.0.0.1 --port 4174 --strictPort`，再运行：

```bash
ATLAS_URL=http://127.0.0.1:4174/kegg-pathway-atlas/ node scripts/capture-previews.mjs
```

### 部署时自动生成的 ID 预览

部署工作流在 `vite build` 之后启动本地 `vite preview`，再运行 `scripts/capture-pathway-preview.mjs`：访问 `#hsa04110`，点击开放图预览并等待 WikiPathways `WP179` 加载完成后截图。结果写入 `dist/previews/hsa04110.png`，随 Pages artifact 一起发布；GitHub 个人主页 README 使用固定地址 `https://dooyal.github.io/kegg-pathway-atlas/previews/hsa04110.png` 展示它。

它只适用于已有经核验开放图的 ID。没有映射、ID 不存在或图片加载失败时脚本会直接失败，不会发布占位图或误标图。预览随每次部署刷新，不需要把截图回写仓库，也不需要定时提交。本地复现时先执行 `npm run build`，在一个终端运行 `npm run preview -- --host 127.0.0.1 --port 4174 --strictPort`，再运行：

```bash
ATLAS_URL=http://127.0.0.1:4174/kegg-pathway-atlas/ \
ATLAS_PATHWAY_ID=hsa04110 \
ATLAS_OUTPUT=dist/previews/hsa04110.png \
node scripts/capture-pathway-preview.mjs
```

## 更新数据

数据更新是显式步骤，不是 CI 自动写回：

```bash
npm run data:candidates   # 只读打印当前标题正则化后的同名候选，供人工审阅
# 按需修改 data/open-pathway-crosswalk.json；拒绝/接受都给出理由
npm run data:refresh      # 重新抓取三个来源和已批准映射的 CC0 SVG
npm run data:check
npm test
npm run build
```

刷新会重写 `src/generated/atlas.json` 与 `public/open-maps/*.svg`。如果 KEGG 新条目在 BRITE 分类里找不到、缺少中文显示名、映射引用了不存在的 WikiPathways ID，或有 SVG 下载不完整，构建会失败，不能静默丢条目。更新后请人工看一次 `git diff`，尤其是映射、中文名称和快照日期。

如果要增加开放图谱对应：

1. 在 `data/open-pathway-crosswalk.json` 加入 KEGG ID、WikiPathways ID 和依据；
2. 至少核对物种（只接受人源）、标题与范围，并查看图或描述确认不是只是词面相似；
3. 运行 `npm run data:refresh && npm run data:check`，确认新预览与校验和一致；
4. 在页面里搜索那条通路，实际打开预览与官方交互链接。

## 发布

仓库：<https://github.com/DooYal/kegg-pathway-atlas>。每 push 到 `main`，[.github/workflows/deploy.yml](.github/workflows/deploy.yml) 会先做数据校验、类型检查、单元测试、三浏览器 E2E 与可访问性测试，再构建并通过 GitHub Pages 发布。仓库 Settings → Pages 的 Source 需设为 **GitHub Actions**。

站点是纯静态的 Vite 构建，`base` 固定为 `/kegg-pathway-atlas/`。因为使用 hash 状态，不需要服务端重写规则。

## 项目结构

```text
data/open-pathway-crosswalk.json   人工审阅的 KEGG → WikiPathways 对应
data/zh-names.json                 人工维护的中文分类与通路显示名
data/                             快照与审阅说明
docs/source-selection.md          候选来源、许可与选型依据
scripts/build-data.ts             抓取来源、生成快照、下载 CC0 预览
scripts/validate-data.ts          快照与预览完整性校验
scripts/propose-crosswalk.ts      只读候选生成器
scripts/capture-pathway-preview.mjs  部署时为已核验的 ID 生成单张预览
src/generated/atlas.json          冻结并提交的页面数据
src/i18n.ts                       中英文界面文案与模板
src/lib/                          纯函数：搜索、hash 状态、层次、校验
src/ui/sunburst.ts                D3 层次图与缩放交互
src/main.ts                       页面状态、路由和可访问控件
src/style.css                     视觉与响应式布局
public/open-maps/                 WikiPathways CC0 SVG 预览
tests/unit/                       Vitest
tests/e2e/                        Playwright + axe
```

## 许可

站点代码由 Deepseek 以 [MIT](LICENSE) 发布。KEGG 与 WikiPathways 的内容各有自己的许可和归属，详见 [NOTICE.md](NOTICE.md)。发现映射错误、预览失效或无障碍问题，欢迎在 [Issues](https://github.com/DooYal/kegg-pathway-atlas/issues) 提出。

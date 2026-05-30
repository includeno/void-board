# TopoBoard 外部格式兼容与扩展需求文档

draw.io / diagrams.net 与 pencil.dev .pen 支持路线图

版本：v0.1 | 日期：2026-05-21 | 适用项目：ShadowArcanist/topoboard

本文档用于明确 TopoBoard 对外部图表格式的兼容目标、范围、阶段计划、实现方案、验收标准和风险控制。核心原则是：以 TopoBoard 原生 snapshot 作为唯一事实源，先做确定性高的 draw.io 互通能力，再对 pencil.dev .pen 做格式探测和有限兼容，避免一开始承诺不可控的全量双向无损转换。

| 项目 | 结论 |
| --- | --- |
| 总体策略 | 先抽离转换核心与校验层，再做 draw.io 导出/导入，随后做 .pen 格式探测与导入。 |
| draw.io | 优先级高。先做 TopoBoard → .drawio 导出，再做 .drawio → TopoBoard 有限导入。 |
| pencil.dev .pen | 优先级中。必须先拿真实 .pen 样例做格式探测；若为 JSON/zip+JSON，可做可编辑导入。 |
| 不做的事 | 短期不承诺完整 draw.io 兼容、不承诺 .pen 双向无损、不把 SVG 当作 draw.io 可编辑源格式。 |
| 交付形态 | Web UI 导入/导出、CLI 导入/导出、转换包、测试 fixtures、文档。 |

## 1. 背景与问题定义

TopoBoard 当前是一个浏览器端网络架构图编辑器，已经具备节点、边、分组、自定义 block、本地保存、导入/导出和图片导出等基础能力。现阶段需求是让 TopoBoard 从“独立 Web 画图工具”扩展为“可与外部图表生态和开发工作流互通的架构图平台”。

兼容 draw.io 的主要价值是连接 diagrams.net 生态和企业已有图表资产；兼容 pencil.dev .pen 的主要价值是连接 VS Code/设计到代码工作流，并为 AI/CLI/MCP 生成 diagram-as-code 提供入口。

### 1.1 现状依据

| 依据 | 对需求的含义 |
| --- | --- |
| TopoBoard snapshot 已含 version、nodes、edges、customBlocks、groups 等字段。 | 具备作为中间格式和转换目标的基础。 |
| TopoBoard 节点类型包括 infra、shape、text、step、tunnel、line、image、code；边为 labeled edge。 | 可以覆盖外部图表中的基础图形、文本、图片、连接线和网络组件。 |
| 当前导出 PNG/SVG 依赖浏览器 DOM 与 html-to-image。 | CLI/MCP 渲染需要独立 renderer 或 headless browser，不宜复用 UI 代码。 |
| draw.io 官方推荐 .drawio，且 .drawio 是 XML 文件；XML 可选择 compressed/uncompressed。 | draw.io 支持应走 XML 图模型，不应以 SVG 为可编辑互通格式。 |
| pencil.dev 定位为 “Design on canvas. Land in code.”。 | .pen 很可能是设计画布/代码生成相关格式，语义不一定等同网络拓扑，需要先探测。 |

## 2. 目标、非目标与成功标准

### 2.1 产品目标

- 让 TopoBoard 图可以导出为 .drawio 文件，并在 draw.io / diagrams.net 中正常打开和编辑。

- 让常见 .drawio 网络架构图可以导入 TopoBoard，并转成可编辑的 TopoBoard 原生节点和边。

- 识别 pencil.dev .pen 文件的真实结构，形成可维护的 .pen 导入策略。

- 为后续 CLI、MCP、VS Code 插件、自动生成架构图打下统一转换层基础。

- 建立外部格式转换的测试 fixtures、校验器、错误报告和降级策略。

### 2.2 技术目标

- 抽离 @topoboard/core：定义 snapshot schema、validator、normalizer、migration、图操作函数。

- 新增 @topoboard/convert-drawio：实现 draw.io 编码、解析、映射、元数据保留。

- 新增 @topoboard/convert-pen：先做格式探测，再实现 parser/importer。

- 新增 CLI 命令：topoboard import、topoboard export、topoboard validate。

- UI 只调用转换包，不直接承载格式解析逻辑。

### 2.3 非目标

- 短期不实现完整 draw.io stencil library 兼容。

- 短期不实现 draw.io 多页无损导入；MVP 只支持第一页或用户选择单页。

- 短期不保证任意 draw.io 文件均能高保真导入。

- 短期不承诺 .pen 导出，除非格式探测证明其结构稳定且开放。

- 不以 SVG/PNG 作为可编辑格式互通的主路径；SVG/PNG 仅作为展示/嵌入格式。

### 2.4 成功标准

| 维度 | MVP 成功标准 | 稳定版成功标准 |
| --- | --- | --- |
| draw.io 导出 | 导出的 .drawio 可被 diagrams.net 打开；节点、边、label、位置、尺寸基本正确。 | 保留 TopoBoard 元数据；支持颜色、线型、图片、分组；导出视觉与 TopoBoard 接近。 |
| draw.io 导入 | 可导入基础 vertex/edge/text/shape；edge source/target 正确。 | 支持常见网络组件启发式识别；未知对象有 fallback；错误报告清晰。 |
| .pen 支持 | 完成格式识别并给出支持深度判定；至少支持基础导入或明确不可行原因。 | 若格式可解析，支持文本、图形、图片、连接线、页面/分组导入。 |
| 核心能力 | 所有导入结果通过 TopoBoard schema 校验。 | 转换包有 fixtures 和快照测试；CLI 与 UI 共享同一转换逻辑。 |
| 用户体验 | 导入/导出失败时能说明原因。 | 支持预览、警告、转换报告和可恢复操作。 |

## 3. 用户场景与需求

### 3.1 用户角色

| 角色 | 典型诉求 | 对应能力 |
| --- | --- | --- |
| 架构师 | 已有 draw.io 架构图，希望迁移到 TopoBoard 做网络语义编辑。 | draw.io 导入、识别网络组件、保留布局。 |
| DevOps / SRE | 希望从 CLI 或自动化脚本生成图，再交给 draw.io 或 TopoBoard 编辑。 | TopoBoard → draw.io、CLI export/import、schema validate。 |
| 开发者 | 希望在 VS Code 工作区中维护可版本化图文件。 | .pen 导入、TopoBoard JSON/YAML、CLI。 |
| AI agent / MCP 用户 | 希望通过自然语言生成或修改架构图。 | 统一 core、格式转换、可被 MCP 调用的转换 API。 |
| 团队协作用户 | 希望把 TopoBoard 产物交给不使用 TopoBoard 的同事。 | .drawio 导出、SVG/PNG 展示导出。 |

### 3.2 核心用户故事

1. 作为 TopoBoard 用户，我希望把当前图导出成 .drawio，这样同事可以用 diagrams.net 打开继续编辑。

1. 作为架构师，我希望导入现有 .drawio 文件，TopoBoard 自动生成可编辑的节点和连线，而不是只导入一张图片。

1. 作为 DevOps 工程师，我希望用命令行把 .topoboard.json 转成 .drawio 或把 .drawio 转成 .topoboard.json，便于在 CI 中自动处理。

1. 作为开发者，我希望导入 pencil.dev .pen 文件，尽量恢复其中的文本、形状、图片和连线。

1. 作为维护者，我希望每次导入外部格式时都能看到转换报告，知道哪些对象被完整转换、哪些对象被降级。

## 4. 总体设计原则

- 原生优先：TopoBoard snapshot 是唯一事实源，外部格式均转换为 snapshot 或由 snapshot 导出。

- 转换层独立：格式解析和序列化必须在 packages 中完成，UI 只负责触发、展示和错误反馈。

- 有限兼容：外部格式比 TopoBoard 更泛化时，允许有损导入，但必须生成转换报告。

- 元数据保留：导出 draw.io 时写入 TopoBoard metadata，支持 TopoBoard → draw.io → TopoBoard 的高恢复度。

- 严格校验：所有外部输入都必须经过 schema 校验、ID 规范化、source/target 检查和安全过滤。

- 分阶段交付：先做确定性高的能力，再做高保真和 round-trip。

## 5. 分阶段路线图

| 阶段 | 名称 | 目标 | 主要产物 | 预计工作量 |
| --- | --- | --- | --- | --- |
| Phase 0 | 核心抽离与校验基础 | 建立转换能力的底座。 | @topoboard/core、schema、validator、fixtures。 | 1–2 周 |
| Phase 1 | TopoBoard → draw.io 导出 MVP | 让 TopoBoard 图可导出为可打开的 .drawio。 | @topoboard/convert-drawio export、CLI/UI 导出。 | 1 周 |
| Phase 2 | draw.io → TopoBoard 导入 MVP | 导入基础 draw.io 图形为 TopoBoard 可编辑对象。 | drawio parser、mapper、转换报告。 | 2–3 周 |
| Phase 3 | draw.io 稳定化与 round-trip metadata | 提高恢复度和兼容性。 | TopoBoard metadata、更多 style 映射、回归测试。 | 2–4 周 |
| Phase 4 | .pen 格式探测 | 确认 .pen 的真实结构与可支持深度。 | 格式分析报告、样本 fixtures、支持决策。 | 0.5–3 天 |
| Phase 5 | .pen → TopoBoard 导入 MVP | 按格式探测结果实现可编辑导入。 | @topoboard/convert-pen import、CLI/UI 导入。 | 1–4 周 |
| Phase 6 | CLI/MCP/高级集成 | 把转换能力接入自动化和 AI 工具链。 | CLI 完整命令、MCP tools、文档。 | 2–6 周 |

## 6. Phase 0：核心抽离与校验基础

为什么要先做：如果直接在 React 组件或 Toolbar 中写 draw.io/.pen 解析，会导致 UI、存储、转换逻辑耦合，后续 CLI、MCP、测试都会困难。Phase 0 的目标是建立稳定的转换中间层。

### 6.1 范围

- 定义 TopoBoardSnapshot schema：version、nodes、edges、groups、customBlocks、settings。

- 实现 validateSnapshot：校验 ID 唯一性、edge source/target 存在、group 引用合法、位置和尺寸为有限数值。

- 实现 normalizeSnapshot：补默认值、修复缺失 style、统一 edge type、去除无效 selected/temporary UI 状态。

- 实现 migration：为未来 version 2 做准备。

- 整理 block registry 映射表：server/database/proxy/firewall/loadbalancer/container/service-provider。

### 6.2 推荐目录结构

packages/ core/ src/ schema.ts types.ts validate.ts normalize.ts migrate.ts operations.ts registry-map.ts convert-drawio/ convert-pen/ cli/ apps/ web/

### 6.3 验收标准

- 现有 TopoBoard JSON 文件可通过新 validator。

- validator 能拦截重复 ID、断边、非法坐标、非法 group parent。

- Web UI 的导入逻辑改为调用 core validator，而不是只做数组存在性检查。

- 核心包不依赖 React、DOM、window、IndexedDB。

## 7. Phase 1：TopoBoard → draw.io 导出 MVP

为什么先做导出：TopoBoard 的图模型是受控的，导出 draw.io 比导入任意 draw.io 简单，且能立即满足“把 TopoBoard 图交给外部同事编辑”的需求。

### 7.1 功能需求

| 编号 | 需求 | 优先级 | 说明 |
| --- | --- | --- | --- |
| D-EXP-001 | 支持导出 .drawio XML 文件 | P0 | 导出文件可被 app.diagrams.net 或 draw.io Desktop 打开。 |
| D-EXP-002 | 导出 infra node | P0 | server、database、proxy、firewall 等映射为 draw.io vertex。 |
| D-EXP-003 | 导出 shape/text/image node | P0 | 矩形、圆形、文本、图片基本保留。 |
| D-EXP-004 | 导出 edge 与 edge label | P0 | source/target 正确，label 可见。 |
| D-EXP-005 | 保留位置和尺寸 | P0 | x/y/width/height 映射到 mxGeometry。 |
| D-EXP-006 | 基础样式映射 | P1 | fillColor、strokeColor、rounded、dashed、fontColor。 |
| D-EXP-007 | 写入 TopoBoard metadata | P1 | 用于后续 round-trip。 |
| D-EXP-008 | 导出转换报告 | P1 | 说明导出对象数量、降级对象和 warning。 |

### 7.2 技术实现

- 实现 topoboardToDrawio(snapshot, options): string。

- 生成 mxfile / diagram / mxGraphModel / root / mxCell 结构。

- 为每个 TopoBoard node 生成 vertex mxCell，为 edge 生成 edge mxCell。

- 基础 style 通过 style-map.ts 统一生成，避免散落拼接字符串。

- ID 使用原 TopoBoard ID，但需 XML escape 并避免与 draw.io root cell 冲突。

- metadata 可写入自定义属性或 value 包装 object，至少保留 topoboardType、topoboardBlockId、topoboardDataVersion。

topoboardToDrawio(snapshot, { pageName: 'Page-1', preserveTopoBoardMetadata: true, uncompressed: true, }) => string

### 7.3 验收用例

| 用例 | 输入 | 期望 |
| --- | --- | --- |
| 基础网络图 | server -> database | draw.io 可打开，两个节点和一条连线位置正确。 |
| 多类型节点 | infra + shape + text + image | 对应对象可见，label 不丢失。 |
| 边样式 | solid/dashed/dotted edge | draw.io 中呈现相近线型。 |
| 颜色 | 自定义节点/边颜色 | fill/stroke/font 颜色尽量保留。 |
| 异常图 | 无节点/断边 | 导出前 validator 报错或自动跳过并给 warning。 |

## 8. Phase 2：draw.io → TopoBoard 导入 MVP

为什么做有限导入：draw.io 是通用图表工具，表达能力远大于 TopoBoard。MVP 应导入常见网络图的核心结构，而不是承诺任意 draw.io 文件无损转换。

### 8.1 功能需求

| 编号 | 需求 | 优先级 | 说明 |
| --- | --- | --- | --- |
| D-IMP-001 | 解析 .drawio XML | P0 | 支持 uncompressed XML；compressed 可后置。 |
| D-IMP-002 | 导入 vertex 为 TopoBoard node | P0 | 根据 style/shape/value 做类型推断。 |
| D-IMP-003 | 导入 edge 为 LabeledEdge | P0 | source/target 正确，label 保留。 |
| D-IMP-004 | 导入 geometry | P0 | x/y/width/height 映射到 node.position 和 style。 |
| D-IMP-005 | 导入 text | P0 | 纯文本或 text style 映射为 text node。 |
| D-IMP-006 | 导入基础颜色/线型 | P1 | 映射 fillColor、strokeColor、dashed。 |
| D-IMP-007 | 识别常见网络组件 | P1 | database/cloud/server/firewall/proxy/load balancer。 |
| D-IMP-008 | 多页处理 | P1 | MVP 选择第一页；稳定版允许用户选择页面。 |
| D-IMP-009 | 转换报告 | P0 | 列出 unsupported cells、fallback cells、warnings。 |

### 8.2 类型推断策略

| draw.io 特征 | TopoBoard 映射 | 备注 |
| --- | --- | --- |
| shape=ellipse | shape node: circle | 如果无 source/target 且为 vertex。 |
| rounded=1 或 rectangle | shape node: rectangle | 普通矩形默认 shape。 |
| text/html label 且无边框 | text node | 清理 HTML，保留纯文本。 |
| style 或 value 包含 database/db/postgres/mysql | infra node: database | 启发式，可配置。 |
| value 包含 firewall/waf | infra node: firewall | 启发式，可配置。 |
| value 包含 proxy/nginx/gateway | infra node: proxy/loadbalancer | 按关键词优先级。 |
| edge=1 且 source/target 存在 | labeled edge | 若缺 source/target，降级为 line node 或忽略。 |
| image=... | image node | 仅支持可访问 data URI 或资源 URL；远程 URL需安全策略。 |

### 8.3 降级策略

- 未知 vertex：转成 generic shape node，并在 data 中保留 rawDrawioStyle。

- 复杂 HTML label：剥离危险标签，保留纯文本；原始 HTML 作为 metadata 可选保留。

- 复杂 edge routing：忽略 waypoint，仅保留 source/target；稳定版再支持 waypoints。

- 多页文件：默认导入第一页；转换报告提示还有其他页面。

- 无法解析对象：不阻断整体导入，记录到 unsupported 列表。

### 8.4 验收标准

- 导入 10 个手工制作的 draw.io fixture 后，节点数和边数与预期一致。

- 导入结果通过 TopoBoard validator。

- 常见 label、颜色、位置、尺寸保留。

- 无法识别对象被记录，不静默丢失。

- 导入后用户可在 TopoBoard 中继续编辑、保存、再次导出。

## 9. Phase 3：draw.io 稳定化与 round-trip metadata

为什么做 metadata：如果用户从 TopoBoard 导出 .drawio，再从 .drawio 导回 TopoBoard，普通 draw.io XML 只能提供视觉对象，很难恢复 TopoBoard 的 infra/code/tunnel/step 等语义。因此需要在导出时写入 TopoBoard 元数据。

### 9.1 功能需求

- 导出的 draw.io cell 保存 topoboardType、topoboardNodeData、topoboardEdgeData、topoboardGroupId。

- 导入时优先读取 TopoBoard metadata；没有 metadata 时再启发式推断。

- 支持 compressed draw.io XML 解压解析。

- 支持 basic group/container 映射。

- 支持图片节点和 custom icon 的安全处理。

- 建立 round-trip regression fixtures。

### 9.2 验收标准

| 指标 | 目标 |
| --- | --- |
| TopoBoard → draw.io → TopoBoard 节点恢复率 | 核心节点类型恢复率 ≥ 95%。 |
| 边恢复率 | source/target/label 恢复率 ≥ 98%。 |
| 布局偏差 | 节点 x/y/width/height 偏差 ≤ 2 px。 |
| 未知对象处理 | 无静默丢失；均在转换报告中出现。 |

## 10. Phase 4：pencil.dev .pen 格式探测

为什么必须先探测：pencil.dev 页面定位为设计画布到代码工具，但公开可检索信息不足以确认 .pen 文件是否为 JSON、zip、SQLite、protobuf、二进制或私有协议。因此 .pen 支持不能直接进入实现，必须先用真实样本做技术 spike。

### 10.1 样本要求

| 样本 | 内容 | 目的 |
| --- | --- | --- |
| empty.pen | 空白画布 | 识别文件头、版本、基础结构。 |
| basic.pen | 矩形 + 文本 | 识别 shape/text 数据结构。 |
| connector.pen | 两个对象 + 连接线 | 识别 edge/connector 表达方式。 |
| image.pen | 图片对象 | 识别资源存储方式。 |
| component.pen | 组件/代码绑定对象 | 识别是否存在 design-to-code 特有结构。 |

### 10.2 探测步骤

file sample.pen xxd -l 128 sample.pen unzip -l sample.pen python -m json.tool sample.pen strings sample.pen | head -n 50 sqlite3 sample.pen '.tables' # 仅当疑似 SQLite

- 判断文件类型：纯文本/JSON、zip+JSON、SQLite、protobuf/msgpack、私有二进制。

- 识别对象模型：page、node、shape、text、image、connector、component、style。

- 识别资源模型：图片、字体、代码片段是否嵌入或外链。

- 识别版本字段和 schema 演进机制。

- 评估导出可行性：是否能生成可被 Pencil 打开的 .pen。

### 10.3 决策输出

| 探测结果 | 后续动作 |
| --- | --- |
| JSON 或 zip+JSON，结构清晰 | 进入 Phase 5，做 .pen → TopoBoard 可编辑导入。 |
| SQLite 或 msgpack/protobuf，结构可逆向 | 评估是否值得投入 3–6 周实现 parser。 |
| 私有二进制/加密/强绑定云端 | 只做展示级导入或暂不支持。 |
| 存在官方 CLI/API 可导出 SVG/JSON | 优先调用官方导出，再转 TopoBoard。 |

## 11. Phase 5：.pen → TopoBoard 导入 MVP

此阶段仅在 Phase 4 证明 .pen 可解析后执行。目标是把 .pen 中常见设计对象转换为 TopoBoard 可编辑对象，而不是完整复刻 Pencil 的设计/代码能力。

### 11.1 功能需求

| 编号 | 需求 | 优先级 | 说明 |
| --- | --- | --- | --- |
| P-IMP-001 | 解析 .pen 文件 | P0 | 根据 Phase 4 确定 parser。 |
| P-IMP-002 | 导入页面/画布 | P0 | 单页导入；多页可选择页面或生成多个 snapshot。 |
| P-IMP-003 | 导入文本 | P0 | 映射为 text node。 |
| P-IMP-004 | 导入矩形/圆形/基础形状 | P0 | 映射为 shape node。 |
| P-IMP-005 | 导入图片 | P1 | 映射为 image node，处理资源引用。 |
| P-IMP-006 | 导入连接线 | P1 | 若有 source/target，映射为 edge；否则映射为 line node。 |
| P-IMP-007 | 导入组件 | P2 | 尝试映射为 custom block 或 generic infra。 |
| P-IMP-008 | 转换报告 | P0 | 列出 unsupported design/code features。 |

### 11.2 语义映射

| .pen 对象 | TopoBoard 对象 | 说明 |
| --- | --- | --- |
| frame / artboard / page | group 或 canvas metadata | 不扩展 pages 前，只导入一个页面。 |
| rectangle / ellipse | shape node | 保留位置、尺寸、颜色。 |
| text | text node | 保留文本、字号、颜色，复杂富文本降级。 |
| image | image node | data URI 或资源文件映射。 |
| connector / arrow | edge 或 line node | 有端点引用则 edge，否则 line。 |
| component / instance | custom block 或 infra node | 若无网络语义则 generic block。 |
| code binding / interaction | metadata 或忽略 | TopoBoard 不承担设计到代码执行能力。 |

## 12. Phase 6：CLI、MCP 与高级集成

为什么需要：外部格式支持不应仅存在于 Web UI。CLI 能把转换纳入 CI/CD、Git、文档生成；MCP 能让 AI agent 生成和修改图；未来 VS Code 插件可复用同一转换层。

### 12.1 CLI 命令

```text
topoboard validate arch.topoboard.json
topoboard export arch.topoboard.json --format drawio -o arch.drawio
topoboard import arch.drawio -o arch.topoboard.json
topoboard inspect sample.pen
topoboard import sample.pen -o sample.topoboard.json
topoboard export arch.topoboard.json --format svg -o arch.svg
```

### 12.2 MCP 工具

| Tool | 用途 |
| --- | --- |
| convert_topoboard_to_drawio | 把 TopoBoard snapshot 转成 .drawio XML。 |
| convert_drawio_to_topoboard | 把 .drawio 转成 TopoBoard snapshot。 |
| inspect_pen_file | 分析 .pen 文件结构并返回支持深度。 |
| convert_pen_to_topoboard | 把 .pen 转成 TopoBoard snapshot。 |
| validate_topoboard_snapshot | 校验和规范化 snapshot。 |
| generate_conversion_report | 输出转换摘要、warning 和 unsupported objects。 |

## 13. 详细技术架构

### 13.1 数据流

```text
External File (.drawio/.pen)
  -> parser
  -> external AST
  -> mapper
  -> TopoBoardSnapshot
  -> validate/normalize/migrate
  -> Web UI / CLI / MCP / renderer

TopoBoardSnapshot
  -> validate/normalize
  -> external serializer
  -> .drawio / .pen / svg / png
```

### 13.2 包职责

| 包 | 职责 | 不得包含 |
| --- | --- | --- |
| @topoboard/core | schema、types、validator、normalizer、migration、图操作。 | React、DOM、IndexedDB。 |
| @topoboard/convert-drawio | draw.io parser、serializer、mapper、style map。 | Web UI 状态逻辑。 |
| @topoboard/convert-pen | .pen inspect、parser、mapper。 | 对未知私有格式的硬编码假设。 |
| @topoboard/cli | 文件读写、命令参数、调用转换包。 | 业务转换逻辑。 |
| apps/web | 上传、下载、进度、错误展示、导入预览。 | 格式解析细节。 |

### 13.3 转换报告结构

```text
type ConversionReport = { sourceFormat: 'drawio' | 'pen' | 'topoboard'; targetFormat: 'topoboard' | 'drawio' | 'pen'; converted: { nodes: number; edges: number; groups: number }; warnings: Array<{ code: string; message: string; objectId?: string }>; unsupported: Array<{ objectId: string; reason: string; fallback?: string }>; lossiness: 'none' | 'low' | 'medium' | 'high'; };
```

## 14. 安全与稳定性要求

- XML 解析必须禁用外部实体，避免 XXE。

- HTML label 需要清理，禁止脚本、事件属性和危险 URL。

- 远程图片 URL 默认不主动拉取；若需要拉取，必须经过用户确认和大小限制。

- 导入文件大小设置限制，例如 MVP 默认 10 MB，超过提示用户。

- 导入结果必须通过 validator，失败不得写入当前工作区。

- UI 导入前应创建 undo/backup checkpoint，支持撤销。

- 转换过程必须给出 warning，而不是静默丢弃对象。

## 15. 测试计划

### 15.1 Fixtures

| 类型 | 样例 |
| --- | --- |
| TopoBoard 原生 | basic-network、all-node-types、custom-blocks、groups、edge-styles、image-node。 |
| draw.io | basic-xml、compressed-xml、multi-page、text-html、network-icons、unknown-shapes、broken-edge。 |
| .pen | empty、basic-shape-text、connector、image、component。 |

### 15.2 测试类型

- 单元测试：style map、geometry map、ID map、HTML sanitize。

- 快照测试：固定输入生成固定 .drawio XML 或 TopoBoard JSON。

- round-trip 测试：TopoBoard → draw.io → TopoBoard 对比节点/边/位置/语义。

- 错误测试：损坏 XML、断边、重复 ID、未知 shape、大文件。

- UI 测试：导入/导出入口、错误弹窗、转换报告。

- CLI 测试：命令返回码、输出文件、stderr warning。

## 16. 里程碑与排期建议

| 周次 | 目标 | 交付物 |
| --- | --- | --- |
| 第 1 周 | Phase 0 基础 core 与 validator | @topoboard/core、schema、基础测试。 |
| 第 2 周 | Phase 1 draw.io 导出 MVP | 导出 .drawio、CLI export、Web UI export。 |
| 第 3–4 周 | Phase 2 draw.io 导入 MVP | draw.io parser/importer、转换报告、fixtures。 |
| 第 5 周 | Phase 3 稳定化 | metadata、compressed XML、更多 style/group 支持。 |
| 第 6 周 | Phase 4 .pen spike | .pen 格式分析报告、支持决策。 |
| 第 7–8 周 | Phase 5 .pen 导入 MVP | 视格式探测结果交付 parser/importer。 |
| 第 9 周+ | Phase 6 自动化集成 | CLI 完整化、MCP tools、文档和示例。 |

## 17. 工作量评估

| 模块 | MVP 工作量 | 稳定版工作量 | 风险 |
| --- | --- | --- | --- |
| @topoboard/core 抽离与校验 | 1–2 周 | 2–4 周 | 中：需要重构现有 store 依赖。 |
| TopoBoard → draw.io | 3–7 天 | 1–2 周 | 低：输入模型受控。 |
| draw.io → TopoBoard | 1–3 周 | 4–8 周 | 中高：draw.io 泛化程度高。 |
| draw.io round-trip | 2–4 周 | 6–12 周 | 高：需 metadata、未知对象保留。 |
| .pen 格式探测 | 0.5–3 天 | 持续跟踪 | 中：取决于公开格式程度。 |
| .pen → TopoBoard | 1–4 周 | 3–8 周 | 高：取决于文件结构。 |
| TopoBoard → .pen | 2–5 周 | 6–10 周+ | 高：不建议短期承诺。 |
| CLI/MCP | 1–3 周 | 3–6 周 | 中：依赖核心包成熟度。 |

## 18. 风险与缓解措施

| 风险 | 影响 | 缓解 |
| --- | --- | --- |
| draw.io 文件过于复杂，导入不完整 | 用户期望落差 | 明确有限导入范围；提供转换报告和 fallback。 |
| draw.io compressed XML 处理复杂 | 导入失败 | MVP 先支持 uncompressed；Phase 3 支持解压。 |
| SVG 被误认为可编辑互通格式 | 实现方向错误 | 明确 draw.io 走 XML，SVG/PNG 仅展示导出。 |
| .pen 格式不公开或变化频繁 | 实现不可维护 | 先做格式 spike；只在结构稳定时实现导入。 |
| 外部输入带来安全风险 | XSS/XXE/资源滥用 | 禁用外部实体、清理 HTML、限制文件大小和远程资源。 |
| 核心抽离影响现有 UI | 回归 bug | 分包渐进迁移；保持 useFlowStore 对外接口不变。 |
| 高保真 round-trip 成本超预期 | 延期 | 将 round-trip metadata 作为独立阶段，不阻塞 MVP。 |

## 19. 决策建议

- 立即启动 Phase 0 和 Phase 1：这两步确定性最高，能最快产生用户价值。

- draw.io 导入只承诺“常见网络架构图可编辑导入”，不承诺“任意 draw.io 无损导入”。

- .pen 先做格式探测，不在未确认格式前写入排期承诺。

- 所有导入/导出能力都应先出 CLI，再接 UI；这样测试和自动化更稳。

- 长期将转换能力开放给 MCP，成为 AI 生成和修改架构图的基础。

## 20. 附录：资料依据

以下依据用于制定需求范围和阶段策略：

- TopoBoard README：项目定位为浏览器端网络架构图编辑器，支持拖拽、连线、Inspector、自定义 blocks、导出图片、本地 IndexedDB 保存。

- TopoBoard storage.ts：FlowSnapshot 包含 version、nodes、edges、customBlocks、groups 等字段。

- TopoBoard flow-store.ts：定义 infra、shape、text、step、tunnel、line、image、code 节点及 labeled edge。

- draw.io 官方文档：默认推荐保存格式为 .drawio；.drawio 是 XML 文件；XML 导出可选择 compressed/uncompressed 和 all pages。

- draw.io README：draw.io 是 diagramming/whiteboarding 应用，不是 SVG editor，SVG export 主要用于嵌入而非作为编辑源。

- pencil.dev 官网标题：Design on canvas. Land in code；说明 .pen 相关能力更可能偏设计画布和代码生成工作流。

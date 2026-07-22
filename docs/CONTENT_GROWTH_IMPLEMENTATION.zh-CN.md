# 技术博客增长与订阅系统实施路线 v1

状态：内容与发现层开发中；邮件发送层未启用。

## 1. 目标与边界

目标闭环：

`Capture -> Publish -> Organize -> Index -> Distribute -> Subscribe -> Notify -> Measure -> Maintain`

实施时保持以下边界：

- Notion 继续作为编辑源，个人网站作为公开 canonical。
- 不改变现有文章 URL、`Type=Post/Page` 或中英文同步关系。
- 第一轮只改默认 `simple` 主题；共享数据层允许其他主题以后接入。
- 新字段缺失时必须回退到旧行为，不能让旧文章构建失败。
- AI 只创建草稿、review 和维护建议，不自动发布或重写正文。
- preview deployment、失败构建和文字微调不能触发通知。

## 2. 当前实现

### Phase 0：写作与编辑安全

- `scripts/editorial/WRITING_STANDARD.md` 定义内容类型、voice、证据与发布检查。
- Notion 草稿经 intake、formalize、diff 后，只能创建新的 sibling Draft。
- stale source、本地草稿漂移、未知块、受保护技术区域变化、无来源外链会阻止创建。
- create lock 与回读验证防止重复页面和静默内容丢失。

### Phase 1：内容模型

Notion 的中英文数据库共享以下可选字段：

| 字段                  | 安全默认值        | 用途                                                                    |
| --------------------- | ----------------- | ----------------------------------------------------------------------- |
| `ContentType`         | Post -> `Article` | Article、Guide、Note、Research、Postmortem、Project、Changelog、Opinion |
| `Series`              | 空                | 连续阅读顺序                                                            |
| `Featured`            | `false`           | 首页 Start Here；旧 `Recommend/推荐` 标签继续作为回退                   |
| `Evergreen`           | `false`           | 周期复测候选                                                            |
| `LastVerified`        | 空                | 实际复测日期                                                            |
| `TechVersions`        | 空                | 版本与环境边界                                                          |
| `NotificationPolicy`  | `Off`             | Off、Digest、Immediate                                                  |
| `UpdateType`          | `Minor`           | Minor、Major、Correction、Security                                      |
| `NotificationVersion` | `0`               | 通知幂等版本                                                            |
| `NotifyAt`            | 空                | 计划发送时间                                                            |
| `RelatedProjects`     | 空                | 项目 ID、slug 或标题列表                                                |
| `NoIndex`             | `false`           | 页面级索引排除                                                          |
| `RedirectFrom`        | 空                | 旧路径记录；重定向仍需部署层支持                                        |

内容 selectors 统一生成 Featured、Latest Articles、Notes、Projects、Topic Hub 和 Evergreen review 候选，页面不再各自重复判断字段。

### Phase 2：阅读入口

`simple` 首页按以下顺序组织，并在数据为空时隐藏对应分区：

1. Identity
2. Start Here
3. Topic Hubs
4. Latest Articles
5. Latest Notes
6. Projects & Tools
7. Subscribe
8. About Preview

新增 `/notes` 与 `/projects` 聚合页；`/category/[category]` 在 `simple` 主题下升级为 Topic Hub。完整时间流继续保留在 `/archive`。

### Phase 3：索引与 Feed

- 统一 absolute URL 与 canonical builder。
- Search、404、确认/偏好/退订页面默认 noindex；`NoIndex` 覆盖单篇内容。
- 文章使用 `BlogPosting`，首页使用 `WebSite`，Topic/Notes/Projects 使用 `CollectionPage`，About 使用 `ProfilePage` 与 `Person`。
- 页面声明 RSS、Atom 与 JSON Feed；构建时生成 Notes 和 Category Feed。
- sitemap 只收 canonical、可索引的站内页面，排除 search、feed、外链与 `NoIndex` 内容。
- Vercel 由 `/sitemap.xml` 动态读取各语言数据；`yarn export` 会在构建后复用同一规则写入 `out/sitemap.xml`，避免静态导出退回通用 route manifest。

## 3. Newsletter 决策门

当前 `/api/subscribe` 只是旧的 Mailchimp 代理，不具备完整 double opt-in、偏好、审计和幂等发送能力，因此不能视为 MVP。

推荐生产组合：

- Vercel Next.js Serverless Functions，不能使用 `EXPORT=true`。
- Supabase Postgres 保存 `Subscriber`、`Preference`、`ContentState`、`ContentEvent`、`DeliveryLog`、`DigestIssue`、`EditorialTask`。
- Resend 或 Postmark 发送确认、Welcome、Preferences 和 Unsubscribe 邮件。
- Digest 可以继续通过同一 provider，或在数据模型稳定后接 Mailchimp campaign。

启用前必须确定：

1. `SUPABASE_URL` 与 server-only service role key。
2. 邮件 provider、验证域名与发件地址。
3. 隐私说明、数据保留周期和退订行为。
4. Vercel production cron 的时区、重试和任务密钥。

在这些条件满足前，站点只公开 RSS/Atom/JSON Feed，不展示会误导用户的邮件订阅表单。

## 4. 后续阶段

### Phase 4：Double Opt-in MVP

- pending -> confirmed -> active -> unsubscribed 状态机。
- hash 后的一次性 token、过期时间、通用响应、honeypot 与限流。
- Topic、ContentType、frequency、locale 偏好页。
- 无需登录的退订与偏好管理。

### Phase 5：事件与 Digest

- 内容同步只产生 `ContentEvent`，发送失败不影响博客部署。
- 幂等键：`subscriberId + contentId + notificationVersion + channel`。
- Note 默认 Weekly Digest；Major、Correction、Security 按策略处理。
- preview、失败构建、`Minor` 更新与 `NotificationPolicy=Off` 不发送。

### Phase 6：主动维护

- 每周 broken link 与 build health。
- 每月 search opportunity review。
- 每季度 Evergreen 与 TechVersions review。
- GitHub release、重要 PR/issue、版本升级只创建 `EditorialTask`，不自动改文或发布。

## 5. 发布顺序

1. 内容字段和 selectors 暗发布。
2. `simple` 首页、Topic Hub、Notes、Projects 上线。
3. canonical、robots、JSON-LD、Feed 与 sitemap 验证后上线。
4. Newsletter 只允许内部测试地址。
5. 人工审核前两期 Weekly Digest。
6. 最后才启用 cron 和 Immediate 通知。

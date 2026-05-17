页面渲染已按 Phase 3 拆分到本目录：
- Dashboard
- Lead Inbox
- Lead Review
- Mail Accounts
- Automation Agents
- Automation Tasks
- Matched Emails
- AI Draft Review
- Follow-up Tasks
- HubSpot Sync Queue
- Activity Timeline
- Settings / Rules

每个页面模块只负责渲染自己的区域，并从 `automationHubStore` 读取 mock 数据。

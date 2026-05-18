import type { ActivityTimelineItem, EmailMessage, MailFetchLog } from "../types/domain";

export const gmailReadOnlyEmailMessages: EmailMessage[] = [
  {
    "id": "gmail-readonly-19e31573e4d1cb63",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19e2c688c4ac3afd",
    "provider_message_id": "gmail-19e31573e4d1cb63",
    "direction": "inbound",
    "from_email": "wendy.brandt@eailv.cn",
    "to_emails": [
      "jason.wang@cyberskin.com"
    ],
    "subject": "Re: 加拿大代理商协议- 结算和支付事项",
    "body_preview": "Hi Jason, 参照代理商协议，和代理商的结算方式中有两个价格， 1. 基础价 按照基础价 （EXW价，不含运费和税费）计，作为甲方的销售价，和代理商进行结算。 2、实际销售价格: 乙方应当按照甲方提供的基础价和甲方一起商定相应的的实际销售价格销售产品。 基础价就是代理商价，也是爱侣和代理商间的结算基准 实际的销售价- 客户订单上的价格 例如： 已经和工厂下单的TW的订单，客户订单上的销售单价是",
    "matched_lead_id": null,
    "risk_level": "low",
    "risk_flags": [],
    "human_approval_required": false,
    "sync_status": "mock_imported",
    "received_at": "2026-05-16T15:10:42.000Z"
  },
  {
    "id": "gmail-readonly-19e2d71732b16ab6",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19e2d71732b16ab6",
    "provider_message_id": "gmail-19e2d71732b16ab6",
    "direction": "inbound",
    "from_email": "no-reply@opus.pro",
    "to_emails": [
      "jason.wang@cyberskin.com"
    ],
    "subject": "Your free forever plan is activated!",
    "body_preview": "Your account has been switched to free plan, which will give you 60 minutes per month‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌ ‌",
    "matched_lead_id": null,
    "risk_level": "low",
    "risk_flags": [],
    "human_approval_required": false,
    "sync_status": "mock_imported",
    "received_at": "2026-05-15T21:01:08.000Z"
  },
  {
    "id": "gmail-readonly-19e2cf065a929f91",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19e19637922358da",
    "provider_message_id": "gmail-19e2cf065a929f91",
    "direction": "inbound",
    "from_email": "jason.wang@cyberskin.com",
    "to_emails": [
      "roberto@hotme.ca"
    ],
    "subject": "Re: TW order hotme.ca",
    "body_preview": "Hi Roberto, I already update the price and new Odin Price list for you On Wed, May 13, 2026 at 2:20 PM Jason Wang &lt;jason.wang@cyberskin.com&gt; wrote: Sure, no problem. Roberto Hotme &lt;roberto@",
    "matched_lead_id": null,
    "risk_level": "high",
    "risk_flags": [
      "price"
    ],
    "human_approval_required": true,
    "sync_status": "needs_review",
    "received_at": "2026-05-15T18:40:10.000Z"
  },
  {
    "id": "gmail-readonly-19e2cd406b00229b",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19e2cd406b00229b",
    "provider_message_id": "gmail-19e2cd406b00229b",
    "direction": "inbound",
    "from_email": "email@email.caesars-marketing.com",
    "to_emails": [
      "JASON.WANG@cyberskin.com"
    ],
    "subject": "Introducing OMNIA Dayclub—Where Daytime Reigns",
    "body_preview": "Discover what&#39;s new this summer in Las Vegas. Omnia Dayclub is Now Open Get ready to party all summer long at Omnia Dayclub. Immerse yourself in a striking open air setting where luxury cabanas,",
    "matched_lead_id": null,
    "risk_level": "low",
    "risk_flags": [],
    "human_approval_required": false,
    "sync_status": "mock_imported",
    "received_at": "2026-05-15T18:09:11.000Z"
  },
  {
    "id": "gmail-readonly-19e2c9a11957e005",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19e2c688c4ac3afd",
    "provider_message_id": "gmail-19e2c9a11957e005",
    "direction": "inbound",
    "from_email": "jason.wang@cyberskin.com",
    "to_emails": [
      "wendy.brandt@eailv.cn"
    ],
    "subject": "Re: 加拿大代理商协议- 结算和支付事项",
    "body_preview": "2） 2026年5月1日起（包括当天）达成的销售的代理商差价结算和支付 对应的代理商差价结算，按代理商协议中的结算方式结算。 在货物交付给客户并应收款全部收回的情况下，对应的支付需要在我（爱侣业务代表）在和你（代理商）的结算清单上签字同意后，才能安排支付。（特殊情况下，视情况，通过爱侣公司审批流程提交申请，审批同意后安排） wendy这个问题我没有理解清楚，我举例说一下，例如，warriors，我卖",
    "matched_lead_id": null,
    "risk_level": "low",
    "risk_flags": [],
    "human_approval_required": false,
    "sync_status": "mock_imported",
    "received_at": "2026-05-15T17:05:54.000Z"
  },
  {
    "id": "gmail-readonly-19e2c688c4ac3afd",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19e2c688c4ac3afd",
    "provider_message_id": "gmail-19e2c688c4ac3afd",
    "direction": "inbound",
    "from_email": "wendy.brandt@eailv.cn",
    "to_emails": [
      "jason.wang@cyberskin.com"
    ],
    "subject": "加拿大代理商协议- 结算和支付事项",
    "body_preview": "Hi Jason, 就2026年5月1日起按照代理商协议中的相关的固定费用的支付和销售对应的代理商差价结算和支付，特邮件说明。 1） 每个月固定支付的美金3500，为期8个月 请你安排以你公司为抬头每个月开INVOICE 给香港爱侣公司，费用项目可以是劳务服务费或佣金服务费。INVOICE date 请以每个月26号。 2） 2026年5月1日起（包括当天）达成的销售的代理商差价结算和支付 对应的",
    "matched_lead_id": null,
    "risk_level": "low",
    "risk_flags": [],
    "human_approval_required": false,
    "sync_status": "mock_imported",
    "received_at": "2026-05-15T16:11:04.000Z"
  },
  {
    "id": "gmail-readonly-19e2c0b571369b68",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19e27252fe0d005d",
    "provider_message_id": "gmail-19e2c0b571369b68",
    "direction": "inbound",
    "from_email": "wendy@cyberskin.com",
    "to_emails": [
      "jason.wang@cyberskin.com"
    ],
    "subject": "Re: 关于客户收缴欠款的事情，邮件跟进",
    "body_preview": "Hi Jason, 谢谢告知关于客户欠款收缴的行程。 就你最后的那几话， 觉得有必要说明一下，切割清楚代理商差价盈利模式，和之前的按销售提成模式，这两个不同的方式间的时间分割点： - 2026年5月1号前，达成的销售，还没有结算的销售提成，要结算给你的。 - 2026年5月1号（包括当天）后，达成的销售，按照代理商协议操作 我也会和财务部说明一下的。 dilido 的代理商价，我之前说要提供给你的。",
    "matched_lead_id": null,
    "risk_level": "low",
    "risk_flags": [],
    "human_approval_required": false,
    "sync_status": "mock_imported",
    "received_at": "2026-05-15T14:29:49.000Z"
  },
  {
    "id": "gmail-readonly-19e298b77faf22a5",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19dfca772f3dfe1c",
    "provider_message_id": "gmail-19e298b77faf22a5",
    "direction": "inbound",
    "from_email": "lynn@cyberskin.com",
    "to_emails": [
      "wendy@cyberskin.com"
    ],
    "subject": "Re: 加拿大2026年4月30号库存数据",
    "body_preview": "Hello Jason, 请确认您的库存数据，谢谢！ On Wed, May 6, 2026 at 5:38 PM Wendy Wu &lt;wendy@cyberskin.com&gt; wrote: 两位好， 鉴于加拿大代理商协议的签署日期为2026年4月30号。已经运到加拿大的库存数据按此日期为准。 我这边有一份2026年4月28号的库存数据。烦请两位安排时间，在此2026年4月28号的数据",
    "matched_lead_id": null,
    "risk_level": "low",
    "risk_flags": [],
    "human_approval_required": false,
    "sync_status": "mock_imported",
    "received_at": "2026-05-15T02:50:58.000Z"
  },
  {
    "id": "gmail-readonly-19e297e13dce828c",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19e041ca8bad921a",
    "provider_message_id": "gmail-19e297e13dce828c",
    "direction": "inbound",
    "from_email": "lynn@cyberskin.com",
    "to_emails": [
      "jason.wang@cyberskin.com"
    ],
    "subject": "Re: TW trade Order EXW",
    "body_preview": "Hello Jason， TW订单改向香港公司付款，请查收附件发票。 客户付款后，我这边会提交生产流程，货期预计30天。 鉴于物流提货流程比较慢，工厂开始生产时，我会告知你，这样可以先安排走物流提货审批流程。 Lynn On Mon, May 11, 2026 at 5:24 PM Wendy Wu &lt;wendy@cyberskin.com&gt; wrote: Hi Lynn, 收到，谢谢。",
    "matched_lead_id": null,
    "risk_level": "low",
    "risk_flags": [],
    "human_approval_required": false,
    "sync_status": "mock_imported",
    "received_at": "2026-05-15T02:36:18.000Z"
  },
  {
    "id": "gmail-readonly-19e281f8cf386ec1",
    "mail_account_id": "mail-profile-cyberskin-sales-gmail",
    "business_unit_id": "bu-cyberskin-b2b",
    "client_id": null,
    "thread_id": "gmail-thread-19e281f8cf386ec1",
    "provider_message_id": "gmail-19e281f8cf386ec1",
    "direction": "inbound",
    "from_email": "workspace-noreply@google.com",
    "to_emails": [
      "jason.wang@cyberskin.com"
    ],
    "subject": "You already have these premium features included",
    "body_preview": "Get the most out of Google Workspace. ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏ ͏ ‍͏",
    "matched_lead_id": null,
    "risk_level": "low",
    "risk_flags": [],
    "human_approval_required": false,
    "sync_status": "mock_imported",
    "received_at": "2026-05-14T20:13:36.000Z"
  }
];

export const gmailReadOnlyMailFetchLogs: MailFetchLog[] = [
  {
    "id": "gmail-readonly-fetch-1779064899602",
    "account_id": "mail-profile-cyberskin-sales-gmail",
    "account_name": "Cyberskin Sales Gmail",
    "provider": "gmail",
    "email_address": "jason.wang@cyberskin.com",
    "fetch_status": "success",
    "fetched_count": 10,
    "saved_count": 10,
    "duplicate_count": 0,
    "read_only": true,
    "send_enabled": false,
    "real_send_enabled": false,
    "created_at": "2026-05-18T00:41:37.445Z"
  }
];

export const gmailReadOnlyActivityTimeline: ActivityTimelineItem[] = [
  {
    "id": "gmail-readonly-activity-fetch-1779064899602",
    "entity_type": "system",
    "entity_id": "mail-profile-cyberskin-sales-gmail",
    "entity_label": "Cyberskin Sales Gmail",
    "event_type": "mail_fetch_read_only_completed",
    "actor_type": "adapter",
    "actor_id": "gmail-readonly-script",
    "summary": "Gmail read-only fetch completed: 10 messages.",
    "action": "mail_fetch_read_only_completed",
    "result": "success",
    "metadata_json": {
      "account_id": "mail-profile-cyberskin-sales-gmail",
      "account_name": "Cyberskin Sales Gmail",
      "provider": "gmail",
      "email_address": "jason.wang@cyberskin.com",
      "fetched_count": 10,
      "saved_count": 10,
      "duplicate_count": 0,
      "read_only": true,
      "send_enabled": false,
      "real_send_enabled": false,
      "scope": "https://www.googleapis.com/auth/gmail.readonly"
    },
    "created_at": "2026-05-18T00:41:37.445Z"
  },
  {
    "id": "gmail-readonly-activity-save-1779064899602",
    "entity_type": "email_message",
    "entity_id": "mail-profile-cyberskin-sales-gmail",
    "entity_label": "Cyberskin Sales Gmail",
    "event_type": "mail_messages_saved",
    "actor_type": "adapter",
    "actor_id": "gmail-readonly-script",
    "summary": "10 Gmail read-only messages saved for Matched Emails.",
    "action": "mail_messages_saved",
    "result": "success",
    "requiresHumanApproval": true,
    "riskLevel": "high",
    "metadata_json": {
      "account_id": "mail-profile-cyberskin-sales-gmail",
      "fetched_count": 10,
      "saved_count": 10,
      "read_only": true,
      "send_enabled": false,
      "real_send_enabled": false
    },
    "created_at": "2026-05-18T00:41:37.445Z"
  }
];

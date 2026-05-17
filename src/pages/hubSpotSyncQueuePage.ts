import { actionBar, mockActionButton } from "../components/actionButtons";
import { recordCard } from "../components/cards";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { sectionHeader } from "../components/sectionHeader";
import { approvalBadge, statusBadge } from "../components/statusBadge";
import type { AutomationHubStore } from "../store/automationHubStore";
import { byId } from "../utils/collection";

export function renderHubSpotSyncQueuePage(store: AutomationHubStore): string {
  return `
    ${renderMutationFeedback(store.getPageFeedback("hubspot-sync"))}
    <section class="panel">
      ${sectionHeader("HubSpot 同步队列", "仅 Mock 队列。此骨架不会调用真实 HubSpot API。", statusBadge("仅入队", "info"))}
      <div class="card-grid">
        ${store
          .getHubSpotSyncLogs()
          .map((sync) => {
            const lead = byId(store.getLeads(), sync.lead_id);
            const customer = byId(store.getCustomers(), sync.customer_id);
            return recordCard(`
              <div class="record-title">
                <strong>${sync.hubspot_object_type} ${sync.operation}</strong>
                ${statusBadge(sync.sync_status, "warning")}
              </div>
              <p>${lead?.lead_name ?? "无线索"} · ${customer?.company_name ?? "无客户"}</p>
              <pre>${JSON.stringify(sync.payload_json, null, 2)}</pre>
              ${approvalBadge(sync.human_approval_required)}
              ${sync.blocked_reason ? `<p class="muted">${sync.blocked_reason}</p>` : ""}
              ${actionBar([
                mockActionButton("标记 ready", "hubspot-ready", sync.id),
                mockActionButton("mock blocked", "hubspot-blocked", sync.id)
              ])}
            `);
          })
          .join("")}
      </div>
    </section>
  `;
}

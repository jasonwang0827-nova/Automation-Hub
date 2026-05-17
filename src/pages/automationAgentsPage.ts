import { recordCard } from "../components/cards";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { statusBadge } from "../components/statusBadge";
import type { AutomationHubStore } from "../store/automationHubStore";
import { byId } from "../utils/collection";

export function renderAutomationAgentsPage(store: AutomationHubStore): string {
  return `
    ${renderMutationFeedback(store.getPageFeedback("automation-agents"))}
    <section class="panel">
      <h2>自动化 Agents</h2>
      <div class="card-grid">
        ${store
          .getAutomationAgents()
          .map((agent) => {
            const unit = byId(store.getBusinessUnits(), agent.business_unit_id);
            const client = byId(store.getClients(), agent.client_id);
            return recordCard(`
              <div class="record-title">
                <strong>${agent.agent_name}</strong>
                ${statusBadge(agent.status, agent.status === "online" ? "success" : agent.status === "paused" ? "warning" : "neutral")}
              </div>
              <p>${agent.agent_type} · ${agent.workspace_path}</p>
              <div class="chips">${agent.capabilities.map((capability) => statusBadge(capability, "info")).join("")}</div>
              <p class="muted">${unit?.name ?? "未知"} · ${client?.client_name ?? "无客户"}</p>
            `);
          })
          .join("")}
      </div>
    </section>
  `;
}

import { defineAgent } from "eve";

export default defineAgent({
  // Anyone who adds the LINE Official Account can talk to this agent, and it
  // needs only the demo tools the line-sales extension mounts (see
  // agent/extensions/sales.ts). Turn off eve's optional default
  // tools (bash, file tools, web_fetch, web_search, agent) so a customer
  // cannot steer the model into running commands or browsing the web.
  defaultTools: false,
  // Goes through Vercel AI Gateway, like the other eve extension examples:
  // AI_GATEWAY_API_KEY (or the deployment's OIDC token on Vercel). AI_MODEL
  // takes any "provider/model" id in the AI Gateway catalog; it is read when
  // eve builds the agent, so redeploy after changing it.
  model: process.env.AI_MODEL?.trim() || "anthropic/claude-sonnet-5",
});

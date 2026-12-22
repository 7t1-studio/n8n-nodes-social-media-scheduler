# Future release scope

0.3.0 brought back Analytics, Comments, Inbox and Saved replies, and added Approvals, Team members, Auto-share and Platform Sync. They run the tools of the Social Media Studio MCP posting catalog (`/mcp/posting`), whose contract is the one Claude and ChatGPT use, and their request mapping, conversions, list output and errors have automated coverage.

## Still deferred

- Saved replies: create, update and delete (only Get Many is in the MCP posting catalog)
- AI generation (captions, images, videos)
- Webhook subscriptions as a resource (the trigger manages its own)
- Google Business Profile locations (the MCP tool `list_gmb_locations`)

## Deferred webhook events

- Extended post lifecycle: updated, deleted, bulk deleted, retried, unscheduled, resubmitted
- Draft lifecycle: created, updated, deleted
- Inbox, comment, and saved-reply events
- Media and folder events
- AI generation events
- Analytics report events
- Social-account lifecycle events

## Promotion criteria

A deferred group should be exposed only when its backend contract is stable, its common n8n workflow has been documented, and its success, empty-result, authentication, and error paths have automated coverage.

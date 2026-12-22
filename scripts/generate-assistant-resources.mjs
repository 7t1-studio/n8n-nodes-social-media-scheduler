// Writes nodes/SocialMediaStudio/descriptions/AssistantDescription.ts from
// scripts/assistant-tools.json, the input schemas of the Social media studio
// MCP posting catalog (the tools Claude and ChatGPT get). Every operation runs
// its MCP tool through postingTool, like Schedule and the draft tools do.
//
//   node scripts/generate-assistant-resources.mjs          # write the file
//   node scripts/generate-assistant-resources.mjs --check  # exit 1 when stale (a test runs it) (pnpm test runs it)
//
// Refresh assistant-tools.json from the backend when a tool's schema changes.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(readFileSync(join(root, 'scripts/assistant-tools.json'), 'utf8'));
const target = join(root, 'nodes/SocialMediaStudio/descriptions/AssistantDescription.ts');
const tools = Object.fromEntries(catalog.tools.map((tool) => [tool.name, tool]));

/**
 * Resource value, display name and operations: [tool, value, name, action, description, list key].
 * A list key makes the operation return one n8n item per entry of that list; cursor-paged
 * answers (messages, search) and answers with a window (top posts) stay one item.
 */
export const RESOURCES = [
	{
		value: 'analytics',
		name: 'Analytics',
		operations: [
			[
				'get_account_analytics',
				'getAccount',
				'Get Account',
				'Get analytics for an account',
				'Retrieve the analytics of one connected account: followers, reach and engagement',
			],
			[
				'get_account_content_analytics',
				'getAccountContent',
				'Get Account Content',
				'Get content analytics for an account',
				'Retrieve the per-post or per-video analytics of one connected account',
			],
			[
				'get_analytics_overview',
				'getOverview',
				'Get Overview',
				'Get the workspace analytics overview',
				'Retrieve workspace analytics: totals for posts, engagement and accounts over a period',
			],
			[
				'get_post_analytics',
				'getPost',
				'Get Post',
				'Get analytics for a post',
				'Retrieve the analytics of one published post',
			],
			[
				'get_top_posts',
				'getTopPosts',
				'Get Top Posts',
				'Get the best performing posts',
				'Retrieve the posts with the most engagement over a period, from analytics',
			],
		],
	},
	{
		value: 'approval',
		name: 'Approval',
		operations: [
			[
				'approve_post',
				'approve',
				'Approve',
				'Approve a post',
				'Approve a post that waits for review',
			],
			[
				'list_approvals',
				'getMany',
				'Get Many',
				'List posts waiting for approval',
				'Retrieve the posts that wait for review',
				'approvals',
			],
			[
				'reject_post',
				'reject',
				'Reject',
				'Reject a post',
				'Reject a post that waits for review, with a comment',
			],
			[
				'update_review_comment',
				'updateComment',
				'Update Comment',
				'Update a review comment',
				'Change the review comment on a post',
			],
		],
	},
	{
		value: 'autoShare',
		name: 'Auto-Share',
		operations: [
			[
				'create_auto_share_rule',
				'createRule',
				'Create Rule',
				'Create an auto share rule',
				'Create an Auto-share rule: share new items of a source, such as blog posts, to social accounts',
			],
			[
				'delete_auto_share_rule',
				'deleteRule',
				'Delete Rule',
				'Delete an auto share rule',
				'Delete an Auto-share rule',
			],
			[
				'get_auto_share_rule_items',
				'getRuleItems',
				'Get Rule Items',
				'Get the items of an auto share rule',
				'Retrieve what an Auto-share rule shared or will share',
				'items',
			],
			[
				'list_auto_share_rules',
				'getRules',
				'Get Rules',
				'List auto share rules',
				'Retrieve the Auto-share rules of the workspace',
				'rules',
			],
			[
				'get_auto_share_source_options',
				'getSourceOptions',
				'Get Source Options',
				'Get the options of an auto share source',
				'Retrieve the filters an Auto-share source offers, such as Notion databases',
			],
			[
				'list_auto_share_sources',
				'getSources',
				'Get Sources',
				'List auto share sources',
				'Retrieve the connected Auto-share sources: websites, blogs, newsletters and apps',
				'sources',
			],
			[
				'run_auto_share_rule_now',
				'runRule',
				'Run Rule Now',
				'Run an auto share rule now',
				'Check the source of an Auto-share rule now instead of at its next poll',
			],
			[
				'set_auto_share_rule_enabled',
				'setRuleEnabled',
				'Turn Rule On or Off',
				'Turn an auto share rule on or off',
				'Turn an Auto-share rule on or off',
			],
			[
				'update_auto_share_rule',
				'updateRule',
				'Update Rule',
				'Update an auto share rule',
				'Change an Auto-share rule',
			],
		],
	},
	{
		value: 'inbox',
		name: 'Inbox',
		operations: [
			[
				'assign_conversation',
				'assign',
				'Assign Conversation',
				'Assign a conversation',
				'Assign an inbox conversation to a team member, or unassign it',
			],
			[
				'delete_inbox_message',
				'deleteMessage',
				'Delete Message',
				'Delete a message',
				'Delete an inbox message or comment on the platform',
			],
			[
				'edit_inbox_message',
				'editMessage',
				'Edit Message',
				'Edit a message',
				'Edit a sent inbox reply on the platforms that allow it',
			],
			[
				'get_messages',
				'getMessages',
				'Get Messages',
				'Get the messages of a conversation',
				'Retrieve the messages or comments of an inbox conversation, with the cursor for older ones',
			],
			[
				'list_conversations',
				'getConversations',
				'Get Conversations',
				'List conversations',
				'Retrieve inbox conversations and comment threads',
				'conversations',
			],
			[
				'get_inbox_overview',
				'getOverview',
				'Get Overview',
				'Get the inbox overview',
				"Retrieve the inbox overview: unread counts and the state of each account's inbox",
			],
			[
				'hide_inbox_message',
				'hideMessage',
				'Hide Message',
				'Hide or unhide a comment',
				'Hide or unhide a comment in the inbox',
			],
			[
				'react_to_message',
				'react',
				'React',
				'React to a message',
				'Add or remove a reaction on an inbox message',
			],
			[
				'reply_to_conversation',
				'reply',
				'Reply',
				'Reply to a conversation',
				'Send a reply in an inbox conversation or under a comment',
			],
			[
				'search_inbox_messages',
				'search',
				'Search',
				'Search messages',
				'Search the text of inbox messages and comments, with the cursor for more',
			],
			[
				'send_private_reply',
				'sendPrivateReply',
				'Send Private Reply',
				'Send a private reply to a comment',
				'Answer a public comment in the inbox with a direct message',
			],
			[
				'update_conversation',
				'update',
				'Update Conversation',
				'Update a conversation',
				'Mark an inbox conversation read, unread, open, resolved or archived',
			],
			[
				'update_conversations_bulk',
				'updateMany',
				'Update Many',
				'Update many conversations',
				'Apply one action to several inbox conversations',
			],
		],
	},
	{
		value: 'platformSync',
		name: 'Platform Sync',
		operations: [
			[
				'cancel_platform_sync_delivery',
				'cancelDelivery',
				'Cancel Delivery',
				'Cancel a platform sync delivery',
				'Cancel a Platform Sync copy that has not been published',
			],
			[
				'create_platform_sync_rule',
				'createRule',
				'Create Rule',
				'Create a platform sync rule',
				'Create a Platform Sync rule: copy posts published on one account to other accounts',
			],
			[
				'delete_platform_sync_rule',
				'deleteRule',
				'Delete Rule',
				'Delete a platform sync rule',
				'Delete a Platform Sync rule',
			],
			[
				'get_platform_sync_history',
				'getHistory',
				'Get History',
				'Get the platform sync history',
				'Retrieve the posts Platform Sync detected and copied',
				'items',
			],
			[
				'get_platform_sync_overview',
				'getOverview',
				'Get Overview',
				'Get the platform sync overview',
				'Retrieve the Platform Sync rules, their accounts and recent results',
			],
			[
				'pause_platform_sync_rule',
				'pauseRule',
				'Pause Rule',
				'Pause a platform sync rule',
				'Stop a Platform Sync rule from copying posts',
			],
			[
				'resume_platform_sync_rule',
				'resumeRule',
				'Resume Rule',
				'Resume a platform sync rule',
				'Start a paused Platform Sync rule again',
			],
			[
				'retry_platform_sync_delivery',
				'retryDelivery',
				'Retry Delivery',
				'Retry a platform sync delivery',
				'Try a failed Platform Sync copy again',
			],
			[
				'update_platform_sync_rule',
				'updateRule',
				'Update Rule',
				'Update a platform sync rule',
				'Change a Platform Sync rule',
			],
		],
	},
	{
		value: 'postComment',
		name: 'Post Comment',
		operations: [
			[
				'add_post_comment',
				'create',
				'Create',
				'Add a team comment to a post',
				'Add an internal team comment to a post',
			],
			[
				'delete_post_comment',
				'delete',
				'Delete',
				'Delete a team comment',
				'Delete an internal team comment',
			],
			[
				'list_post_comments',
				'getMany',
				'Get Many',
				'List the team comments of a post',
				'Retrieve the internal team comments of a post',
				'comments',
			],
			[
				'mark_comments_as_read',
				'markRead',
				'Mark as Read',
				'Mark the team comments of a post as read',
				'Mark every team comment on a post as read',
			],
			[
				'update_post_comment',
				'update',
				'Update',
				'Update a team comment',
				'Change an internal team comment',
			],
		],
	},
	{
		value: 'savedReply',
		name: 'Saved Reply',
		operations: [
			[
				'list_saved_replies',
				'getMany',
				'Get Many',
				'List saved replies',
				'Retrieve the saved replies of the workspace',
				'replies',
			],
		],
	},
	{
		value: 'teamMember',
		name: 'Team Member',
		operations: [
			[
				'list_team_members',
				'getMany',
				'Get Many',
				'List team members',
				'Retrieve the team members of the workspace, with the IDs Assign Conversation takes',
				'members',
			],
		],
	},
];

/** Hand-written text where a schema description does not read well as an n8n field. */
const FIELD_TEXT = {
	unread: 'Whether to return only unread conversations',
	isSeen: 'Whether the conversation is marked as read',
	hidden: 'Whether to hide the comment (false unhides it)',
	banAuthor: 'Whether to also ban the comment author, where the platform allows it',
	remove: 'Whether to remove the reaction instead of adding it',
	includeDaily: 'Whether to include a value per day',
	includeFeaturedImage: "Whether to attach the item's image to the post",
	enabled: 'Whether the rule is on',
	action: 'What to do with the conversations',
	'list_conversations.kind': 'Which conversations',
	'search_inbox_messages.kind': 'Which conversations',
	'get_account_content_analytics.kind': 'Which content',
	view: 'Archived or not',
	assignee: 'Whose conversations',
	mode: 'What happens to a copy',
	publishMode: 'What happens to each item',
	incompatiblePolicy:
		'What happens to a copy the destination cannot take as is, for example a text-only post to Instagram',
	threadStatus: 'New status',
	assigneeMemberId:
		'Team member ID (Team Member › Get Many), "me" for yourself, or "none" to unassign',
};

/** Where the MCP descriptions name a tool, the n8n user sees the operation instead. */
const TOOL_REFERENCES = {
	list_accounts: 'Social Account › Get Many',
	list_gmb_locations: 'the MCP tool list_gmb_locations',
	...Object.fromEntries(
		RESOURCES.flatMap((resource) =>
			resource.operations.map(([tool, , name]) => [tool, `${resource.name} › ${name}`]),
		),
	),
};

const DISPLAY = { id: 'ID', ids: 'IDs', url: 'URL', gmb: 'GMB' };

/**
 * n8n parameter names that differ from the MCP argument: n8n's linter reads a
 * parameter named "action" as an operation list, and asks every "limit" for a
 * default of 50, which Get Top Posts (at most 20) cannot take.
 */
const PARAMETER_NAMES = {
	'update_conversations_bulk.action': 'bulkAction',
	'get_top_posts.limit': 'numberOfPosts',
};

/** n8n's description rules: a capital first letter, "ID", and a period only after several sentences. */
function tidy(text) {
	let out = text
		.replace(/\bids\b/gi, 'IDs')
		.replace(/\bid\b/gi, 'ID')
		.replace(/\burl\b/gi, 'URL')
		.replace(/\bUUIDs?\b/g, (word) => word.replace('UUID', 'ID'));
	out = out.charAt(0).toUpperCase() + out.slice(1);
	out = out.replace(/\.$/, '');
	if (/[.!?]\s/.test(out)) out += '.';
	return out;
}

function displayName(name) {
	const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(' ');
	return words
		.map((word) => DISPLAY[word.toLowerCase()] ?? word[0].toUpperCase() + word.slice(1))
		.join(' ');
}

/** The schema's description in n8n's words: operation names for tool names, at most 400 characters. */
function describe(text) {
	let clean = (text ?? '').replace(/\s+/g, ' ').trim();
	clean = clean.replace(/\b[a-z]+(?:_[a-z]+)+\b/g, (name) => TOOL_REFERENCES[name] ?? name);
	clean = clean.replace(/\bover MCP\b/g, 'here');
	if (clean.length > 400) clean = clean.slice(0, 397).trimEnd() + '...';
	return clean;
}

/** "inbox: direct messages. all (default): both." → a description per option, and the default. */
function optionTexts(text, values) {
	const texts = {};
	let fallback;
	for (const value of values) {
		const match = new RegExp(`(?:^|[.]\\s)${value}( \\(default\\))?: ([^.]+)`).exec(text ?? '');
		if (!match) continue;
		texts[value] = describe(match[2]);
		if (match[1]) fallback = value;
	}
	return { texts, fallback };
}

function types(schema) {
	const value = Array.isArray(schema.type) ? schema.type : [schema.type];
	return value.filter((type) => type && type !== 'null');
}

function optionName(value) {
	return String(value)
		.toLowerCase()
		.split(/[_\s-]+/)
		.map((word) => DISPLAY[word] ?? word[0].toUpperCase() + word.slice(1))
		.join(' ');
}

/** n8n property and how the execute step turns its value into the MCP argument. */
function field(tool, name, schema, required) {
	const kind = types(schema);
	const parameter = PARAMETER_NAMES[`${tool}.${name}`] ?? name;
	const description =
		FIELD_TEXT[`${tool}.${name}`] ||
		FIELD_TEXT[name] ||
		describe(schema.description) ||
		displayName(name);
	const property = { displayName: displayName(parameter), name: parameter, description };
	let convert = 'plain';
	if (kind.length === 1 && kind[0] === 'string' && schema.enum) {
		const { texts, fallback } = optionTexts(schema.description, schema.enum);
		property.type = 'options';
		property.options = [...schema.enum]
			.map((value) => ({
				name: optionName(value),
				value: String(value),
				...(texts[value] ? { description: tidy(texts[value]) } : {}),
			}))
			.sort((a, b) => a.name.localeCompare(b.name));
		property.default = schema.default ?? fallback ?? schema.enum[0];
	} else if (kind.length === 1 && kind[0] === 'boolean') {
		property.type = 'boolean';
		property.default = schema.default ?? false;
	} else if (kind.length === 1 && (kind[0] === 'integer' || kind[0] === 'number')) {
		property.type = 'number';
		property.default = schema.default ?? (typeof schema.minimum === 'number' ? schema.minimum : 0);
		const options = {};
		if (typeof schema.minimum === 'number') options.minValue = schema.minimum;
		if (typeof schema.maximum === 'number') options.maxValue = schema.maximum;
		if (kind[0] === 'integer') options.numberPrecision = 0;
		property.typeOptions = options;
		convert = kind[0] === 'integer' ? 'integer' : 'number';
	} else if (kind.length === 1 && kind[0] === 'array' && schema.items?.enum) {
		property.type = 'multiOptions';
		property.options = [...schema.items.enum]
			.map((value) => ({ name: optionName(value), value: String(value) }))
			.sort((a, b) => a.name.localeCompare(b.name));
		property.default = [];
	} else if (
		kind.length === 1 &&
		kind[0] === 'array' &&
		types(schema.items ?? {}).join() === 'string'
	) {
		property.type = 'string';
		property.default = '';
		property.description = `${description}. Separate several values with commas.`;
		property.placeholder = 'e.g. 3f2b1c4d-…, 9a8b7c6d-…';
		convert = 'list';
	} else if (kind.length === 1 && kind[0] === 'string') {
		property.type = 'string';
		property.default = schema.default ?? '';
		// "none" stands for null in a field that takes it (unassign).
		if (Array.isArray(schema.type) && schema.type.includes('null')) convert = 'nullable';
	} else {
		property.type = 'json';
		property.default = kind.includes('array') ? '[]' : '{}';
		convert = 'json';
	}
	if (parameter === 'limit') {
		property.description = 'Max number of results to return';
		property.default = 50;
	}
	property.description = tidy(property.description);
	if (property.description.toLowerCase() === property.displayName.toLowerCase())
		delete property.description;
	if (required) property.required = true;
	return { property, convert, parameter };
}

const lines = [];
const fieldsOut = [];
const operationsOut = [];
const toolTable = {};

for (const resource of RESOURCES) {
	const options = [...resource.operations]
		.sort((a, b) => a[2].localeCompare(b[2]))
		.map(([, value, name, action, description]) => ({
			name,
			value,
			description,
			action,
		}));
	operationsOut.push({
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: [resource.value] } },
		options,
		default: options[0].value,
	});
	for (const [toolName, value, , , , listKey] of resource.operations) {
		const tool = tools[toolName];
		if (!tool) throw new Error(`${toolName} is not in assistant-tools.json`);
		const schema = tool.inputSchema ?? {};
		const required = new Set(schema.required ?? []);
		const show = { resource: [resource.value], operation: [value] };
		const args = {};
		const optional = [];
		for (const [name, property] of Object.entries(schema.properties ?? {})) {
			const built = field(toolName, name, property, required.has(name));
			args[name] = { parameter: built.parameter, convert: built.convert };
			if (required.has(name)) {
				fieldsOut.push({ ...built.property, displayOptions: { show } });
			} else {
				delete built.property.required;
				optional.push(built.property);
			}
		}
		if (optional.length) {
			fieldsOut.push({
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show },
				options: optional.sort((a, b) => a.displayName.localeCompare(b.displayName)),
			});
		}
		toolTable[`${resource.value}.${value}`] = {
			tool: toolName,
			required: [...required],
			args,
			...(listKey ? { list: listKey } : {}),
		};
	}
}

const resourceOptions = RESOURCES.map((resource) => ({
	name: resource.name,
	value: resource.value,
}));

lines.push(
	'// Generated by scripts/generate-assistant-resources.mjs from scripts/assistant-tools.json. Do not edit.',
	"import { INodeProperties, INodePropertyOptions } from 'n8n-workflow';",
	'',
	'/** Resources whose operations run a tool of the MCP posting catalog. */',
	`export const assistantResourceOptions: INodePropertyOptions[] = ${JSON.stringify(resourceOptions, null, '\t')};`,
	'',
	`export const assistantOperations: INodeProperties[] = ${JSON.stringify(operationsOut, null, '\t')};`,
	'',
	`export const assistantFields: INodeProperties[] = ${JSON.stringify(fieldsOut, null, '\t')};`,
	'',
	"export type ArgumentConversion = 'plain' | 'nullable' | 'integer' | 'number' | 'list' | 'json';",
	'',
	'export interface AssistantOperation {',
	'\ttool: string;',
	'\trequired: string[];',
	'\t/** Each MCP argument: the n8n parameter that holds it and how its value is converted. */',
	'\targs: Record<string, { parameter: string; convert: ArgumentConversion }>;',
	'\t/** The key of the list a Get Many answer returns one n8n item per entry of. */',
	'\tlist?: string;',
	'}',
	'',
	`export const assistantTools: Record<string, AssistantOperation> = ${JSON.stringify(toolTable, null, '\t')};`,
	'',
);
const text = await prettier.format(lines.join('\n'), {
	parser: 'typescript',
	useTabs: true,
	singleQuote: true,
	printWidth: 100,
});

if (process.argv.includes('--check')) {
	const current = existsSync(target) ? readFileSync(target, 'utf8') : '';
	if (current !== text) {
		console.error(
			'AssistantDescription.ts is out of date: run node scripts/generate-assistant-resources.mjs',
		);
		process.exit(1);
	}
} else {
	writeFileSync(target, text);
	console.log(`${Object.keys(toolTable).length} operations in ${RESOURCES.length} resources`);
}

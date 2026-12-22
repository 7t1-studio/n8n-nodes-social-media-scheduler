import { describe, it, expect, vi } from 'vitest';
import { SocialMediaStudio } from '../nodes/SocialMediaStudio/SocialMediaStudio.node';
import { postingTool } from '../nodes/SocialMediaStudio/PostingFunctions';
import { assistantTools } from '../nodes/SocialMediaStudio/descriptions/AssistantDescription';
import { NodeHelpers } from 'n8n-workflow';
import type { IHttpRequestOptions } from 'n8n-workflow';

const node = new SocialMediaStudio();
const input: Record<string, unknown> = {
	text: 'QA head',
	socialMedia: 'BLUESKY',
	postType: 'TEXT',
	accountId: 'account-1',
	postId: 'post-1',
	draftId: 'draft-1',
	fileId: 'file-1',
	folderId: 'folder-1',
	ids: 'post-1, post-2',
	fileIds: 'file-1, file-2',
	validateFileIds: 'file-1',
	query: 'QA',
	newName: 'Renamed',
	folderName: 'QA folder',
	startDate: '2030-01-01T00:00:00Z',
	endDate: '2030-02-01T00:00:00Z',
	scheduleFor: '2030-01-02T00:00:00Z',
	presignFiles: {
		file: [{ filename: 'image.png', mimetype: 'image/png', size: 3 }],
	},
	targets: { target: [{ socialMedia: 'BLUESKY', postType: 'IMAGE' }] },
};

export const operationCases = [
	['post', 'create', 'POST', '/v1/posts'],
	['post', 'get', 'GET', '/v1/posts/post-1'],
	['post', 'getMany', 'GET', '/v1/posts'],
	['post', 'update', 'PATCH', '/v1/posts/post-1'],
	['post', 'delete', 'DELETE', '/v1/posts/post-1'],
	['post', 'getCalendar', 'GET', '/v1/posts/calendar'],
	['post', 'bulkDelete', 'POST', '/v1/posts/bulk-delete'],
	['post', 'schedule', 'MCP', 'schedule_post'],
	['post', 'unschedule', 'POST', '/v1/posts/post-1/unschedule'],
	['post', 'retry', 'POST', '/v1/posts/post-1/retry'],
	['post', 'resubmit', 'POST', '/v1/posts/post-1/resubmit'],
	['draft', 'create', 'MCP', 'create_draft'],
	['draft', 'get', 'GET', '/v1/drafts/draft-1'],
	['draft', 'getMany', 'GET', '/v1/drafts'],
	['draft', 'update', 'MCP', 'update_draft'],
	['draft', 'delete', 'DELETE', '/v1/drafts/draft-1'],
	['draft', 'convert', 'MCP', 'convert_draft'],
	['socialAccount', 'get', 'GET', '/v1/accounts/account-1'],
	['socialAccount', 'getMany', 'GET', '/v1/accounts'],
	['socialAccount', 'getTikTokCreatorInfo', 'MCP', 'get_tiktok_creator_info'],
	['socialAccount', 'listPinterestBoards', 'MCP', 'list_pinterest_boards'],
	['socialAccount', 'listDiscordChannels', 'MCP', 'list_discord_channels'],
	['socialAccount', 'listSlackChannels', 'MCP', 'list_slack_channels'],
	['media', 'upload', 'POST', '/v1/posts/presign-media'],
	['media', 'presignUpload', 'POST', '/v1/posts/presign-media'],
	['media', 'uploadLibrary', 'MCP', 'presign_media_upload'],
	['media', 'presignLibraryUpload', 'MCP', 'presign_media_upload'],
	['media', 'get', 'MCP', 'get_media_file'],
	['media', 'list', 'GET', '/v1/media'],
	['media', 'listFolders', 'GET', '/v1/media/folders'],
	['media', 'search', 'GET', '/v1/media/files/search'],
	['media', 'validate', 'POST', '/v1/media/validate'],
	['media', 'getRules', 'GET', '/v1/media/rules'],
	['media', 'delete', 'DELETE', '/v1/media/file-1'],
	['media', 'bulkDelete', 'POST', '/v1/media/files/bulk-delete'],
	['media', 'move', 'PATCH', '/v1/media/files/file-1/move'],
	['media', 'rename', 'PATCH', '/v1/media/files/file-1/rename'],
	['media', 'createFolder', 'POST', '/v1/media/folders'],
	['media', 'deleteFolder', 'DELETE', '/v1/media/folders/folder-1'],
	['media', 'moveFolder', 'PATCH', '/v1/media/folders/folder-1/move'],
	['media', 'renameFolder', 'PATCH', '/v1/media/folders/folder-1/rename'],
	// Analytics, Approval, Auto-Share, Inbox, Platform Sync, Post Comment, Saved Reply and
	// Team Member run their tool of the MCP posting catalog.
	...Object.entries(assistantTools).map(([key, entry]) => {
		const [resource, operation] = key.split('.');
		return [resource, operation, 'MCP', entry.tool];
	}),
];

/** A value for every required field of the MCP-backed operations. */
const assistantInput: Record<string, unknown> = {
	threadId: 'thread-1',
	messageId: 'message-1',
	message: 'Thanks!',
	emoji: '👍',
	ruleId: 'rule-1',
	deliveryId: 'delivery-1',
	sourceId: 'source-1',
	name: 'QA rule',
	routes: '[{"sourceAccountId":"account-1","destinationAccountId":"account-2"}]',
	targetAccountIds: 'account-1, account-2',
	enabled: true,
	comment: 'Looks good',
	content: 'Team note',
	commentId: 'comment-1',
	assigneeMemberId: 'none',
	threadIds: 'thread-1, thread-2',
	bulkAction: 'resolve',
};
Object.assign(input, assistantInput);

function context(params: Record<string, unknown>, response?: unknown) {
	const calls: IHttpRequestOptions[] = [];
	const request = vi.fn(async (_credential, options) => {
		calls.push(options);
		if (response instanceof Error) throw response;
		if (response !== undefined) return response;
		if (options.url.endsWith('/mcp/posting')) {
			const body = JSON.parse(options.body);
			const payload =
				body.params.name === 'presign_media_upload'
					? [
							{
								fileId: 'file-1',
								uploadUrl: 'https://storage.example.test/upload',
							},
						]
					: { id: 'result-1', verified: true };
			return `event: message\r\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: JSON.stringify(payload) }] } })}\r\n\r\n`;
		}
		if (options.url.endsWith('/presign-media'))
			return [
				{ fileId: 'file-1', uploadUrl: 'https://storage.example.test/upload' },
			];
		if (options.method === 'GET')
			return { data: [{ id: 'result-1' }], meta: { totalPages: 1 } };
		return { id: 'result-1' };
	});
	const ctx = {
		getNode: () => ({
			name: 'Posting QA',
			type: 'socialMediaStudio',
			typeVersion: 1,
			position: [0, 0],
			parameters: {},
		}),
		getCredentials: async () => ({
			baseUrl: 'http://localhost:58000///',
			apiKey: 'local-qa',
		}),
		getInputData: () => [{ json: {} }],
		continueOnFail: () => false,
		getNodeParameter: (key: string, _index?: number, fallback?: unknown) =>
			key in params ? params[key] : fallback,
		helpers: {
			httpRequestWithAuthentication: request,
			httpRequest: vi.fn(async () => ({})),
			assertBinaryData: () => ({
				fileName: 'image.png',
				mimeType: 'image/png',
			}),
			getBinaryDataBuffer: async () => Buffer.from([1, 2, 3]),
		},
	};
	return { ctx, calls, request };
}

describe('every exposed posting operation', () => {
	it('has a contract case for every exposed operation, without deferred resources', () => {
		const exposed = node.description.properties
			.filter((p) => p.name === 'operation')
			.flatMap((p) =>
				(p.options ?? []).map((o) =>
					[
						p.displayOptions?.show?.resource?.[0],
						'value' in o ? o.value : '',
					].join('.'),
				),
			)
			.sort();
		expect(operationCases.map(([r, o]) => `${r}.${o}`).sort()).toEqual(exposed);
	});
	for (const [resource, operation, method, path] of operationCases) {
		it(`${resource}.${operation}: successful request and paired output`, async () => {
			const { ctx, calls } = context({ ...input, resource, operation });
			const output = await node.execute.call(ctx as never);
			expect(calls[0].url).toBe(
				'http://localhost:58000' + (method === 'MCP' ? '/mcp/posting' : path),
			);
			expect(calls[0].method).toBe(method === 'MCP' ? 'POST' : method);
			if (method === 'MCP')
				expect(JSON.parse(calls[0].body).params.name).toBe(path);
			expect(output[0].length).toBeGreaterThan(0);
			expect(output[0][0].pairedItem).toEqual({ item: 0 });
			if (operation === 'uploadLibrary') expect(calls).toHaveLength(2);
		});
		it(`${resource}.${operation}: auth failure stops execution`, async () => {
			const error = Object.assign(new Error('Unauthorized'), {
				statusCode: 401,
				response: { body: { message: 'Bad key' } },
			});
			const { ctx } = context({ ...input, resource, operation }, error);
			await expect(node.execute.call(ctx as never)).rejects.toThrow(
				'The API key is not valid [Item 0]',
			);
			expect(ctx.helpers.httpRequest).not.toHaveBeenCalled();
		});
	}
});

// The answer production /mcp/posting gives with a missing or rejected API key:
// HTTP 200 and a tool error with the MCP authorization challenge.
const MCP_BAD_KEY_SSE = `event: message\ndata: ${JSON.stringify({
	result: {
		_meta: {
			'mcp/www_authenticate': [
				'Bearer resource_metadata="https://api.so-me.studio/.well-known/oauth-protected-resource/mcp/posting", error="invalid_token", error_description="Connect Social media studio to continue"',
			],
		},
		content: [
			{
				type: 'text',
				text: 'Connect Social media studio to continue with your request.',
			},
		],
		isError: true,
	},
	jsonrpc: '2.0',
	id: 1,
})}\n\n`;

describe('MCP operations with a rejected API key', () => {
	for (const [resource, operation] of operationCases
		.filter(([, , method]) => method === 'MCP')
		.map(([r, o]) => [r, o])) {
		it(`${resource}.${operation} throws the same error as a REST 401`, async () => {
			const { ctx } = context({ ...input, resource, operation }, MCP_BAD_KEY_SSE);
			await expect(node.execute.call(ctx as never)).rejects.toMatchObject({
				message: 'The API key is not valid [Item 0]',
				description:
					'Create a new API key in Social Media Studio at Settings → API Keys, then update the Social Media Studio API credential.',
				httpCode: '401',
			});
			expect(ctx.helpers.httpRequest).not.toHaveBeenCalled();
		});
	}
	it('keeps the tool text for other tool errors', async () => {
		const { ctx } = context(
			{},
			{
				id: 1,
				result: {
					isError: true,
					content: [{ type: 'text', text: 'Post is already published' }],
				},
			},
		);
		await expect(
			postingTool.call(ctx as never, 'schedule_post', {}),
		).rejects.toThrow('Post is already published');
	});
});

describe('single delete operations', () => {
	for (const [resource, operation] of [
		['post', 'delete'],
		['draft', 'delete'],
		['media', 'delete'],
		['media', 'deleteFolder'],
	])
		it(`${resource}.${operation} returns deleted true for an empty response`, async () => {
			const { ctx } = context({ ...input, resource, operation }, '');
			const output = await node.execute.call(ctx as never);
			expect(output[0]).toEqual([
				{ json: { deleted: true }, pairedItem: { item: 0 } },
			]);
		});
});

describe('posting options and HTTP failure handling', () => {
	for (const returnAll of [true, false])
		it(`media search sends the backend name filter (returnAll=${returnAll})`, async () => {
			const { ctx, request } = context({
				...input,
				resource: 'media',
				operation: 'search',
				query: 'unique-image',
				returnAll,
			});
			await node.execute.call(ctx as never);
			expect(request.mock.calls[0][1].qs).toMatchObject({
				name: 'unique-image',
			});
			expect(request.mock.calls[0][1].qs).not.toHaveProperty('q');
		});
	for (const resource of ['post', 'draft'])
		for (const operation of ['create', 'update']) {
			it(`${resource}.${operation} preserves threads, first comment, media order and explicit false TikTok options`, async () => {
				const { ctx, calls } = context({
					...input,
					resource,
					operation,
					socialMedia: 'TIKTOK',
					libraryFileIds: 'a, b\nc',
					threadParts: {
						part: [{ text: 'part one' }, { text: 'part two', fileIds: 'x,y' }],
					},
					firstComment: '#tag',
					tiktok: { allowDuet: false, privacyLevel: 'SELF_ONLY' },
				});
				await node.execute.call(ctx as never);
				const body =
					typeof calls[0].body === 'string'
						? JSON.parse(calls[0].body).params.arguments
						: calls[0].body;
				expect(body).toMatchObject({
					threadParts: [
						{ text: 'part one' },
						{ text: 'part two', fileIds: ['x', 'y'] },
					],
					firstComment: '#tag',
					tiktok: { allowDuet: false, privacyLevel: 'SELF_ONLY' },
				});
				// PATCH /v1/posts/:id drops fileIds, so Post Update sends none.
				if (resource === 'post' && operation === 'update')
					expect(body).not.toHaveProperty('fileIds');
				else expect(body.fileIds).toEqual(['a', 'b', 'c']);
			});
			it(`${resource}.${operation} rejects malformed metadata before sending`, async () => {
				const { ctx, request } = context({
					...input,
					resource,
					operation,
					metaData: '{broken',
				});
				await expect(node.execute.call(ctx as never)).rejects.toThrow();
				expect(request).not.toHaveBeenCalled();
			});
		}
	for (const resource of ['post', 'draft'])
		it(`${resource}: explicit clears differ from omitted fields`, async () => {
			const { ctx, calls } = context({
				...input,
				resource,
				operation: 'update',
				clearMedia: true,
				clearThread: true,
				clearFirstComment: true,
			});
			await node.execute.call(ctx as never);
			const body =
				typeof calls[0].body === 'string'
					? JSON.parse(calls[0].body).params.arguments
					: calls[0].body;
			expect(body).toMatchObject({
				threadParts: [],
				firstComment: '',
			});
			if (resource === 'draft') expect(body.fileIds).toEqual([]);
			else expect(body).not.toHaveProperty('fileIds');
		});
	it('does not offer media fields on Post Update, but keeps them on Draft Update', () => {
		const shownOnPostUpdate = node.description.properties.filter(
			(p) =>
				p.displayOptions?.show?.resource?.includes('post') &&
				p.displayOptions?.show?.operation?.includes('update'),
		);
		const names = shownOnPostUpdate.map((p) => p.name);
		expect(names).not.toContain('libraryFileIds');
		expect(names).not.toContain('clearMedia');
		const draftUpdate = node.description.properties.filter(
			(p) =>
				p.displayOptions?.show?.resource?.includes('draft') &&
				p.displayOptions?.show?.operation?.includes('update'),
		);
		expect(draftUpdate.map((p) => p.name)).toEqual(
			expect.arrayContaining(['libraryFileIds', 'clearMedia']),
		);
	});
	for (const resource of ['post', 'draft'])
		it(`${resource}.create sends TikTok options only when Platform is TikTok`, async () => {
			for (const [socialMedia, sent] of [
				['BLUESKY', false],
				['TIKTOK', true],
			] as const) {
				const { ctx, calls } = context({
					...input,
					resource,
					operation: 'create',
					socialMedia,
					tiktok: { privacyLevel: 'SELF_ONLY' },
				});
				await node.execute.call(ctx as never);
				const body =
					typeof calls[0].body === 'string'
						? JSON.parse(calls[0].body).params.arguments
						: calls[0].body;
				if (sent) expect(body.tiktok).toEqual({ privacyLevel: 'SELF_ONLY' });
				else expect(body).not.toHaveProperty('tiktok');
			}
		});
	it('post.create sends only the file values the user set (n8n fills in defaults)', async () => {
		// Resolve the parameters the way n8n does when it loads a workflow, so the
		// Files entry carries the defaults of every field the user left alone.
		const stored = {
			resource: 'post',
			operation: 'create',
			text: 'hello',
			socialMedia: 'INSTAGRAM',
			postType: 'IMAGE',
			files: {
				file: [
					{
						filename: 'a.jpg',
						mimetype: 'image/jpeg',
						size: 1234,
						s3Prefix: 'posts/uploads/IMAGE/x-a.jpg',
						fileSrc: 'https://cdn.example.test/x-a.jpg',
					},
				],
			},
		};
		const resolved = NodeHelpers.getNodeParameters(
			node.description.properties,
			stored,
			true,
			false,
			{ typeVersion: 1 },
			node.description,
		) as Record<string, unknown>;
		expect(resolved.files).toEqual({
			file: [expect.objectContaining({ id: '', duration: 0 })],
		});
		const { ctx, calls } = context(resolved);
		await node.execute.call(ctx as never);
		expect((calls[0].body as { files: unknown }).files).toEqual([
			{
				filename: 'a.jpg',
				mimetype: 'image/jpeg',
				size: 1234,
				s3Prefix: 'posts/uploads/IMAGE/x-a.jpg',
				fileSrc: 'https://cdn.example.test/x-a.jpg',
			},
		]);
	});
	it('post.create keeps a set file ID and video duration', async () => {
		const { ctx, calls } = context({
			...input,
			resource: 'post',
			operation: 'create',
			files: {
				file: [
					{
						id: '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
						duration: 12.5,
						filename: 'v.mp4',
						mimetype: 'video/mp4',
						size: 99,
						s3Prefix: '',
						fileSrc: '',
					},
				],
			},
		});
		await node.execute.call(ctx as never);
		expect((calls[0].body as { files: unknown }).files).toEqual([
			{
				id: '3f2b1c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
				duration: 12.5,
				filename: 'v.mp4',
				mimetype: 'video/mp4',
				size: 99,
			},
		]);
	});
	for (const [operation, folderParam, folder, expected] of [
		['createFolder', 'parentFolderId', 'folder-9', { name: 'QA folder', parentId: 'folder-9' }],
		['createFolder', 'parentFolderId', '', { name: 'QA folder' }],
		['moveFolder', 'targetFolderId', 'folder-9', { parentId: 'folder-9' }],
		['moveFolder', 'targetFolderId', '', { parentId: null }],
	] as const)
		it(`media.${operation} sends the parent folder as parentId (${folder || 'root'})`, async () => {
			const { ctx, calls } = context({
				...input,
				resource: 'media',
				operation,
				[folderParam]: { __rl: true, mode: 'list', value: folder },
			});
			await node.execute.call(ctx as never);
			expect(calls[0].body).toEqual(expected);
		});
	for (const [resource, operation, path] of [
		['post', 'getMany', '/v1/posts'],
		['draft', 'getMany', '/v1/drafts'],
		['socialAccount', 'getMany', '/v1/accounts'],
		['media', 'list', '/v1/media'],
		['media', 'search', '/v1/media/files/search'],
		['media', 'listFolders', '/v1/media/folders'],
	] as const) {
		it(`${resource}.${operation} reads a limit above 100 page by page`, async () => {
			const { ctx, request } = context({
				...input,
				resource,
				operation,
				returnAll: false,
				limit: 150,
				output: 'raw',
			});
			const page = (n: number) =>
				Array.from({ length: 100 }, (_, i) => ({ id: `${n}-${i}` }));
			request
				.mockResolvedValueOnce({ data: page(1), meta: { totalPages: 3 } })
				.mockResolvedValueOnce({ data: page(2), meta: { totalPages: 3 } });
			const output = await node.execute.call(ctx as never);
			expect(output[0]).toHaveLength(150);
			expect(request).toHaveBeenCalledTimes(2);
			for (const [index, [, options]] of request.mock.calls.entries()) {
				expect(options.url).toBe('http://localhost:58000' + path);
				expect(options.qs).toMatchObject({ page: index + 1, limit: 100 });
			}
		});
		it(`${resource}.${operation} asks for exactly the limit up to 100`, async () => {
			const { ctx, request } = context({
				...input,
				resource,
				operation,
				returnAll: false,
				limit: 30,
			});
			await node.execute.call(ctx as never);
			expect(request).toHaveBeenCalledTimes(1);
			expect(request.mock.calls[0][1].qs).toMatchObject({ page: 1, limit: 30 });
		});
	}
	for (const [status, message] of [
		[400, 'did not accept the request: details'],
		[402, 'The plan limit is reached: details'],
		[403, 'no access to this item: details'],
		[404, 'The item does not exist: details'],
		[422, 'did not accept the request: details'],
		[429, 'too many requests'],
		[500, 'not available at the moment (HTTP 500)'],
		[502, 'not available at the moment (HTTP 502)'],
		[503, 'not available at the moment (HTTP 503)'],
		[504, 'not available at the moment (HTTP 504)'],
	] as const) {
		it(`HTTP ${status} is actionable and supports continue on fail`, async () => {
			const { ctx } = context(
				{ ...input, resource: 'post', operation: 'get' },
				Object.assign(new Error('failed'), {
					statusCode: status,
					response: { body: { message: 'details' } },
				}),
			);
			ctx.continueOnFail = () => true;
			const result = await node.execute.call(ctx as never);
			expect(result[0][0].json.error).toContain(message);
		});
	}
	it('does not attach API credentials to presigned storage PUTs', async () => {
		const { ctx } = context({
			...input,
			resource: 'media',
			operation: 'uploadLibrary',
		});
		await node.execute.call(ctx as never);
		expect(ctx.helpers.httpRequest).toHaveBeenCalledWith(
			expect.objectContaining({
				method: 'PUT',
				body: Buffer.from([1, 2, 3]),
				headers: { 'Content-Type': 'image/png' },
			}),
		);
	});
	it('fails malformed or mismatched MCP responses', async () => {
		for (const response of [
			'event: message\ndata: {broken}\n\n',
			{ id: 2, result: {} },
			{},
		]) {
			const { ctx } = context({}, response);
			await expect(
				postingTool.call(ctx as never, 'get_post', {}),
			).rejects.toThrow();
		}
	});
	it('handles protocol errors, tool errors, and structured-only responses', async () => {
		for (const envelope of [
			{ id: 1, error: { message: 'Protocol failed' } },
			{
				id: 1,
				result: {
					isError: true,
					content: [{ type: 'text', text: 'Tool failed' }],
				},
			},
		]) {
			const { ctx } = context({}, envelope);
			await expect(
				postingTool.call(ctx as never, 'get_post', {}),
			).rejects.toThrow('failed');
		}
		const { ctx } = context(
			{},
			JSON.stringify({ id: 1, result: { structuredContent: { id: 'ok' } } }),
		);
		expect(await postingTool.call(ctx as never, 'get_post', {})).toEqual({
			id: 'ok',
		});
	});
	it('keeps array results as items rather than a structuredContent wrapper', async () => {
		const { ctx } = context(
			{},
			{
				id: 1,
				result: {
					content: [{ type: 'text', text: '[{"id":"a"}]' }],
					structuredContent: { items: [{ id: 'a' }] },
				},
			},
		);
		expect(
			await postingTool.call(ctx as never, 'list_slack_channels', {}),
		).toEqual([{ id: 'a' }]);
	});
	it('returns no items for empty lists', async () => {
		const { ctx } = context(
			{ resource: 'post', operation: 'getMany' },
			{ data: [], meta: { totalPages: 0 } },
		);
		expect(await node.execute.call(ctx as never)).toEqual([[]]);
	});
	it('retrieves all pages with original filters', async () => {
		const { ctx, request } = context({
			resource: 'post',
			operation: 'getMany',
			returnAll: true,
			filters: { status: 'SCHEDULED' },
		});
		request
			.mockResolvedValueOnce({ data: [{ id: '1' }], meta: { totalPages: 2 } })
			.mockResolvedValueOnce({ data: [{ id: '2' }], meta: { totalPages: 2 } });
		expect(
			(await node.execute.call(ctx as never))[0].map((x) => x.json.id),
		).toEqual(['1', '2']);
		expect(request.mock.calls[1][1].qs).toEqual({
			status: 'SCHEDULED',
			page: 2,
			limit: 100,
		});
	});
	it('rejects unknown resources and operations even when supplied through expressions', async () => {
		for (const resource of ['comment', 'webhook', 'ai']) {
			const { ctx, request } = context({ resource, operation: 'getMany' });
			await expect(node.execute.call(ctx as never)).rejects.toThrow(
				`The resource '${resource}' is not supported`,
			);
			expect(request).not.toHaveBeenCalled();
		}
		const { ctx, request } = context({ resource: 'inbox', operation: 'getMany' });
		await expect(node.execute.call(ctx as never)).rejects.toThrow(
			"The operation 'getMany' is not supported for the resource 'inbox'",
		);
		expect(request).not.toHaveBeenCalled();
	});
});

describe('MCP-backed operations', () => {
	const sent = (calls: IHttpRequestOptions[]) => JSON.parse(calls[0].body as string).params;

	it('send lists, JSON, numbers, null and renamed fields as the tool takes them', async () => {
		const { ctx, calls } = context({
			resource: 'inbox',
			operation: 'updateMany',
			threadIds: ' thread-1, thread-2 ,',
			bulkAction: 'assign',
			additionalFields: { assigneeMemberId: 'none' },
		});
		await node.execute.call(ctx as never);
		expect(sent(calls)).toEqual({
			name: 'update_conversations_bulk',
			arguments: { threadIds: ['thread-1', 'thread-2'], action: 'assign', assigneeMemberId: null },
		});

		const sync = context({
			resource: 'platformSync',
			operation: 'createRule',
			name: 'QA',
			routes: '[{"sourceAccountId":"a","destinationAccountId":"b"}]',
			additionalFields: { delayMinutes: 5.7, mode: 'auto', contentTypes: [] },
		});
		await node.execute.call(sync.ctx as never);
		expect(sent(sync.calls).arguments).toEqual({
			name: 'QA',
			routes: [{ sourceAccountId: 'a', destinationAccountId: 'b' }],
			delayMinutes: 5,
			mode: 'auto',
		});

		const top = context({
			resource: 'analytics',
			operation: 'getTopPosts',
			additionalFields: { numberOfPosts: 10 },
		});
		await node.execute.call(top.ctx as never);
		expect(sent(top.calls).arguments).toEqual({ limit: 10 });
	});

	it('refuses a required field left empty and JSON that does not parse', async () => {
		const empty = context({ resource: 'inbox', operation: 'reply', threadId: ' ', message: 'Hi' });
		await expect(node.execute.call(empty.ctx as never)).rejects.toThrow(
			"The field 'threadId' is required",
		);
		expect(empty.request).not.toHaveBeenCalled();
		const json = context({
			resource: 'platformSync',
			operation: 'createRule',
			name: 'QA',
			routes: '[{',
		});
		await expect(node.execute.call(json.ctx as never)).rejects.toThrow(
			"The field 'routes' must be valid JSON",
		);
	});

	it('return one item per entry of a list answer', async () => {
		const answer = (payload: unknown) =>
			`event: message\r\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: JSON.stringify(payload) }] } })}\r\n\r\n`;
		const list = context(
			{ resource: 'inbox', operation: 'getConversations' },
			answer({ conversations: [{ id: 'a' }, { id: 'b' }], total: 2, hasMore: false }),
		);
		const output = await node.execute.call(list.ctx as never);
		expect(output[0].map((item) => item.json)).toEqual([{ id: 'a' }, { id: 'b' }]);

		const messages = context(
			{ resource: 'inbox', operation: 'getMessages', threadId: 'thread-1' },
			answer({ messages: [{ id: 'm' }], hasMore: true, nextBefore: 'm' }),
		);
		const kept = await node.execute.call(messages.ctx as never);
		expect(kept[0]).toHaveLength(1);
		expect(kept[0][0].json.nextBefore).toBe('m');
	});
});


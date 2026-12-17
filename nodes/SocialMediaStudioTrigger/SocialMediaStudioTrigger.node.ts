import {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
	NodeConnectionTypes,
	NodeOperationError,
} from 'n8n-workflow';
import { createHmac, timingSafeEqual } from 'crypto';
import {
	soMeApiRequest,
	soMeApiRequestAllItems,
} from '../SocialMediaStudio/GenericFunctions';
import { categoriesForEvents, eventOptionsForTrigger } from './events';

interface SubscriptionResponse {
	id: string;
	secret: string;
	url?: string;
	events?: string[];
	isActive?: boolean;
}

export class SocialMediaStudioTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Social Media Studio Trigger',
		name: 'socialMediaStudioTrigger',
		icon: {
			light: 'file:somestudio-favicon.svg',
			dark: 'file:somestudio-favicon.dark.svg',
		},
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description:
			'Starts a workflow for essential publishing events such as a post being scheduled, published, or failing.',
		defaults: { name: 'Social Media Studio Trigger' },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'socialMediaStudioApi', required: true }],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Trigger On',
				name: 'events',
				type: 'multiOptions',
				required: true,
				default: [],
				options: eventOptionsForTrigger(),
			},
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				default: '',
				description:
					'Shown in the webhook list of Social Media Studio. Leave empty to use the workflow name.',
			},
			{
				displayName: 'Verify Signature',
				name: 'verifySignature',
				type: 'boolean',
				default: true,
				description:
					'Whether to require a valid HMAC-SHA256 signature on incoming webhooks. Disable only for debugging.',
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const webhookUrl = this.getNodeWebhookUrl('default');
				const staticData = this.getWorkflowStaticData('node') as IDataObject;

				// Read the whole list; the request helper follows pages if the API sends them.
				const subscriptions = (await soMeApiRequestAllItems.call(
					this,
					'GET',
					'/v1/webhooks/subscriptions',
				)) as unknown as SubscriptionResponse[];

				const secretOf = (subscription: SubscriptionResponse) =>
					subscription.secret ||
					(staticData.subscriptionId === subscription.id
						? (staticData.secret as string | undefined)
						: undefined);
				const matches = subscriptions.filter((s) => s.url === webhookUrl);
				const match = matches.find((s) => secretOf(s));
				// The trigger cannot verify a delivery whose secret it does not know,
				// and a second subscription for this URL delivers every event twice.
				// Remove those, so that create() leaves exactly one subscription.
				for (const other of matches)
					if (other !== match) await deleteSubscription.call(this, other.id);

				if (match) {
					const secret = secretOf(match);
					const events = this.getNodeParameter('events') as string[];
					if (!events?.length) {
						throw new NodeOperationError(
							this.getNode(),
							'Select at least one event to subscribe to',
						);
					}
					if (
						match.isActive === false ||
						match.events?.length !== events.length ||
						!events.every((event) => match.events?.includes(event))
					) {
						await soMeApiRequest.call(
							this,
							'PATCH',
							`/v1/webhooks/subscriptions/${match.id}`,
							{
								events,
								categories: categoriesForEvents(events),
								isActive: true,
							},
						);
					}
					staticData.subscriptionId = match.id;
					staticData.secret = secret;
					staticData.subscribedEvents = events;
					return true;
				}
				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const webhookUrl = this.getNodeWebhookUrl('default');
				const events = this.getNodeParameter('events') as string[];
				const description =
					(this.getNodeParameter('description') as string) ||
					`n8n: ${this.getWorkflow().name ?? 'workflow'}`;

				if (!events?.length) {
					throw new NodeOperationError(
						this.getNode(),
						'Select at least one event to subscribe to',
					);
				}

				const subscription = (await soMeApiRequest.call(
					this,
					'POST',
					'/v1/webhooks/subscriptions',
					{
						url: webhookUrl,
						categories: categoriesForEvents(events),
						events,
						description,
					},
				)) as unknown as SubscriptionResponse;

				const staticData = this.getWorkflowStaticData('node') as IDataObject;
				staticData.subscriptionId = subscription.id;
				staticData.secret = subscription.secret;
				staticData.subscribedEvents = events;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node') as IDataObject;
				const id = staticData.subscriptionId as string | undefined;
				if (!id) return true;

				await deleteSubscription.call(this, id);

				delete staticData.subscriptionId;
				delete staticData.secret;
				delete staticData.subscribedEvents;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const headers = this.getHeaderData() as Record<string, string | undefined>;
		const verifySignature = this.getNodeParameter(
			'verifySignature',
			true,
		) as boolean;
		const subscribedEvents = this.getNodeParameter('events') as string[];
		const staticData = this.getWorkflowStaticData('node') as IDataObject;

		// Resolve raw body. n8n delivers the parsed body in req.body; rawBody for HMAC.
		const rawBodySource = (req as { rawBody?: Buffer | string }).rawBody;
		const rawBody = rawBodySource?.toString() ?? JSON.stringify(req.body ?? {});

		if (verifySignature) {
			const provided =
				headers['x-webhook-signature'] ?? headers['X-Webhook-Signature'];
			const secret = staticData.secret as string | undefined;

			if (!secret) {
				return rejectWebhook.call(this, 'No webhook secret on record');
			}
			if (!provided) {
				return rejectWebhook.call(this, 'Missing X-Webhook-Signature header');
			}

			const expected = createHmac('sha256', secret)
				.update(rawBody)
				.digest('hex');
			const match = safeEqualHex(expected, provided);
			if (!match) {
				return rejectWebhook.call(this, 'Invalid signature');
			}
		}

		const body = (req.body ?? {}) as {
			event?: unknown;
			category?: string;
			timestamp?: string;
			data?: IDataObject;
		};
		const event = typeof body.event === 'string' ? body.event : undefined;

		// Start the workflow only for an event the user selected. A delivery
		// without an event name (missing, empty or not a string) matches none.
		if (!event || !subscribedEvents?.includes(event)) {
			return {
				webhookResponse: {
					status: 200,
					body: event ? { ignored: true, event } : { ignored: true },
				},
				noWebhookResponse: false,
			};
		}

		const payload: IDataObject = {
			event,
			category: body.category,
			timestamp: body.timestamp,
			data: body.data ?? {},
		};

		return {
			workflowData: [this.helpers.returnJsonArray([payload])],
		};
	}
}

async function deleteSubscription(this: IHookFunctions, id: string): Promise<void> {
	try {
		await soMeApiRequest.call(this, 'DELETE', `/v1/webhooks/subscriptions/${id}`);
	} catch (error) {
		// Only an already deleted subscription is successful cleanup.
		if ((error as { httpCode?: string }).httpCode !== '404')
			throw new NodeOperationError(this.getNode(), error as Error);
	}
}

function safeEqualHex(expectedHex: string, providedHex: string): boolean {
	if (!/^[a-fA-F0-9]{64}$/.test(providedHex)) return false;
	try {
		const a = Buffer.from(expectedHex, 'hex');
		const b = Buffer.from(providedHex, 'hex');
		if (a.length !== b.length) return false;
		return timingSafeEqual(a, b);
	} catch {
		return false;
	}
}

function rejectWebhook(
	this: IWebhookFunctions,
	message: string,
): IWebhookResponseData {
	this.getResponseObject().status(401).json({ error: message });
	return { noWebhookResponse: true };
}

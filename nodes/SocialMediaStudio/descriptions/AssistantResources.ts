import { IDataObject, IExecuteFunctions, NodeOperationError } from 'n8n-workflow';
import { postingTool } from '../PostingFunctions';
import { unsupportedOperation } from './common';
import {
	ArgumentConversion,
	assistantResourceOptions,
	assistantTools,
} from './AssistantDescription';

export const ASSISTANT_RESOURCES = assistantResourceOptions.map((option) => option.value as string);

function isEmpty(value: unknown): boolean {
	if (value === undefined || value === null) return true;
	if (typeof value === 'string') return value.trim() === '';
	if (Array.isArray(value)) return value.length === 0;
	return false;
}

/** The value of an n8n field as the MCP tool takes it. */
export function toArgument(
	this: IExecuteFunctions,
	name: string,
	value: unknown,
	conversion: ArgumentConversion,
	itemIndex: number,
): unknown {
	switch (conversion) {
		case 'nullable': {
			const text = String(value).trim();
			return /^(none|null)$/i.test(text) ? null : text;
		}
		case 'integer':
			return Math.trunc(Number(value));
		case 'number':
			return Number(value);
		case 'list':
			if (Array.isArray(value)) return value.map((entry) => String(entry).trim()).filter(Boolean);
			return String(value)
				.split(',')
				.map((entry) => entry.trim())
				.filter(Boolean);
		case 'json':
			if (typeof value !== 'string') return value;
			try {
				return JSON.parse(value);
			} catch {
				throw new NodeOperationError(this.getNode(), `The field '${name}' must be valid JSON`, {
					itemIndex,
				});
			}
		default:
			return typeof value === 'string' ? value.trim() : value;
	}
}

/** Run the MCP tool behind an Analytics, Approval, Auto-Share, Inbox, Platform Sync, Post Comment, Saved Reply or Team Member operation. */
export async function executeAssistant(
	this: IExecuteFunctions,
	resource: string,
	operation: string,
	itemIndex: number,
): Promise<IDataObject | IDataObject[]> {
	const entry = assistantTools[`${resource}.${operation}`];
	if (!entry) throw unsupportedOperation.call(this, resource, operation);

	const args: IDataObject = {};
	const additional = this.getNodeParameter('additionalFields', itemIndex, {}) as IDataObject;
	for (const [argument, { parameter, convert }] of Object.entries(entry.args)) {
		const required = entry.required.includes(argument);
		const value = required ? this.getNodeParameter(parameter, itemIndex) : additional[parameter];
		if (isEmpty(value)) {
			if (required && convert !== 'json')
				throw new NodeOperationError(this.getNode(), `The field '${parameter}' is required`, {
					itemIndex,
				});
			if (!required) continue;
		}
		args[argument] = toArgument.call(this, parameter, value, convert, itemIndex) as never;
	}

	const result = await postingTool.call(this, entry.tool, args);
	if (entry.list && !Array.isArray(result)) {
		const list = result[entry.list];
		if (Array.isArray(list)) return list as IDataObject[];
	}
	return result;
}

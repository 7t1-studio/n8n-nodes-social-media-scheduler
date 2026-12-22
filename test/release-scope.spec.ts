import { describe, expect, it } from 'vitest';
import { SocialMediaStudio } from '../nodes/SocialMediaStudio/SocialMediaStudio.node';
import { SO_ME_EVENTS } from '../nodes/SocialMediaStudioTrigger/events';

describe('release scope', () => {
	it('exposes the publishing resources and the assistant resources of 0.3.0', () => {
		const node = new SocialMediaStudio();
		const resource = node.description.properties.find((property) => property.name === 'resource');
		const values = resource?.options?.map((option) => 'value' in option ? option.value : undefined);

		expect(values).toEqual([
			'analytics',
			'approval',
			'autoShare',
			'draft',
			'inbox',
			'media',
			'platformSync',
			'post',
			'postComment',
			'savedReply',
			'socialAccount',
			'teamMember',
		]);
	});

	it('only exposes essential publishing events', () => {
		expect(SO_ME_EVENTS.map((event) => event.value)).toEqual([
			'post.created',
			'post.published',
			'post.failed',
			'post.scheduled',
			'draft.converted',
			'quota.limit_reached',
		]);
	});
});

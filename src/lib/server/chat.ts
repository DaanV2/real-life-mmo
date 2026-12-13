import { and, asc, eq, isNull, ne, or, sql } from 'drizzle-orm';
import { contactName } from '#lib/domain/chat/chat.ts';
import { getDb } from './db';
import { chatMessages, users } from './db/schema';
import { emit } from './events';

export interface Contact {
	id: string;
	name: string;
	role: 'gm' | 'player';
	unread: number;
	lastMessage: string | null;
}

export interface ChatLine {
	id: string;
	mine: boolean;
	body: string;
	createdAt: number;
}

/** Everyone `selfId` may message: the GM and the players of the campaign, never the TV. */
function contactRows(campaignId: string, selfId: string) {
	return getDb()
		.select({
			id: users.id,
			username: users.username,
			displayName: users.displayName,
			role: users.role
		})
		.from(users)
		.where(
			and(
				ne(users.id, selfId),
				or(eq(users.role, 'gm'), and(eq(users.role, 'player'), eq(users.campaignId, campaignId)))
			)
		)
		.orderBy(asc(users.role), asc(users.displayName), asc(users.username))
		.all();
}

/** The person to chat with, or undefined when they are not a valid contact. */
export function findContact(campaignId: string, selfId: string, otherId: string) {
	const row = contactRows(campaignId, selfId).find((c) => c.id === otherId);
	return row && { id: row.id, name: contactName(row), role: row.role as 'gm' | 'player' };
}

/** Contacts with their unread count and last message, most recent conversation first. */
export function listContacts(campaignId: string, selfId: string): Contact[] {
	const db = getDb();
	const unread = new Map(
		db
			.select({ fromUserId: chatMessages.fromUserId, count: sql<number>`count(*)` })
			.from(chatMessages)
			.where(
				and(
					eq(chatMessages.campaignId, campaignId),
					eq(chatMessages.toUserId, selfId),
					isNull(chatMessages.readAt)
				)
			)
			.groupBy(chatMessages.fromUserId)
			.all()
			.map((r) => [r.fromUserId, r.count])
	);
	const mine = db
		.select()
		.from(chatMessages)
		.where(
			and(
				eq(chatMessages.campaignId, campaignId),
				or(eq(chatMessages.fromUserId, selfId), eq(chatMessages.toUserId, selfId))
			)
		)
		.orderBy(asc(chatMessages.createdAt), sql`rowid`)
		.all();
	const last = new Map<string, { body: string; at: number }>();
	for (const msg of mine) {
		const other = msg.fromUserId === selfId ? msg.toUserId : msg.fromUserId;
		last.set(other, { body: msg.body, at: msg.createdAt.getTime() });
	}
	return contactRows(campaignId, selfId)
		.map((c) => ({
			id: c.id,
			name: contactName(c),
			role: c.role as 'gm' | 'player',
			unread: unread.get(c.id) ?? 0,
			lastMessage: last.get(c.id)?.body ?? null,
			at: last.get(c.id)?.at ?? 0
		}))
		.sort((a, b) => b.at - a.at || a.name.localeCompare(b.name))
		.map((c) => ({
			id: c.id,
			name: c.name,
			role: c.role,
			unread: c.unread,
			lastMessage: c.lastMessage
		}));
}

/** Total unread messages for the nav badge. */
export function countUnread(campaignId: string, userId: string): number {
	return (
		getDb()
			.select({ count: sql<number>`count(*)` })
			.from(chatMessages)
			.where(
				and(
					eq(chatMessages.campaignId, campaignId),
					eq(chatMessages.toUserId, userId),
					isNull(chatMessages.readAt)
				)
			)
			.get()?.count ?? 0
	);
}

export function listConversation(campaignId: string, selfId: string, otherId: string): ChatLine[] {
	return getDb()
		.select()
		.from(chatMessages)
		.where(
			and(
				eq(chatMessages.campaignId, campaignId),
				or(
					and(eq(chatMessages.fromUserId, selfId), eq(chatMessages.toUserId, otherId)),
					and(eq(chatMessages.fromUserId, otherId), eq(chatMessages.toUserId, selfId))
				)
			)
		)
		.orderBy(asc(chatMessages.createdAt), sql`rowid`)
		.all()
		.map((m) => ({
			id: m.id,
			mine: m.fromUserId === selfId,
			body: m.body,
			createdAt: m.createdAt.getTime()
		}));
}

/** Marks everything `otherId` sent to `selfId` as read; returns how many were unread. */
export function markConversationRead(campaignId: string, selfId: string, otherId: string): number {
	return getDb()
		.update(chatMessages)
		.set({ readAt: new Date() })
		.where(
			and(
				eq(chatMessages.campaignId, campaignId),
				eq(chatMessages.fromUserId, otherId),
				eq(chatMessages.toUserId, selfId),
				isNull(chatMessages.readAt)
			)
		)
		.run().changes;
}

/** Stores a message and tells the sender's and recipient's open pages. */
export function sendMessage(campaignId: string, fromId: string, toId: string, body: string): void {
	getDb()
		.insert(chatMessages)
		.values({ campaignId, fromUserId: fromId, toUserId: toId, body })
		.run();
	emit({ type: 'chat.message', campaignId, userId: toId, fromUserId: fromId });
}

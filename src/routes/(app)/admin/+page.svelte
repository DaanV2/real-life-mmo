<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { formErrorMessage } from '#lib/form-errors.ts';
	import { formatInviteCode } from '#lib/invite-code.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { localize } from '#lib/templates/index.ts';
	import { Button, Modal, Panel, closeOnSuccess } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let campaignOpen = $state(false);
	const closeCampaign = closeOnSuccess(() => (campaignOpen = false));

	const active = $derived(data.campaigns.find((c) => c.id === data.activeId));
	const signupLabels = {
		invite: m.signup_mode_invite,
		open: m.signup_mode_open,
		closed: m.signup_mode_closed
	};

	// Everything the GM can open from here; the tools needing a campaign are hidden without one.
	const tools = $derived(
		[
			{
				href: resolve('/(app)/admin/scenes'),
				icon: 'scene' as const,
				title: m.admin_scenes,
				hint: m.admin_tool_scenes
			},
			{
				href: resolve('/(app)/admin/items'),
				icon: 'inventory' as const,
				title: m.items_title,
				hint: m.admin_tool_items
			},
			{
				href: resolve('/(app)/admin/currencies'),
				icon: 'coin' as const,
				title: m.currencies_title,
				hint: m.admin_tool_currencies
			},
			{
				href: resolve('/(app)/admin/trades'),
				icon: 'trade' as const,
				title: m.trades_title,
				hint: m.admin_tool_trades
			},
			{
				href: resolve('/(app)/admin/templates'),
				icon: 'rules' as const,
				title: m.tpl_title,
				hint: m.admin_tool_templates
			},
			{
				href: resolve('/(app)/uploads'),
				icon: 'upload' as const,
				title: m.nav_uploads,
				hint: m.admin_tool_uploads
			},
			{
				href: resolve('/display'),
				icon: 'display' as const,
				title: m.nav_display,
				hint: m.admin_tool_display
			}
		].filter((tool) => active || !/\/(scenes|items|currencies|trades)$/.test(tool.href))
	);

	function templateName(id: string): string {
		const template = data.templates.find((t) => t.id === id);
		return template ? localize(template.name) : id;
	}

	const errorFor = (action: string) =>
		form && 'error' in form && form.action === action ? formErrorMessage(form.error) : null;
</script>

<svelte:head><title>{m.nav_admin()} · {m.app_name()}</title></svelte:head>

<h1>{m.nav_admin()}</h1>

<div class="admin">
	<Panel title={m.admin_active_campaign()} variant="accent">
		{#if active}
			<p class="active__name">{active.name}</p>
			<p class="active__meta">{templateName(active.templateId)}</p>

			<div class="invite">
				<span class="invite__label">{m.admin_invite_code()}</span>
				<output class="invite__code" aria-label={m.admin_invite_code()}>
					{formatInviteCode(active.inviteCode)}
				</output>
				<p class="invite__hint">{m.admin_invite_hint()}</p>
				<form method="POST" action="?/regenerate" use:enhance>
					<input type="hidden" name="campaign_id" value={active.id} />
					<Button type="submit" variant="secondary">{m.admin_new_code()}</Button>
				</form>
			</div>

			<form class="join-qr" method="POST" action="?/joinQr" use:enhance>
				<input type="hidden" name="campaign_id" value={active.id} />
				<input type="hidden" name="hidden" value={data.joinQrHidden ? '0' : '1'} />
				<p class="invite__hint">
					{data.joinQrHidden ? m.admin_join_qr_hidden() : m.admin_join_qr_shown()}
				</p>
				<Button type="submit" variant="secondary">
					{data.joinQrHidden ? m.admin_join_qr_show() : m.admin_join_qr_hide()}
				</Button>
			</form>
			{#if errorFor('joinQr')}
				<p class="form-error" role="alert">{errorFor('joinQr')}</p>
			{/if}

			<form class="form inline-form" method="POST" action="?/signupMode" use:enhance>
				<input type="hidden" name="campaign_id" value={active.id} />
				<label>
					{m.field_signup_mode()}
					<select name="signup_mode">
						{#each data.signupModes as mode (mode)}
							<option value={mode} selected={active.signupMode === mode}>
								{signupLabels[mode]()}
							</option>
						{/each}
					</select>
				</label>
				<Button type="submit" variant="secondary">{m.admin_save()}</Button>
			</form>
			{#if errorFor('regenerate') || errorFor('signupMode')}
				<p class="form-error" role="alert">{errorFor('regenerate') ?? errorFor('signupMode')}</p>
			{/if}
		{:else}
			<p>{m.admin_no_campaign()}</p>
		{/if}
	</Panel>

	<Panel title={m.admin_lan_title()}>
		<p class="active__meta">{m.admin_lan_hint()}</p>
		<p class="lan__url">{data.lan.url}</p>
		{#if data.lanUrls.length > 1}
			<ul class="lan__others">
				{#each data.lanUrls as other (other)}
					<li>{other}</li>
				{/each}
			</ul>
		{/if}
		<svg
			class="lan__qr"
			viewBox="0 0 {data.lan.svg.size} {data.lan.svg.size}"
			role="img"
			aria-label={m.admin_lan_qr_label({ url: data.lan.url })}
			shape-rendering="crispEdges"
		>
			<rect width={data.lan.svg.size} height={data.lan.svg.size} fill="#fff" />
			<path d={data.lan.svg.path} fill="#000" />
		</svg>
	</Panel>

	<div class="tools">
		<Panel title={m.admin_table_tools()}>
			<ul class="tool-grid">
				{#each tools as tool (tool.href)}
					<li>
						<a class="tool" href={tool.href}>
							<Icon name={tool.icon} size={28} />
							<span class="tool__text">
								<strong>{tool.title()}</strong>
								<span class="tool__hint">{tool.hint()}</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
		</Panel>
	</div>

	<Panel title={m.admin_tv_account()}>
		<p class="active__meta tv-hint">{m.admin_tv_account_hint()}</p>
		<form class="form" method="POST" action="?/createDisplay" use:enhance>
			<label>
				{m.field_username()}
				<input name="username" required autocomplete="off" />
			</label>
			<label>
				{m.field_password()}
				<input name="password" type="password" required autocomplete="new-password" />
			</label>
			<label>
				{m.field_password_confirm()}
				<input name="password_confirm" type="password" required autocomplete="new-password" />
			</label>
			{#if errorFor('createDisplay')}
				<p class="form-error" role="alert">{errorFor('createDisplay')}</p>
			{/if}
			{#if form?.action === 'createDisplay' && 'success' in form}
				<p role="status">{m.admin_tv_account_created()}</p>
			{/if}
			<Button type="submit">{m.admin_tv_account_create()}</Button>
		</form>
	</Panel>

	{#if active}
		<Panel title={m.admin_characters()}>
			{#if data.characters.length === 0}
				<p class="muted">{m.admin_no_characters()}</p>
			{:else}
				<div class="table-wrap">
					<table class="table">
						<thead>
							<tr>
								<th scope="col">{m.items_col_item_character()}</th>
								<th scope="col" class="table__wide">{m.admin_col_class()}</th>
								<th scope="col"><span class="visually-hidden">{m.items_col_actions()}</span></th>
							</tr>
						</thead>
						<tbody>
							{#each data.characters as character (character.userId)}
								<tr>
									<td><span class="table__name">{character.name}</span></td>
									<td class="table__wide">
										{character.completed
											? m.character_meta({
													species: character.species,
													className: character.className,
													level: character.level
												})
											: m.admin_character_unfinished()}
									</td>
									<td class="table__actions">
										{#if character.completed}
											<a
												class="table__link"
												href={resolve('/(app)/admin/characters/[id]', { id: character.userId })}
												aria-label={m.admin_character_edit({ name: character.name })}
											>
												{m.admin_edit()}
											</a>
										{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</Panel>
	{/if}

	<Panel title={m.admin_campaigns()}>
		<div class="toolbar">
			<span></span>
			<Button onclick={() => (campaignOpen = true)}>{m.admin_create_campaign()}</Button>
		</div>
		{#if data.campaigns.length > 0}
			<div class="table-wrap">
				<table class="table">
					<thead>
						<tr>
							<th scope="col">{m.items_col_item_campaign()}</th>
							<th scope="col" class="table__wide">{m.field_template()}</th>
							<th scope="col"><span class="visually-hidden">{m.items_col_actions()}</span></th>
						</tr>
					</thead>
					<tbody>
						{#each data.campaigns as campaign (campaign.id)}
							<tr>
								<td><span class="table__name">{campaign.name}</span></td>
								<td class="table__wide">{templateName(campaign.templateId)}</td>
								<td class="table__actions">
									{#if campaign.id === data.activeId}
										<span class="badge">{m.admin_active_badge()}</span>
									{:else}
										<form method="POST" action="?/activate" use:enhance>
											<input type="hidden" name="campaign_id" value={campaign.id} />
											<Button
												type="submit"
												variant="secondary"
												aria-label={m.admin_activate_campaign({ name: campaign.name })}
											>
												{m.admin_activate()}
											</Button>
										</form>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
		{#if errorFor('activate')}<p class="form-error" role="alert">{errorFor('activate')}</p>{/if}
	</Panel>
</div>

<Modal bind:open={campaignOpen} title={m.admin_create_campaign()}>
	<form class="form" method="POST" action="?/create" use:enhance={closeCampaign}>
		<label>
			{m.field_campaign_name()}
			<input
				name="campaign_name"
				required
				maxlength="60"
				defaultValue={form?.action === 'create' && 'campaignName' in form ? form.campaignName : ''}
			/>
		</label>
		<label>
			{m.field_template()}
			<select name="template_id" required>
				{#each data.templates as template (template.id)}
					<option value={template.id}>{localize(template.name)}</option>
				{/each}
			</select>
		</label>
		{#if active}
			<label class="checkbox">
				<input type="checkbox" name="activate" />
				{m.field_make_active()}
			</label>
		{/if}
		{#if errorFor('create')}<p class="form-error" role="alert">{errorFor('create')}</p>{/if}
		<Button type="submit">{m.admin_create_submit()}</Button>
	</form>
</Modal>

<style>
	.admin {
		display: grid;
		gap: var(--space-5);
	}

	@media (min-width: 1024px) {
		.admin {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}

	/* GM tools: one grid of tiles in the admin colour instead of a panel per link. */
	.tools {
		grid-column: 1 / -1;
	}

	.tool-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.tool {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		height: 100%;
		min-height: var(--tap-target);
		padding: var(--space-3);
		border: 1px solid var(--color-admin-dark);
		border-radius: var(--radius-control);
		background: var(--color-surface-sunken);
		color: var(--color-text);
		text-decoration: none;
	}

	.tool :global(svg) {
		flex: none;
		color: var(--color-admin);
	}

	@media (hover: hover) {
		.tool:hover {
			border-color: var(--color-admin);
		}
	}

	.tool__text {
		display: grid;
		min-width: 0;
	}

	.tool__hint {
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.active__name {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-xl);
		color: var(--color-accent-strong);
	}

	.active__meta,
	.invite__hint {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.tv-hint {
		margin-bottom: var(--space-3);
	}

	.invite {
		display: grid;
		justify-items: start;
		gap: var(--space-2);
		margin: var(--space-4) 0;
	}

	.invite__label {
		font-family: var(--font-display);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.invite__code {
		font-family: var(--font-display);
		font-size: var(--text-2xl);
		color: var(--color-text);
	}

	.join-qr {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		gap: var(--space-3);
		margin-bottom: var(--space-4);
	}

	.lan__url {
		margin: var(--space-2) 0;
		font-family: var(--font-display);
		font-size: var(--text-lg);
		overflow-wrap: anywhere;
	}

	.lan__others {
		margin: 0 0 var(--space-3);
		padding-left: var(--space-4);
		font-size: var(--text-sm);
		color: var(--color-text-muted);
	}

	.lan__qr {
		display: block;
		width: min(100%, 240px);
		height: auto;
	}

	.inline-form {
		grid-template-columns: 1fr auto;
		align-items: end;
	}

	.table__link {
		display: inline-flex;
		align-items: center;
		min-height: var(--tap-target);
		padding: 0 var(--space-3);
	}

	.badge {
		padding: 2px var(--space-3);
		border-radius: var(--radius-pill);
		background: var(--color-accent);
		box-shadow: 0 0 12px -2px var(--color-glow);
		color: var(--color-text-inverse);
		font-family: var(--font-display);
		font-size: var(--text-xs);
		font-weight: 600;
	}

	.checkbox {
		grid-template-columns: auto 1fr;
		align-items: center;
	}

	.checkbox input {
		min-height: 0;
		width: 20px;
		height: 20px;
	}
</style>

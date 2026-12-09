-- =====================================================================
-- PRSNT 0002: growth plan, phase 1
--  * surprise mode, gift-day rules (shortfall / leftover), themes,
--    gift wrap and delivery per wishlist
--  * gift day settlement record and leftover credit
--  * voluntary tip on contributions, Mollie as payment provider
--  * payout verification on profiles (asked only once money comes in)
-- =====================================================================

-- Wishlists ------------------------------------------------------------
alter table public.wishlists
  add column surprise_mode     text not null default 'surprise' check (surprise_mode in ('surprise','peek','open')),
  add column shortfall_rule    text not null default 'cheaper_wish' check (shortfall_rule in ('cheaper_wish','gift_card','top_up','refund')),
  add column leftover_rule     text not null default 'next_wish' check (leftover_rule in ('next_wish','gift_card','charity')),
  add column theme             text not null default 'classic' check (theme in ('classic','birthday','baby','wedding')),
  add column gift_wrap         boolean not null default false,
  add column delivery          text not null default 'self' check (delivery in ('self','on_date')),
  add column credit_cents      int not null default 0 check (credit_cents >= 0),
  add column settled_at        timestamptz,
  add column settlement        jsonb,
  add column thank_you_message text check (char_length(thank_you_message) <= 600);

create index wishlists_gift_day_idx on public.wishlists (event_date) where settled_at is null;

-- Owners edit what their list looks like and its rules. Gift-day results and
-- credit are money: only the server (service role) writes those.
revoke update on public.wishlists from authenticated, anon;
grant update (title, description, occasion_id, event_date, cover_image_url, visibility,
              surprise_mode, shortfall_rule, leftover_rule, theme, gift_wrap, delivery,
              thank_you_message)
  on public.wishlists to authenticated;

-- Is gift day revealed for this list? (event date reached in Dutch time, or settled)
create or replace function public.owner_can_see_progress(p_wishlist_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select w.surprise_mode = 'open'
        or w.settled_at is not null
        or (w.event_date is not null and w.event_date <= (now() at time zone 'Europe/Amsterdam')::date)
      from public.wishlists w where w.id = p_wishlist_id), false);
$$;

-- Surprise mode at the database level: the owner can't read who gave what
-- before gift day, even by querying the API directly. (A public list's page
-- stays public, of course; the app also masks it for the owner.)
drop policy "contributions visible to owner" on public.contributions;
create policy "contributions visible to owner" on public.contributions for select to authenticated
  using (exists (select 1 from public.wishlist_items i
                  where i.id = wishlist_item_id
                    and public.owns_wishlist(i.wishlist_id)
                    and public.owner_can_see_progress(i.wishlist_id)));

-- Contributions ----------------------------------------------------------
alter table public.contributions
  add column tip_cents int not null default 0 check (tip_cents between 0 and 500);
alter table public.contributions drop constraint contributions_payment_provider_check;
alter table public.contributions add constraint contributions_payment_provider_check
  check (payment_provider in ('demo','stripe','mollie'));

-- Profiles: payout verification (set by the server after Mollie onboarding)
alter table public.profiles
  add column payout_verified_at timestamptz,
  add column payout_account_id  text;
revoke update on public.profiles from authenticated, anon;
grant update (username, display_name, avatar_url, bio, onboarded_at) on public.profiles to authenticated;

-- Notifications ----------------------------------------------------------
alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('contribution_received','wish_fulfilled','price_dropped','price_increased','order_update','gift_day','thank_you'));

-- After gift day a list is closed: no new "wish fulfilled" moments from late
-- webhooks or refunds. Same logic as 0001, plus the settled check.
create or replace function public.recompute_item_funding_for(p_item_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_item    public.wishlist_items%rowtype;
  v_total   int;
  v_count   int;
  v_owner   uuid;
  v_title   text;
  v_slug    text;
  v_settled boolean;
begin
  select * into v_item from public.wishlist_items where id = p_item_id for update;
  if not found then return; end if;
  select settled_at is not null into v_settled from public.wishlists where id = v_item.wishlist_id;

  select coalesce(sum(amount_cents), 0), count(*)
    into v_total, v_count
    from public.contributions
   where wishlist_item_id = p_item_id and status = 'succeeded';

  update public.wishlist_items
     set funded_cents      = v_total,
         contributor_count = v_count,
         status    = case when v_total >= target_cents and status = 'open' and not v_settled then 'funded' else status end,
         funded_at = case when v_total >= target_cents and funded_at is null and not v_settled then now() else funded_at end
   where id = p_item_id;

  if v_item.status = 'open' and v_total >= v_item.target_cents and not v_settled then
    select w.owner_id, p.title, w.slug into v_owner, v_title, v_slug
      from public.wishlists w join public.products p on p.id = v_item.product_id
     where w.id = v_item.wishlist_id;
    insert into public.notifications (user_id, type, title, body, data)
    values (v_owner, 'wish_fulfilled', 'Wish come true: ' || v_title,
            v_count || case when v_count = 1 then ' person' else ' people' end || ' made this happen together.',
            jsonb_build_object('itemId', p_item_id, 'wishlistSlug', v_slug));
  end if;
end $$;
revoke execute on function public.recompute_item_funding_for(uuid) from public, anon, authenticated;

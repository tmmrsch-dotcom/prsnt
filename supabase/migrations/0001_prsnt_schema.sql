-- =====================================================================
-- PRSNT database schema
-- A little from everyone. A lot for someone.
--
-- Money is always stored as integer cents (amount_cents) plus a currency.
-- Funding totals on wishlist_items are maintained by triggers from
-- confirmed contributions, so clients can never write them directly.
-- =====================================================================

create extension if not exists citext;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Occasions (reference data)
-- ---------------------------------------------------------------------
create table public.occasions (
  id          text primary key,             -- 'birthday', 'wedding', ...
  label       text not null,
  sort_order  int  not null default 0
);

insert into public.occasions (id, label, sort_order) values
  ('birthday',     'Birthday',      1),
  ('wedding',      'Wedding',       2),
  ('housewarming', 'Housewarming',  3),
  ('baby',         'Baby shower',   4),
  ('christmas',    'Christmas',     5),
  ('anniversary',  'Anniversary',   6),
  ('graduation',   'Graduation',    7),
  ('goal',         'Personal goal', 8),
  ('other',        'Something else',9),
  ('always',       'Always-on wishlist', 10);

-- ---------------------------------------------------------------------
-- Users: profile rows extend Supabase auth.users
-- ---------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  username      citext unique check (username ~ '^[a-z0-9_\.]{3,24}$'),
  display_name  text not null default '' check (char_length(display_name) <= 60),
  avatar_url    text,
  bio           text check (char_length(bio) <= 280),
  onboarded_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Merchants (webshops) and retail partners
-- ---------------------------------------------------------------------
create table public.merchants (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  domain          citext not null unique,        -- 'coolblue.nl'
  logo_url        text,
  country         text,                          -- ISO 3166-1 alpha-2
  -- Retail partnership foundation: catalogue feeds, live pricing, checkout APIs.
  is_partner      boolean not null default false,
  partner_config  jsonb   not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Products (one row per product URL a user adds)
-- ---------------------------------------------------------------------
create table public.products (
  id                   uuid primary key default gen_random_uuid(),
  url                  text not null check (url ~* '^https?://'),
  title                text not null check (char_length(title) between 1 and 160),
  description          text check (char_length(description) <= 2000),
  image_url            text,
  merchant_id          uuid references public.merchants (id) on delete set null,
  price_cents          int  not null check (price_cents > 0),
  currency             char(3) not null default 'EUR',
  external_product_id  text,                     -- EAN / retailer SKU when known
  availability         text not null default 'unknown'
                       check (availability in ('unknown','in_stock','out_of_stock','discontinued')),
  -- How we know about this product. 'manual' for the MVP; 'scraper' and
  -- 'feed' are reserved for Smart Wishlist and retail partner catalogues.
  source               text not null default 'manual' check (source in ('manual','scraper','feed')),
  last_checked_at      timestamptz,
  created_by           uuid references public.profiles (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index products_merchant_idx on public.products (merchant_id);

-- Dynamic pricing foundation: every observed price.
create table public.product_price_history (
  id           bigint generated always as identity primary key,
  product_id   uuid not null references public.products (id) on delete cascade,
  price_cents  int  not null check (price_cents > 0),
  currency     char(3) not null default 'EUR',
  source       text not null default 'manual',
  observed_at  timestamptz not null default now()
);
create index price_history_product_idx on public.product_price_history (product_id, observed_at desc);

-- ---------------------------------------------------------------------
-- Affiliate foundation (provider agnostic, nothing hardcoded)
-- ---------------------------------------------------------------------
create table public.affiliate_networks (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,              -- 'bol-partner', 'awin', 'amazon-associates'
  name        text not null,
  config      jsonb not null default '{}'::jsonb, -- non-secret settings only
  created_at  timestamptz not null default now()
);

create table public.affiliate_links (
  id                    uuid primary key default gen_random_uuid(),
  product_id            uuid not null references public.products (id) on delete cascade,
  merchant_id           uuid references public.merchants (id) on delete set null,
  network_id            uuid not null references public.affiliate_networks (id) on delete cascade,
  tracking_url          text not null,
  network_merchant_id   text,                    -- merchant id inside the network
  network_product_id    text,                    -- product id inside the network
  commission_rate_bps   int check (commission_rate_bps between 0 and 10000),
  created_at            timestamptz not null default now(),
  unique (product_id, network_id)
);

create table public.affiliate_conversions (
  id                 uuid primary key default gen_random_uuid(),
  affiliate_link_id  uuid not null references public.affiliate_links (id) on delete cascade,
  wishlist_item_id   uuid,
  network_order_ref  text,
  order_amount_cents int,
  commission_cents   int,
  currency           char(3) not null default 'EUR',
  status             text not null default 'pending' check (status in ('pending','approved','rejected','paid')),
  occurred_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Wishlists
-- ---------------------------------------------------------------------
create table public.wishlists (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references public.profiles (id) on delete cascade,
  slug             text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  title            text not null check (char_length(title) between 1 and 80),
  description      text check (char_length(description) <= 600),
  occasion_id      text not null default 'other' references public.occasions (id),
  event_date       date,
  cover_image_url  text,
  -- public: listed on the profile; link: anyone with the URL; private: only the owner
  visibility       text not null default 'link' check (visibility in ('public','link','private')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index wishlists_owner_idx on public.wishlists (owner_id);

-- ---------------------------------------------------------------------
-- Wishlist items: a product on a wishlist with its own funding target
-- ---------------------------------------------------------------------
create table public.wishlist_items (
  id                 uuid primary key default gen_random_uuid(),
  wishlist_id        uuid not null references public.wishlists (id) on delete cascade,
  product_id         uuid not null references public.products (id) on delete restrict,
  target_cents       int  not null check (target_cents > 0),
  funded_cents       int  not null default 0 check (funded_cents >= 0),
  contributor_count  int  not null default 0,
  currency           char(3) not null default 'EUR',
  note               text check (char_length(note) <= 280),
  position           int  not null default 0,
  status             text not null default 'open'
                     check (status in ('open','funded','purchasing','purchased','delivered','archived')),
  funded_at          timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index wishlist_items_wishlist_idx on public.wishlist_items (wishlist_id, position);

-- ---------------------------------------------------------------------
-- Contributions. Card data never touches PRSNT: only the payment
-- provider's reference is stored.
-- ---------------------------------------------------------------------
create table public.contributions (
  id                   uuid primary key default gen_random_uuid(),
  wishlist_item_id     uuid not null references public.wishlist_items (id) on delete cascade,
  contributor_user_id  uuid references public.profiles (id) on delete set null,
  contributor_name     text check (char_length(contributor_name) <= 60),
  message              text check (char_length(message) <= 500),
  is_anonymous         boolean not null default false,
  amount_cents         int not null check (amount_cents >= 100),
  currency             char(3) not null default 'EUR',
  status               text not null default 'pending' check (status in ('pending','succeeded','failed','refunded')),
  payment_provider     text not null check (payment_provider in ('demo','stripe')),
  payment_reference    text,
  created_at           timestamptz not null default now(),
  confirmed_at         timestamptz
);
create index contributions_item_idx on public.contributions (wishlist_item_id, created_at desc);
create unique index contributions_payment_ref_idx on public.contributions (payment_provider, payment_reference)
  where payment_reference is not null;

-- ---------------------------------------------------------------------
-- Purchase & delivery (automation foundation). MVP uses 'simulated'.
-- ---------------------------------------------------------------------
create table public.orders (
  id                  uuid primary key default gen_random_uuid(),
  wishlist_item_id    uuid not null unique references public.wishlist_items (id) on delete cascade,
  provider            text not null check (provider in ('simulated','manual','retailer_api')),
  status              text not null default 'pending' check (status in ('pending','ordered','shipped','delivered','cancelled')),
  merchant_order_ref  text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  type        text not null check (type in ('contribution_received','wish_fulfilled','price_dropped','price_increased','order_update')),
  title       text not null,
  body        text,
  data        jsonb not null default '{}'::jsonb,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- =====================================================================
-- Funding logic: recompute totals whenever a contribution changes
-- =====================================================================
-- Recompute one item's totals; fires the "wish fulfilled" moment once.
create or replace function public.recompute_item_funding_for(p_item_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_item   public.wishlist_items%rowtype;
  v_total  int;
  v_count  int;
  v_owner  uuid;
  v_title  text;
  v_slug   text;
begin
  select * into v_item from public.wishlist_items where id = p_item_id for update;
  if not found then return; end if;

  select coalesce(sum(amount_cents), 0), count(*)
    into v_total, v_count
    from public.contributions
   where wishlist_item_id = p_item_id and status = 'succeeded';

  update public.wishlist_items
     set funded_cents      = v_total,
         contributor_count = v_count,
         status    = case when v_total >= target_cents and status = 'open' then 'funded' else status end,
         funded_at = case when v_total >= target_cents and funded_at is null then now() else funded_at end
   where id = p_item_id;

  if v_item.status = 'open' and v_total >= v_item.target_cents then
    select w.owner_id, p.title, w.slug into v_owner, v_title, v_slug
      from public.wishlists w join public.products p on p.id = v_item.product_id
     where w.id = v_item.wishlist_id;
    insert into public.notifications (user_id, type, title, body, data)
    values (v_owner, 'wish_fulfilled', 'Wish fulfilled: ' || v_title,
            v_count || case when v_count = 1 then ' person' else ' people' end || ' made this happen together.',
            jsonb_build_object('itemId', p_item_id, 'wishlistSlug', v_slug));
  end if;
end $$;
revoke execute on function public.recompute_item_funding_for(uuid) from public, anon, authenticated;

create or replace function public.recompute_item_funding()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_owner  uuid;
  v_title  text;
  v_slug   text;
begin
  -- Notify the owner about a newly confirmed contribution.
  if tg_op in ('INSERT','UPDATE') and new.status = 'succeeded'
     and (tg_op = 'INSERT' or old.status is distinct from 'succeeded') then
    select w.owner_id, p.title, w.slug into v_owner, v_title, v_slug
      from public.wishlist_items i
      join public.wishlists w on w.id = i.wishlist_id
      join public.products p on p.id = i.product_id
     where i.id = new.wishlist_item_id;
    insert into public.notifications (user_id, type, title, body, data)
    values (v_owner, 'contribution_received',
            case when new.is_anonymous then 'Someone' else coalesce(nullif(new.contributor_name, ''), 'Someone') end
              || ' chipped in for ' || v_title,
            new.message,
            jsonb_build_object('itemId', new.wishlist_item_id, 'wishlistSlug', v_slug, 'amountCents', new.amount_cents));
  end if;

  perform public.recompute_item_funding_for(coalesce(new.wishlist_item_id, old.wishlist_item_id));
  return null;
end $$;

create trigger contributions_recompute
  after insert or update of status, amount_cents or delete on public.contributions
  for each row execute function public.recompute_item_funding();

-- Keep updated_at fresh.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_touch       before update on public.profiles       for each row execute function public.touch_updated_at();
create trigger products_touch       before update on public.products       for each row execute function public.touch_updated_at();
create trigger wishlists_touch      before update on public.wishlists      for each row execute function public.touch_updated_at();
create trigger wishlist_items_touch before update on public.wishlist_items for each row execute function public.touch_updated_at();
create trigger orders_touch         before update on public.orders         for each row execute function public.touch_updated_at();

-- Log price history automatically.
create or replace function public.log_price_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.price_cents is distinct from old.price_cents then
    insert into public.product_price_history (product_id, price_cents, currency, source)
    values (new.id, new.price_cents, new.currency, new.source);
  end if;
  return new;
end $$;

create trigger products_price_log
  after insert or update of price_cents on public.products
  for each row execute function public.log_price_change();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.occasions             enable row level security;
alter table public.profiles              enable row level security;
alter table public.merchants             enable row level security;
alter table public.products              enable row level security;
alter table public.product_price_history enable row level security;
alter table public.affiliate_networks    enable row level security;
alter table public.affiliate_links       enable row level security;
alter table public.affiliate_conversions enable row level security;
alter table public.wishlists             enable row level security;
alter table public.wishlist_items        enable row level security;
alter table public.contributions         enable row level security;
alter table public.orders                enable row level security;
alter table public.notifications         enable row level security;

-- Helper: can the current requester see this wishlist?
create or replace function public.can_view_wishlist(p_wishlist_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.wishlists w
     where w.id = p_wishlist_id
       and (w.visibility in ('public','link') or w.owner_id = auth.uid())
  );
$$;

create or replace function public.owns_wishlist(p_wishlist_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.wishlists w where w.id = p_wishlist_id and w.owner_id = auth.uid());
$$;

-- Reference data: readable by everyone.
create policy "occasions readable" on public.occasions for select using (true);
create policy "merchants readable" on public.merchants for select using (true);
create policy "merchants insert by members" on public.merchants for insert to authenticated with check (is_partner = false);

-- Profiles: public cards, edit your own.
create policy "profiles readable" on public.profiles for select using (true);
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Products: readable; created and edited by their creator.
create policy "products readable" on public.products for select using (true);
create policy "products insert own" on public.products for insert to authenticated with check (created_by = auth.uid());
create policy "products update own" on public.products for update to authenticated using (created_by = auth.uid());
create policy "price history readable" on public.product_price_history for select using (true);

-- Affiliate tables: no client policies at all (server only, via service role).

-- Wishlists
create policy "wishlists readable when shared or owned" on public.wishlists for select
  using (visibility in ('public','link') or owner_id = auth.uid());
create policy "wishlists insert own" on public.wishlists for insert to authenticated with check (owner_id = auth.uid());
create policy "wishlists update own" on public.wishlists for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "wishlists delete own" on public.wishlists for delete to authenticated using (owner_id = auth.uid());

-- Wishlist items
create policy "items readable with wishlist" on public.wishlist_items for select using (public.can_view_wishlist(wishlist_id));
create policy "items insert by owner" on public.wishlist_items for insert to authenticated
  with check (public.owns_wishlist(wishlist_id) and funded_cents = 0 and status = 'open');
create policy "items update by owner" on public.wishlist_items for update to authenticated
  using (public.owns_wishlist(wishlist_id)) with check (public.owns_wishlist(wishlist_id));
create policy "items delete unfunded by owner" on public.wishlist_items for delete to authenticated
  using (public.owns_wishlist(wishlist_id) and funded_cents = 0);

-- Owners may edit presentation fields only; funding columns belong to the trigger.
revoke update on public.wishlist_items from authenticated, anon;
grant update (note, position, target_cents, status) on public.wishlist_items to authenticated;

-- Contributions: owners see contributions to their items, contributors see their own.
-- Inserts and status changes only happen server side after payment (service role).
create policy "contributions visible to owner" on public.contributions for select to authenticated
  using (exists (select 1 from public.wishlist_items i where i.id = wishlist_item_id and public.owns_wishlist(i.wishlist_id)));
create policy "contributions visible to contributor" on public.contributions for select to authenticated
  using (contributor_user_id = auth.uid());

-- Public supporter wall: names (unless anonymous), messages and amounts (they size the chip bar).
create or replace view public.public_supporters with (security_invoker = false) as
  select c.id, c.wishlist_item_id,
         case when c.is_anonymous then null else c.contributor_name end as contributor_name,
         c.message, c.amount_cents, coalesce(c.confirmed_at, c.created_at) as created_at
    from public.contributions c
    join public.wishlist_items i on i.id = c.wishlist_item_id
    join public.wishlists w on w.id = i.wishlist_id
   where c.status = 'succeeded' and w.visibility in ('public','link');
grant select on public.public_supporters to anon, authenticated;

-- Orders: visible to the wishlist owner.
create policy "orders visible to owner" on public.orders for select to authenticated
  using (exists (select 1 from public.wishlist_items i where i.id = wishlist_item_id and public.owns_wishlist(i.wishlist_id)));

-- Notifications: your own only.
create policy "notifications own" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "notifications mark read" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- =====================================================================
-- Storage: public bucket for avatars, covers and product photos.
-- Files live under '<user id>/...' so people can only write their own.
-- =====================================================================
insert into storage.buckets (id, name, public) values ('media', 'media', true)
  on conflict (id) do nothing;

create policy "media public read" on storage.objects for select using (bucket_id = 'media');
create policy "media upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "media delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

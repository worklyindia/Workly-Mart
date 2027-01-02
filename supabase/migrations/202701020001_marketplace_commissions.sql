-- Configurable marketplace commission rules and immutable order-item commission snapshots.
-- This migration is intentionally staged in the branch; review and apply to staging before production.
create table if not exists public.marketplace_commission_rules (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid,
  category_id uuid,
  commission_percent numeric(5,2) not null check (commission_percent >= 0 and commission_percent <= 50),
  is_active boolean not null default true,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  constraint marketplace_commission_rule_dates check (ends_at is null or ends_at > starts_at),
  constraint marketplace_commission_rule_scope check (seller_id is null or category_id is null)
);

create index if not exists marketplace_commission_rules_lookup
  on public.marketplace_commission_rules (is_active, seller_id, category_id, starts_at desc);

create table if not exists public.marketplace_commission_ledger (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique,
  order_id uuid not null,
  product_id uuid not null,
  seller_id uuid not null,
  quantity numeric not null check (quantity > 0),
  unit_price numeric not null check (unit_price >= 0),
  commission_percent numeric(5,2) not null check (commission_percent >= 0 and commission_percent <= 50),
  commission_amount numeric(14,2) not null check (commission_amount >= 0),
  seller_amount numeric(14,2) not null check (seller_amount >= 0),
  status text not null default 'pending' check (status in ('pending','earned','reversed')),
  created_at timestamptz not null default now()
);
create index if not exists marketplace_commission_ledger_seller_created
  on public.marketplace_commission_ledger (seller_id, created_at desc);
create index if not exists marketplace_commission_ledger_order
  on public.marketplace_commission_ledger (order_id);

alter table public.marketplace_commission_rules enable row level security;
alter table public.marketplace_commission_ledger enable row level security;

drop policy if exists "Admins manage commission rules" on public.marketplace_commission_rules;
create policy "Admins manage commission rules" on public.marketplace_commission_rules
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

drop policy if exists "Admins read commission ledger" on public.marketplace_commission_ledger;
create policy "Admins read commission ledger" on public.marketplace_commission_ledger
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

drop policy if exists "Sellers read own commission ledger" on public.marketplace_commission_ledger;
create policy "Sellers read own commission ledger" on public.marketplace_commission_ledger
  for select to authenticated
  using (exists (select 1 from public.seller_profiles s where s.id = seller_id and s.user_id = (select auth.uid())));

create or replace function public.snapshot_marketplace_commission_for_order_item()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_category_id uuid;
  v_rate numeric(5,2) := 0;
  v_base numeric(14,2);
  v_commission numeric(14,2);
begin
  select p.category_id into v_category_id from public.products p where p.id = new.product_id;

  select r.commission_percent into v_rate
  from public.marketplace_commission_rules r
  where r.is_active = true
    and r.starts_at <= now()
    and (r.ends_at is null or r.ends_at > now())
    and (r.seller_id = new.seller_id or r.category_id = v_category_id or (r.seller_id is null and r.category_id is null))
  order by
    case when r.seller_id = new.seller_id then 0
         when r.category_id = v_category_id and r.category_id is not null then 1
         else 2 end,
    r.starts_at desc,
    r.created_at desc
  limit 1;

  v_base := round((new.unit_price * new.quantity)::numeric, 2);
  v_commission := round(v_base * coalesce(v_rate, 0) / 100, 2);

  insert into public.marketplace_commission_ledger
    (order_item_id, order_id, product_id, seller_id, quantity, unit_price,
     commission_percent, commission_amount, seller_amount)
  values
    (new.id, new.order_id, new.product_id, new.seller_id, new.quantity, new.unit_price,
     coalesce(v_rate, 0), v_commission, greatest(v_base - v_commission, 0))
  on conflict (order_item_id) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_snapshot_marketplace_commission on public.order_items;
create trigger trg_snapshot_marketplace_commission
after insert on public.order_items
for each row execute function public.snapshot_marketplace_commission_for_order_item();

grant select on public.marketplace_commission_ledger to authenticated;
grant select, insert, update, delete on public.marketplace_commission_rules to authenticated;

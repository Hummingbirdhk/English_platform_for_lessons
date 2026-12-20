create table public.tori_cards (
 term text primary key check (length(term) between 1 and 80),
 card jsonb not null check (jsonb_typeof(card)='object'),
 approved boolean not null default false
);
create table public.tori_allowance (
 account uuid not null references auth.users(id) on delete cascade,
 usage_day date not null, calls integer not null,
 primary key(account,usage_day)
);
alter table public.tori_cards enable row level security;
alter table public.tori_allowance enable row level security;
revoke all on public.tori_cards, public.tori_allowance from public, anon, authenticated;
grant select,insert,update on public.tori_cards, public.tori_allowance to service_role;
create function public.tori_reserve(account_id uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
 today date := (now() at time zone 'UTC')::date;
 daily_limit integer;
begin
 select case role when 'teacher' then 100 else 25 end into daily_limit
 from public.app_users where user_id=account_id;
 if daily_limit is null then return false; end if;
 perform pg_advisory_xact_lock(726220111);
 if (select coalesce(sum(calls),0) from public.tori_allowance where usage_day>=date_trunc('month',today)::date)>=2000 then return false; end if;
 insert into public.tori_allowance as a values (account_id,today,1)
 on conflict(account,usage_day) do update set calls=a.calls+1 where a.calls<daily_limit;
 return found;
end;
$$;
revoke all on function public.tori_reserve(uuid) from public,anon,authenticated;
grant execute on function public.tori_reserve(uuid) to service_role;

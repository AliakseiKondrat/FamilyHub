-- Seasons: every calendar month the table starts from zero, so a couple that has played for years has no head start.
-- Only this month's XP counts, with the same cap of 150 XP a day. Past seasons keep their first three places;
-- a couple takes part in the seasons that ended after it joined.
alter table public.leaderboard add column if not exists joined_at timestamptz not null default now();

create or replace function public.leaderboard_seasons(p_friends boolean default false)
returns table(season text, place bigint, nickname text, emoji text, xp bigint, days bigint, mine boolean)
language sql security definer set search_path = public stable as $$
  with me as (select public.my_household() as hh),
  now_m as (select date_trunc('month', now() at time zone 'Europe/Warsaw') as m),
  months as (select to_char(m - make_interval(months => i), 'YYYY-MM') as season, i from now_m, generate_series(0, 6) i),
  pool as (
    select l.*, to_char(l.joined_at at time zone 'Europe/Warsaw', 'YYYY-MM') as since from leaderboard l, me
    where me.hh is not null and (not p_friends or l.household = me.hh
      or exists (select 1 from households h where h.id = l.household and h.referred_by = me.hh)
      or exists (select 1 from households h where h.id = me.hh and h.referred_by = l.household))
  ),
  acts as (
    select r.household, r.data->>'kind' as kind, r.data->>'date' as d, r.created_by as who,
           coalesce((r.data->>'count')::int, 0) as cnt
    from records r join pool p on p.household = r.household
    where r.collection = 'acts' and not r.deleted
      -- Nothing can be earned ahead of time (a day of slack for couples east of us).
      and r.data->>'date' <= to_char((now() at time zone 'Europe/Warsaw') + interval '1 day', 'YYYY-MM-DD')
  ),
  perday as (
    select household, d,
      sum(case kind when 'quest' then 5 when 'task' then 3 when 'grocery' then 2 when 'recipe' then 12 when 'watch' then 10
        when 'wish' then 20 when 'date' then 15 when 'trip' then 40 when 'photo' then 3 when 'music' then 2 when 'goal' then 6
        when 'event' then 3 when 'checkin' then 15 when 'note' then 8 when 'blind' then 25 else 0 end) as xp,
      bool_or(kind <> 'taps') as fed,
      coalesce(max(case when kind = 'taps' and who = 'a' then cnt end), 0) >= 30
        and coalesce(max(case when kind = 'taps' and who = 'j' then cnt end), 0) >= 30 as taps
    from acts group by household, d
  ),
  totals as (
    select household, left(d, 7) as season,
      sum(least(150, xp + case when fed or taps then 10 else 0 end + case when taps then 5 else 0 end)) as xp,
      count(*) filter (where fed or taps) as days
    from perday group by household, left(d, 7)
  ),
  ranked as (
    select m.season, m.i, p.household, p.nickname, p.emoji, coalesce(t.xp, 0)::bigint as xp, coalesce(t.days, 0)::bigint as days,
      rank() over (partition by m.season order by coalesce(t.xp, 0) desc, coalesce(t.days, 0) desc) as place
    from months m cross join pool p
    left join totals t on t.household = p.household and t.season = m.season
    where m.season >= p.since and (m.i = 0 or coalesce(t.xp, 0) > 0)
  )
  select r.season, r.place, r.nickname, r.emoji, r.xp, r.days, r.household = (select hh from me)
  from ranked r
  where case when r.i = 0 then r.place <= 100 else r.place <= 3 end or r.household = (select hh from me)
  order by r.season desc, r.place, r.nickname;
$$;

revoke all on function public.leaderboard_seasons(boolean) from public, anon;
grant execute on function public.leaderboard_seasons(boolean) to authenticated;

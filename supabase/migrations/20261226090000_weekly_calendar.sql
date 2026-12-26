-- Keep the existing teacher/own-student RLS policies on attendance.
alter table public.attendance add column revision integer not null default 0;
create index attendance_time_idx on public.attendance (lesson_at, id);
create unique index attendance_active_slot on public.attendance(student_id, lesson_at)
  where status in ('planned','present');

-- A move and its history, or a batch from a legacy browser, commit together.
create function public.save_calendar_changes(changes jsonb)
returns setof public.attendance
language plpgsql security invoker set search_path = ''
as $$
declare
  item jsonb;
  saved public.attendance;
  student text;
  starts timestamptz;
  minutes integer;
  state text;
  target uuid;
begin
  if not public.is_teacher() then raise insufficient_privilege; end if;
  if jsonb_typeof(changes) <> 'array' or jsonb_array_length(changes) not between 1 and 500 then
    raise exception 'invalid_calendar_batch';
  end if;
  perform pg_advisory_xact_lock(42612026);
  for item in select value from jsonb_array_elements(changes) loop
    student := item->>'student';
    starts := (item->>'start')::timestamp at time zone 'Europe/Moscow';
    minutes := (item->>'minutes')::integer;
    state := item->>'status';
    target := nullif(item->>'id','')::uuid;
    if minutes not between 1 and 1440 or starts is null or not isfinite(starts) then
      raise exception 'invalid_calendar_time';
    end if;
    if state in ('planned','present') and exists (
      select 1 from public.attendance a where a.student_id=student
      and a.id is distinct from target and a.status in ('planned','present')
      and a.lesson_at < starts + make_interval(mins=>minutes)
      and a.lesson_at + make_interval(mins=>a.duration_minutes) > starts
    ) then raise exception 'calendar_overlap'; end if;
    if target is null then
      insert into public.attendance(student_id,lesson_at,duration_minutes,status,reschedule_note,revision)
        values(student,starts,minutes,state,item->>'note',1) returning * into saved;
    else
      update public.attendance a set duration_minutes=minutes,status=state,
        reschedule_note=item->>'note',revision=a.revision+1,updated_at=now()
      where a.id=target and a.student_id=student and a.lesson_at=starts
        and a.revision=(item->>'revision')::integer returning * into saved;
      if not found then raise exception 'calendar_changed'; end if;
    end if;
    return next saved;
  end loop;
end;
$$;
revoke all on function public.save_calendar_changes(jsonb) from public, anon;
grant execute on function public.save_calendar_changes(jsonb) to authenticated;

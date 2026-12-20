create table public.deck_assignments(
 id uuid primary key default gen_random_uuid(),
 teacher_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 student_id text not null references public.students(id) on delete cascade,
 deck_id uuid not null,
 revision integer not null,
 name text not null,
 cards jsonb not null,
 due_date date,
 created_at timestamptz not null default now(),
 archived boolean not null default false
);
create unique index deck_active_once on public.deck_assignments(teacher_id,student_id,deck_id) where not archived;
create index deck_student_lookup on public.deck_assignments(student_id,created_at desc);
create function public.snapshot_deck() returns trigger
 language plpgsql security invoker set search_path='' as $$
begin
 select d.name,(select jsonb_agg(item || '{"known":false}'::jsonb order by n)
 from jsonb_array_elements(d.cards) with ordinality as c(item,n))
 into new.name,new.cards from public.word_decks d
 where d.id=new.deck_id and d.owner_id=auth.uid() and d.revision=new.revision;
 if new.cards is null then raise exception 'Missing or changed deck';end if;
 return new;
end $$;
revoke all on function public.snapshot_deck() from public,anon,authenticated;
create trigger snapshot_deck before insert on public.deck_assignments
for each row execute function public.snapshot_deck();

create table public.deck_marks(
 assignment_id uuid not null references public.deck_assignments(id) on delete cascade,
 card_index integer not null check(card_index>=0),
 known boolean not null,
 primary key(assignment_id,card_index)
);
alter table public.deck_assignments enable row level security;
alter table public.deck_marks enable row level security;
revoke all on public.deck_assignments,public.deck_marks from public,anon,authenticated;
grant select,insert(student_id,deck_id,revision,due_date),update(archived) on public.deck_assignments to authenticated;
grant select,insert,update on public.deck_marks to authenticated;

create policy assignment_view on public.deck_assignments for select to authenticated using(
 (teacher_id=(select auth.uid()) and (select public.is_teacher())) or
 (student_id=(select public.current_student_id()) and not archived)
);
create policy assignment_issue on public.deck_assignments for insert to authenticated
 with check(teacher_id=(select auth.uid()) and (select public.is_teacher()));
create policy assignment_archive on public.deck_assignments for update to authenticated
 using (teacher_id=(select auth.uid()) and (select public.is_teacher()))
 with check(teacher_id=(select auth.uid()) and (select public.is_teacher()));

create policy marks_view on public.deck_marks for select to authenticated using(
 exists(select 1 from public.deck_assignments a where a.id=deck_marks.assignment_id and
 ((a.teacher_id=(select auth.uid()) and (select public.is_teacher())) or
 (a.student_id=(select public.current_student_id()) and not a.archived)))
);
create policy marks_record on public.deck_marks for insert to authenticated with check(
 exists(select 1 from public.deck_assignments a where a.id=deck_marks.assignment_id and not a.archived
 and a.student_id=(select public.current_student_id()) and card_index<jsonb_array_length(a.cards))
);
create policy marks_revise on public.deck_marks for update to authenticated using(
 exists(select 1 from public.deck_assignments a where a.id=deck_marks.assignment_id and not a.archived
 and a.student_id=(select public.current_student_id()))
) with check(
 exists(select 1 from public.deck_assignments a where a.id=deck_marks.assignment_id and not a.archived
 and a.student_id=(select public.current_student_id()) and card_index<jsonb_array_length(a.cards))
);

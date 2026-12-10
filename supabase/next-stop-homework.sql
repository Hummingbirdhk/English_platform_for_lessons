create table public.next_stop_homework (
  student_id text primary key references public.students(id) on delete cascade,
  reading_answers text[] not null check (cardinality(reading_answers) = 5),
  evidence text not null check (length(trim(evidence)) between 1 and 6000),
  message text not null check (length(trim(message)) between 1 and 12000)
);
alter table public.next_stop_homework enable row level security;
revoke all on public.next_stop_homework from public, anon, authenticated;
grant select,insert,update on public.next_stop_homework to authenticated;
create policy read_next_stop_homework on public.next_stop_homework for select to authenticated
using (public.is_teacher() or student_id = public.current_student_id());
create policy insert_next_stop_homework on public.next_stop_homework for insert to authenticated
with check (student_id = public.current_student_id());
create policy update_next_stop_homework on public.next_stop_homework for update to authenticated
using (student_id = public.current_student_id()) with check (student_id = public.current_student_id());

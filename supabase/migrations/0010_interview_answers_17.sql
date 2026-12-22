-- Ligo heeft een eigen vragenlijst met 17 vragen (Firm24 houdt er 16): nr mag nu 1 t/m 17 zijn.
alter table public.interview_answers drop constraint if exists interview_answers_nr_check;
alter table public.interview_answers add constraint interview_answers_nr_check check (nr between 1 and 17);

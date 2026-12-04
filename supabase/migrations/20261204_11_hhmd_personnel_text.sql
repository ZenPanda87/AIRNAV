-- 11 — Personel pada checklist harian HHMD disimpan sebagai teks (satu nama per baris).
alter table public.sec_hhmd_daily alter column personnel drop default;
alter table public.sec_hhmd_daily alter column personnel drop not null;
alter table public.sec_hhmd_daily alter column personnel type text using null;

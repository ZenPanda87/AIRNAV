-- 10 — Tiga logbook keamanan sesuai format Drive "DOKUMEN KEAMANAN" (Cabang Tarakan):
--   1) LOG BOOK PETUGAS KEAMANAN (laporan harian Avsec)  -> sec_daily_logs
--   2) CHECK LIST PENGUJIAN HARIAN HHMD (kondisi normal)   -> sec_hhmd_daily
--   3) LOG BOOK PROHIBITED                                  -> sec_pi_logs
-- Satu baris = satu lembar (per tanggal, shift & lokasi), isi tabel disimpan sebagai jsonb.
-- Tabel lama (sec_logbook, prohibited_items, hhmd_checks, patrol_*) TIDAK dihapus — hanya menunya yang dilepas.

create table if not exists public.sec_daily_logs (
  id uuid primary key default gen_random_uuid(),
  unit_id text not null references public.units(id),
  date date not null,
  shift text not null default 'Pagi' check (shift in ('Pagi','Malam')),
  time_range text,                         -- JAM, mis. "08.00 - 20.00"
  form text not null default 'TOWER' check (form in ('TOWER','APP')),  -- dua bentuk lembar
  location text not null,                  -- LOKASI, mis. "GEDUNG TOWER" / "GEDUNG ADMINISTRASI & APP"
  officers jsonb not null default '[]',    -- [{name, position, note}]  (Nama petugas / Personil on duty)
  items jsonb not null default '[]',       -- [{name, qty, condition, note}]  (Nama barang / inventaris)
  patrols jsonb not null default '[]',     -- [{time, app, radar, loc, vhfer, dvor, gp, note}]  (khusus lembar APP)
  activities jsonb not null default '[]',  -- [{time, text}]  (DESKRIPSI)
  officer_new text, officer_old text, commander text,   -- Petugas jaga baru / lama / Komandan regu
  note text,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(), updated_at timestamptz not null default now(),
  unique (unit_id, date, shift, location)
);

create table if not exists public.sec_pi_logs (
  id uuid primary key default gen_random_uuid(),
  unit_id text not null references public.units(id),
  date date not null,
  shift text not null default 'Pagi' check (shift in ('Pagi','Malam')),
  location text not null,
  on_duty text,                            -- PERSONIL ON DUTY
  entries jsonb not null default '[]',     -- [{time_in, name, item_in, item_out, time_out, note}]
  officer_new text, officer_old text, commander text,
  note text,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(), updated_at timestamptz not null default now(),
  unique (unit_id, date, shift, location)
);

create table if not exists public.sec_hhmd_daily (
  id uuid primary key default gen_random_uuid(),
  unit_id text not null references public.units(id),
  facility_id uuid references public.sec_facilities(id) on delete set null,
  date date not null,
  test_time time,
  operator text not null default 'AIRNAV CABANG TARAKAN',  -- Nama Operator Penerbangan
  location text not null,                  -- Lokasi Penempatan/Gedung: TOWER / APP
  brand_type text,                         -- Merk/Tipe/Nomor Seri
  cert text,                               -- Nomor dan Tanggal Sertifikat
  test1 boolean,                           -- TEST 1 (alat uji OTP)
  test4 boolean,                           -- Alarm indicator (suara/audible)
  test5 boolean,                           -- Switch on/off
  result text generated always as (case when test1 and test4 and test5 then 'PASS' when test1 is null and test4 is null and test5 is null then null else 'FAIL' end) stored,
  note text,                               -- CATATAN
  personnel text,                          -- Personel Fasilitas Keamanan Penerbangan (satu nama per baris)
  created_at timestamptz not null default now(), created_by uuid default auth.uid(), updated_at timestamptz not null default now(),
  unique (unit_id, date, location)
);

do $$
declare r record;
begin
  for r in select * from (values ('sec_daily_logs','SECLOG'),('sec_pi_logs','SECLOG'),('sec_hhmd_daily','SECLOG')) as v(t, m) loop
    execute format('alter table public.%I enable row level security', r.t);
    execute format('drop policy if exists kks_sel on public.%I', r.t);
    execute format('drop policy if exists kks_ins on public.%I', r.t);
    execute format('drop policy if exists kks_upd on public.%I', r.t);
    execute format('drop policy if exists kks_del on public.%I', r.t);
    execute format('create policy kks_sel on public.%I for select to authenticated using (public.can(%L,''R'',unit_id))', r.t, r.m);
    execute format('create policy kks_ins on public.%I for insert to authenticated with check (public.can(%L,''C'',unit_id))', r.t, r.m);
    execute format('create policy kks_upd on public.%I for update to authenticated using (public.can(%L,''U'',unit_id) or public.can(%L,''A'',unit_id)) with check (public.can(%L,''U'',unit_id) or public.can(%L,''A'',unit_id))', r.t, r.m, r.m, r.m, r.m);
    execute format('create policy kks_del on public.%I for delete to authenticated using (public.can(%L,''D'',unit_id))', r.t, r.m);
    execute format('drop trigger if exists trg_updated_at on public.%I', r.t);
    execute format('create trigger trg_updated_at before update on public.%I for each row execute function public.set_updated_at()', r.t);
    execute format('drop trigger if exists trg_log on public.%I', r.t);
    execute format('create trigger trg_log after insert or update or delete on public.%I for each row execute function public.log_activity()', r.t);
    execute format('create index if not exists %I on public.%I (unit_id, date)', r.t || '_unit_date_idx', r.t);
  end loop;
end $$;

-- Program kerja: "Safety Patrol rutin" tidak lagi punya menu sumber (menu safety patrol dilepas) -> realisasi dicentang manual.
update public.work_programs set auto_source = array_remove(auto_source, 'PATROL') where 'PATROL' = any(auto_source);

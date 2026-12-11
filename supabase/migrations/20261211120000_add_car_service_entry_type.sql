alter table public.car_services
  add column if not exists entry_type text not null default 'service';

alter table public.car_services
  drop constraint if exists car_services_entry_type_check;

alter table public.car_services
  add constraint car_services_entry_type_check
  check (entry_type in ('service', 'inspection'));

create index if not exists car_services_entry_type_idx
  on public.car_services (entry_type);

notify pgrst, 'reload schema';

-- PARKWISE V5 DATABASE
create extension if not exists pgcrypto;

create table if not exists public.parking_slots(
 slot_code text primary key check(slot_code in ('A1','A2','A3')),
 status text not null default 'free' check(status in ('free','reserved','occupied','maintenance')),
 distance_cm numeric,
 sensor_ok boolean not null default false,
 updated_at timestamptz not null default now(),
 clear_count integer not null default 0
);
insert into public.parking_slots(slot_code,status,sensor_ok) values
 ('A1','free',false),('A2','free',false),('A3','free',false)
on conflict(slot_code) do nothing;

create table if not exists public.parking_tickets(
 id uuid primary key default gen_random_uuid(),
 ticket_code text unique not null default upper(substr(encode(gen_random_bytes(6),'hex'),1,10)),
 slot_code text not null references public.parking_slots(slot_code),
 status text not null default 'reserved' check(status in ('reserved','parked','completed','cancelled')),
 created_at timestamptz not null default now()
);

create table if not exists public.servo_commands(
 id bigint generated always as identity primary key,
 action text not null check(action in ('open','close')),
 status text not null default 'pending' check(status in ('pending','processing','done','failed')),
 created_at timestamptz not null default now()
);

create or replace function public.create_parking_ticket(p_slot_code text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare s public.parking_slots%rowtype; t public.parking_tickets%rowtype;
begin
 select * into s from parking_slots where slot_code=p_slot_code for update;
 if not found then raise exception 'Slot tidak ditemukan'; end if;
 if s.status <> 'free' or s.sensor_ok=false then raise exception 'Slot tidak tersedia atau sensor belum aktif'; end if;
 insert into parking_tickets(slot_code,status) values(p_slot_code,'reserved') returning * into t;
 update parking_slots set status='reserved',updated_at=now(),clear_count=0 where slot_code=p_slot_code;
 insert into servo_commands(action,status) values('open','pending');
 return jsonb_build_object('ticket_code',t.ticket_code,'slot_code',t.slot_code,'status',t.status,'created_at',t.created_at);
end; $$;

create or replace function public.apply_sensor_reading(p_slot_code text,p_distance_cm numeric,p_sensor_ok boolean)
returns void language plpgsql security definer set search_path=public as $$
declare s public.parking_slots%rowtype;
begin
 select * into s from parking_slots where slot_code=p_slot_code for update;
 if not found then return; end if;
 if p_sensor_ok=false or p_distance_cm is null or p_distance_cm<1 or p_distance_cm>400 then
  update parking_slots set sensor_ok=false,updated_at=now() where slot_code=p_slot_code;
  return;
 end if;
 if p_distance_cm<=20 then
  update parking_slots set sensor_ok=true,distance_cm=p_distance_cm,status='occupied',clear_count=0,updated_at=now() where slot_code=p_slot_code;
  update parking_tickets set status='parked' where id=(select id from parking_tickets where slot_code=p_slot_code and status='reserved' order by created_at desc limit 1);
 else
  if s.status='occupied' then
   update parking_slots set sensor_ok=true,distance_cm=p_distance_cm,clear_count=clear_count+1,
    status=case when clear_count>=2 then 'free' else 'occupied' end,updated_at=now() where slot_code=p_slot_code;
   if s.clear_count>=2 then update parking_tickets set status='completed' where slot_code=p_slot_code and status='parked'; end if;
  else
   update parking_slots set sensor_ok=true,distance_cm=p_distance_cm,updated_at=now() where slot_code=p_slot_code;
  end if;
 end if;
end; $$;

alter table public.parking_slots enable row level security;
alter table public.parking_tickets enable row level security;
alter table public.servo_commands enable row level security;
revoke all on public.parking_slots,public.parking_tickets,public.servo_commands from anon,authenticated;
grant execute on function public.create_parking_ticket(text) to service_role;
grant execute on function public.apply_sensor_reading(text,numeric,boolean) to service_role;

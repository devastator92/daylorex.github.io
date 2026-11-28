-- Ejecutar una vez en un proyecto Supabase nuevo.
create table public.ev_admins(uid uuid primary key references auth.users(id));
create table public.ev_settings(id boolean primary key default true check(id), opened boolean not null default false);
insert into public.ev_settings values(true,false);
create table public.ev_guards(rut text primary key, name text not null, voted boolean not null default false);
create table public.ev_ballots(id uuid primary key default gen_random_uuid(), scores integer[] not null, comments text[] not null);
alter table public.ev_admins enable row level security;
alter table public.ev_settings enable row level security;
alter table public.ev_guards enable row level security;
alter table public.ev_ballots enable row level security;
revoke all on public.ev_admins,public.ev_settings,public.ev_guards,public.ev_ballots from anon,authenticated;
create function public.ev_check() returns void language plpgsql security definer set search_path='' as $$begin
if not exists(select 1 from public.ev_admins where uid=auth.uid()) then raise exception 'Acceso denegado'; end if; end$$;
create function public.ev_enter(p_rut text) returns text language plpgsql security definer set search_path='' as $$declare n text;begin
if not (select opened from public.ev_settings) then raise exception 'Encuesta cerrada'; end if;
select name into n from public.ev_guards where rut=p_rut and not voted;
if n is null then raise exception 'RUT no habilitado o ya utilizado'; end if; return n;end$$;
create function public.ev_submit(p_rut text,p_scores integer[],p_comments text[]) returns void language plpgsql security definer set search_path='' as $$begin
if not (select opened from public.ev_settings where id for share) then raise exception 'Encuesta cerrada'; end if;
if coalesce(cardinality(p_scores),0)<>13 or array_ndims(p_scores)<>1 or exists(select 1 from unnest(p_scores) s where s is null or s<0 or s>5) or coalesce(cardinality(p_comments),0)<>4 or array_ndims(p_comments)<>1 or exists(select 1 from unnest(p_comments) c where c is null or length(c)>1000) then raise exception 'Respuestas inválidas'; end if;
update public.ev_guards set voted=true where rut=p_rut and not voted;
if not found then raise exception 'RUT no habilitado o ya utilizado'; end if;
insert into public.ev_ballots(scores,comments) values(p_scores,p_comments);end$$;
create function public.ev_guard(p_rut text,p_name text) returns void language plpgsql security definer set search_path='' as $$begin perform public.ev_check();
if p_rut !~ '^[0-9]{7,8}[0-9K]$' or length(trim(p_name)) not between 1 and 150 then raise exception 'Datos inválidos'; end if;
insert into public.ev_guards(rut,name) values(p_rut,trim(p_name)) on conflict(rut) do update set name=excluded.name;end$$;
create function public.ev_delete(p_rut text) returns void language plpgsql security definer set search_path='' as $$begin perform public.ev_check();delete from public.ev_guards where rut=p_rut and not voted;end$$;
create function public.ev_open(p_open boolean) returns void language plpgsql security definer set search_path='' as $$begin perform public.ev_check();update public.ev_settings set opened=p_open;end$$;
create function public.ev_admin() returns jsonb language plpgsql security definer set search_path='' as $$declare n integer;begin perform public.ev_check();select count(*) into n from public.ev_ballots;
return jsonb_build_object('open',(select opened from public.ev_settings),'guards',coalesce((select jsonb_agg(to_jsonb(g) order by name) from public.ev_guards g),'[]'::jsonb),
'counts',(select jsonb_agg((select jsonb_agg(case when n>=3 then (select count(*) from public.ev_ballots b where b.scores[i]=j) else 0 end order by j) from generate_series(0,5) j) order by i) from generate_series(1,13) i),
'comments',(select jsonb_agg(coalesce((select jsonb_agg(b.comments[i] order by random()) from public.ev_ballots b where n>=3 and b.comments[i]<>''),'[]'::jsonb) order by i) from generate_series(1,4) i));end$$;
revoke execute on function public.ev_check(),public.ev_enter(text),public.ev_submit(text,integer[],text[]),public.ev_guard(text,text),public.ev_delete(text),public.ev_open(boolean),public.ev_admin() from public,anon,authenticated;
grant execute on function public.ev_enter(text),public.ev_submit(text,integer[],text[]) to anon,authenticated;
grant execute on function public.ev_guard(text,text),public.ev_delete(text),public.ev_open(boolean),public.ev_admin() to authenticated;

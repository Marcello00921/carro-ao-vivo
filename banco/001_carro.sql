-- Carro ao vivo, versão 15. NÃO APLICADO: rodar só depois do ok do dono. Volta: 001_volta.sql.
-- Mexe apenas no esquema carro e em public.carro_envia. Pode rodar mais de uma vez.
begin;

-- O que não pode sumir em 7 dias: puxadas, viagens, módulos, mapa e respostas.
create table if not exists carro.guardado (
  tipo text not null check (tipo in ('puxada', 'viagem_fim', 'modulos', 'mapa', 'info', 'resp', 'estudo')),
  em bigint not null,
  t timestamptz not null default now(),
  d jsonb not null,
  primary key (tipo, em)
);
-- A última situação numa linha só, para a consulta sair na hora.
create table if not exists carro.estado (
  id smallint primary key default 1 check (id = 1),
  t timestamptz not null default now(),
  d jsonb not null default '{}'::jsonb,
  laudo jsonb,
  laudo_t timestamptz
);
alter table carro.guardado enable row level security;
alter table carro.estado enable row level security;
revoke all on carro.guardado, carro.estado from public, anon, authenticated;

create or replace function public.carro_envia(chave text, dados jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare novo bigint; ped jsonb; k text; x jsonb; quando bigint; hist jsonb;
begin
  if not exists (select 1 from carro.chaves c
                 where c.hash = encode(sha256(convert_to(coalesce(chave, ''), 'UTF8')), 'hex')) then
    raise exception 'chave invalida' using errcode = '42501';
  end if;
  if dados is null or jsonb_typeof(dados) <> 'object' or length(dados::text) > 40000 then
    raise exception 'dados invalidos' using errcode = '22023';
  end if;
  -- Celular novo ou memória apagada: devolve as puxadas e viagens guardadas, sem gravar nada.
  if dados ? 'historico' then
    select jsonb_build_object(
      'puxadas', coalesce((select jsonb_agg(g.d order by g.em) from (select em, d from carro.guardado where tipo = 'puxada' order by em desc limit 40) g), '[]'::jsonb),
      'viagens', coalesce((select jsonb_agg(g.d order by g.em) from (select em, d from carro.guardado where tipo = 'viagem_fim' order by em desc limit 100) g), '[]'::jsonb)) into hist;
    return jsonb_build_object('v', 2, 'h', hist);
  end if;
  if exists (select 1 from carro.leituras l where l.t > now() - interval '800 milliseconds') then
    raise exception 'rapido demais' using errcode = 'PT429';
  end if;
  insert into carro.leituras(d) values (dados) returning id into novo;
  foreach k in array array['puxada', 'viagem_fim', 'modulos', 'mapa', 'info', 'resp', 'estudo'] loop
    x := dados -> k;
    if jsonb_typeof(x) = 'object' then
      quando := case when x ->> 'em' ~ '^[0-9]{1,15}$' then (x ->> 'em')::bigint else (extract(epoch from clock_timestamp()) * 1000)::bigint end;
      -- O mesmo dado pode chegar duas vezes quando a internet cai no meio: fica um só.
      insert into carro.guardado(tipo, em, d) values (k, quando, x) on conflict (tipo, em) do update set d = excluded.d, t = now();
    end if;
  end loop;
  -- Envio atrasado não troca a situação atual.
  if jsonb_typeof(dados -> 'parecer') = 'array' and not dados ? 'atrasado' then
    insert into carro.estado as e (id, t, d, laudo, laudo_t)
      values (1, now(), dados - array['am', 'mapa', 'modulos', 'info', 'resp', 'puxada', 'viagem_fim', 'estudo', 'laudo', 'dids'], dados -> 'laudo', case when dados ? 'laudo' then now() end)
      on conflict (id) do update set t = excluded.t, d = excluded.d, laudo = coalesce(excluded.laudo, e.laudo), laudo_t = coalesce(excluded.laudo_t, e.laudo_t);
  end if;
  if novo % 100 = 0 then
    delete from carro.leituras l where l.t < now() - interval '7 days' or l.id < novo - 30000;
  end if;
  if (dados #>> '{resp,id}') ~ '^[0-9]{1,15}$' then
    update carro.pedidos p set feito = now() where p.id = (dados #>> '{resp,id}')::bigint and p.feito is null;
  end if;
  select jsonb_build_object('p', jsonb_build_object('id', p.id, 'c', p.codigos)) into ped
    from carro.pedidos p where p.feito is null and p.criado > now() - interval '30 minutes' order by p.id limit 1;
  return coalesce(ped, '{}'::jsonb) || '{"v": 2}'::jsonb;
end $function$;

-- A consulta única: select carro.parecer();
create or replace function carro.parecer() returns jsonb language sql stable set search_path to '' as $function$
  select jsonb_build_object(
    'atraso_s', round(extract(epoch from now() - e.t)), 'ao_vivo', now() - e.t < interval '10 seconds',
    'frase', e.d -> 'frase', 'agora', e.d - array['parecer', 'frase', 'viagem', 'falhas'], 'codigos', e.d -> 'falhas', 'viagem', e.d -> 'viagem',
    'parecer', e.d -> 'parecer', 'laudo', e.laudo, 'laudo_atraso_s', round(extract(epoch from now() - e.laudo_t)),
    'ultima_puxada', (select g.d - array['l', 'c'] from carro.guardado g where g.tipo = 'puxada' order by g.em desc limit 1),
    'modulos', (select g.d from carro.guardado g where g.tipo = 'modulos' order by g.em desc limit 1))
  from carro.estado e where e.id = 1
$function$;
revoke all on function carro.parecer() from public;

-- Traz para a guarda o que já chegou e ainda não venceu.
insert into carro.guardado(tipo, em, t, d)
  select distinct on (k.tipo, q.em) k.tipo, q.em, l.t, l.d -> k.tipo
  from carro.leituras l cross join (values ('modulos'), ('mapa'), ('info'), ('resp')) k(tipo)
  cross join lateral (select case when l.d -> k.tipo ->> 'em' ~ '^[0-9]{1,15}$' then (l.d -> k.tipo ->> 'em')::bigint else (extract(epoch from l.t) * 1000)::bigint end em) q
  where jsonb_typeof(l.d -> k.tipo) = 'object'
  order by k.tipo, q.em, l.id
on conflict (tipo, em) do nothing;

commit;

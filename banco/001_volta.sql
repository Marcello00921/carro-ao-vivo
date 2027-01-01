-- Volta da 001: devolve public.carro_envia como estava. Não apaga dado guardado.
begin;
create or replace function public.carro_envia(chave text, dados jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare novo bigint; ped jsonb;
begin
  if not exists (select 1 from carro.chaves c
                 where c.hash = encode(sha256(convert_to(coalesce(chave, ''), 'UTF8')), 'hex')) then
    raise exception 'chave invalida' using errcode = '42501';
  end if;
  if dados is null or jsonb_typeof(dados) <> 'object' or length(dados::text) > 40000 then
    raise exception 'dados invalidos' using errcode = '22023';
  end if;
  if exists (select 1 from carro.leituras l where l.t > now() - interval '800 milliseconds') then
    raise exception 'rapido demais' using errcode = 'PT429';
  end if;
  insert into carro.leituras(d) values (dados) returning id into novo;
  if novo % 100 = 0 then
    delete from carro.leituras l where l.t < now() - interval '7 days' or l.id < novo - 30000;
  end if;
  if (dados #>> '{resp,id}') ~ '^[0-9]{1,15}$' then
    update carro.pedidos p set feito = now() where p.id = (dados #>> '{resp,id}')::bigint and p.feito is null;
  end if;
  select jsonb_build_object('p', jsonb_build_object('id', p.id, 'c', p.codigos)) into ped
    from carro.pedidos p where p.feito is null and p.criado > now() - interval '30 minutes' order by p.id limit 1;
  return coalesce(ped, '{}'::jsonb);
end $function$;
drop function if exists carro.parecer();
drop table if exists carro.estado;
-- carro.guardado fica: tem puxadas e viagens que não existem em outro lugar.
commit;

// =====================================================================
// Dashboard.js  -  Tela inicial: indicadores do mes (RF07), alertas de
// estoque (RF05) e vacinas (RF03) e relatorios simples (RF08 / UC06)
// =====================================================================
import React from 'react';
import { Text, View } from 'react-native';
import { useLista } from './supabase';
import { Barras, Cartao, Indicador, Logo, Selo, Tela, Titulo, Vazio } from './ui';
import {
  STATUS_PRODUTIVO,
  cores,
  isoParaBr,
  mesAtual,
  moeda,
  nomeMes,
  numero,
  rotuloAnimal,
  situacaoSecagem,
  situacaoVacina,
  somaDias,
  hojeIso,
} from './util';

const soma = (lista, campo) => lista.reduce((t, i) => t + (Number(i[campo]) || 0), 0);

export default function Dashboard() {
  const animais = useLista('animais');
  const producao = useLista('producao_leite');
  const lancamentos = useLista('lancamentos_financeiros');
  const insumos = useLista('insumos');
  const vacinas = useLista('vacinas_aplicadas', { select: '*, animais(brinco_numero, nome)' });

  const todas = [animais, producao, lancamentos, insumos, vacinas];
  const carregando = todas.some((l) => l.carregando);
  const offline = todas.some((l) => l.offline);
  const erro = todas.map((l) => l.erro).find(Boolean);
  const atualizar = () => todas.forEach((l) => l.recarregar());

  // ---- Indicadores do mes atual ----
  const mes = mesAtual();
  const doMes = (iso) => (iso || '').slice(0, 7) === mes;
  const litrosMes = soma(producao.dados.filter((p) => doMes(p.data)), 'litros');
  const receita = soma(lancamentos.dados.filter((l) => l.tipo === 'E' && doMes(l.data)), 'valor');
  const custos = soma(lancamentos.dados.filter((l) => l.tipo === 'S' && doMes(l.data)), 'valor');
  const lucro = receita - custos;
  const totalAnimais = animais.dados.length;
  const prenhes = animais.dados.filter((a) => a.estado_reprodutivo === 'Prenhe').length;

  // ---- Alertas ----
  const estoqueBaixo = insumos.dados.filter((i) => Number(i.quantidade) <= Number(i.qtd_minima));
  const vacinasPendentes = vacinas.dados
    .map((v) => ({ v, s: situacaoVacina(v) }))
    .filter((x) => x.s.pendente)
    .sort((a, b) => (a.v.data_aplicacao < b.v.data_aplicacao ? -1 : 1));

  const secagens = animais.dados
    .map((a) => ({ a, s: situacaoSecagem(a) }))
    .filter((x) => x.s && x.s.pendente)
    .sort((x, y) => (x.s.secar < y.s.secar ? -1 : 1));

  // ---- Relatorios (RF08) ----
  const hoje = hojeIso();
  const ultimos7 = [6, 5, 4, 3, 2, 1, 0].map((i) => {
    const dia = somaDias(hoje, -i);
    return {
      rotulo: isoParaBr(dia).slice(0, 5),
      valor: soma(producao.dados.filter((p) => p.data === dia), 'litros'),
    };
  });
  const porStatus = STATUS_PRODUTIVO.map((s) => ({
    rotulo: s.rotulo,
    valor: animais.dados.filter((a) => a.status_produtivo === s.valor).length,
  }));

  return (
    <Tela carregando={carregando} aoAtualizar={atualizar} offline={offline} erro={erro}>
      <View style={{ alignItems: 'center', marginBottom: 8 }}>
        <Logo tamanho={96} />
        <Text style={{ fontSize: 26, fontWeight: '800', color: cores.verde }}>MetaLeite</Text>
        <Text style={{ color: cores.suave }}>{nomeMes(mes)}</Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Indicador rotulo="Produção do mês" valor={`${numero(litrosMes)} L`} />
        <Indicador rotulo="Receita do mês" valor={moeda(receita)} />
        <Indicador rotulo="Custos do mês" valor={moeda(custos)} cor={cores.vermelho} />
        <Indicador
          rotulo="Lucro do mês"
          valor={moeda(lucro)}
          cor={lucro >= 0 ? cores.verdeMedio : cores.vermelho}
          fundo={lucro >= 0 ? cores.verdeClaro : cores.vermelhoClaro}
        />
        <Indicador rotulo="Animais" valor={String(totalAnimais)} />
        <Indicador rotulo="Prenhes" valor={String(prenhes)} />
      </View>

      <Titulo>⚠️ Alertas de estoque</Titulo>
      {estoqueBaixo.length === 0 ? (
        <Vazio texto="Nenhum insumo abaixo do mínimo." />
      ) : (
        estoqueBaixo.map((i) => (
          <Cartao key={i.id} estilo={{ backgroundColor: cores.vermelhoClaro, borderColor: cores.vermelho }}>
            <Text style={{ fontWeight: '700', color: cores.texto }}>{i.nome}</Text>
            <Text style={{ color: cores.vermelho }}>
              Restam {numero(i.quantidade)} {i.unidade_medida} (mínimo {numero(i.qtd_minima)})
            </Text>
          </Cartao>
        ))
      )}

      <Titulo>💉 Vacinas e reforços pendentes</Titulo>
      {vacinasPendentes.length === 0 ? (
        <Vazio texto="Nenhuma vacina pendente para os próximos 7 dias." />
      ) : (
        vacinasPendentes.map(({ v, s }) => (
          <Cartao key={v.id}>
            <Text style={{ fontWeight: '700', color: cores.texto }}>
              {v.nome_vacina} · {rotuloAnimal(v.animais)}
            </Text>
            <View style={{ marginTop: 6 }}>
              <Selo texto={s.texto} cor={s.cor} fundo={s.fundo} />
            </View>
          </Cartao>
        ))
      )}

      <Titulo>🕒 Período seco (secagem das vacas prenhes)</Titulo>
      {secagens.length === 0 ? (
        <Vazio texto="Nenhuma vaca para secar nos próximos 15 dias." />
      ) : (
        secagens.map(({ a, s }) => (
          <Cartao key={a.id}>
            <Text style={{ fontWeight: '700', color: cores.texto }}>{rotuloAnimal(a)}</Text>
            <Text style={{ color: cores.suave, marginTop: 2 }}>
              Parto previsto: {isoParaBr(s.parto)} · Secar em: {isoParaBr(s.secar)}
            </Text>
            <View style={{ marginTop: 6 }}>
              <Selo texto={s.texto} cor={s.cor} fundo={s.fundo} />
            </View>
          </Cartao>
        ))
      )}

      <Titulo>📊 Relatório: produção dos últimos 7 dias</Titulo>
      <Cartao>
        <Barras itens={ultimos7} formatar={(v) => `${numero(v)} L`} />
      </Cartao>

      <Titulo>📊 Relatório: rebanho por categoria</Titulo>
      <Cartao>
        <Barras itens={porStatus} formatar={(v) => `${v} animal(is)`} />
      </Cartao>

      <Titulo>📊 Relatório: receitas x custos do mês</Titulo>
      <Cartao>
        <Barras
          itens={[
            { rotulo: 'Receitas', valor: receita, cor: cores.verdeMedio },
            { rotulo: 'Custos', valor: custos, cor: cores.vermelho },
          ]}
          formatar={moeda}
        />
      </Cartao>
    </Tela>
  );
}

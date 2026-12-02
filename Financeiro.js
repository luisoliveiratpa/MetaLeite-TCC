// =====================================================================
// Financeiro.js  -  Lancamentos de entradas e saidas e balanco mensal
// (RF06, RF07)
// =====================================================================
import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { supabase, useLista } from './supabase';
import { Botao, Campo, Cartao, Chips, Formulario, Indicador, Tela, Vazio } from './ui';
import Desempenho from './Desempenho';
import {
  aviso,
  brParaIso,
  confirmar,
  cores,
  hojeIso,
  isoParaBr,
  lerNumero,
  maskData,
  mesAtual,
  moeda,
  nomeMes,
  numero,
  somaMes,
  traduzErro,
} from './util';

// Mesma descricao (sem diferenciar maiusculas, acentos e espacos) = mesmo grupo
const chaveDescricao = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const SUGESTOES = {
  E: ['Venda de leite', 'Venda de animal', 'Outras receitas'],
  S: ['Compra de ração', 'Medicamentos', 'Energia', 'Manutenção', 'Mão de obra', 'Outras despesas'],
};

// Abas do topo: Lancamentos | Por animal
function AbasFinanceiro({ valor, aoEscolher }) {
  return (
    <Chips
      opcoes={[
        { valor: 'lanc', rotulo: '💰 Lançamentos' },
        { valor: 'animal', rotulo: '🐄 Por animal' },
      ]}
      valor={valor}
      aoEscolher={aoEscolher}
    />
  );
}

export default function Financeiro() {
  const [aba, setAba] = useState('lanc');
  const topo = <AbasFinanceiro valor={aba} aoEscolher={setAba} />;
  return aba === 'lanc' ? <Lancamentos topo={topo} /> : <Desempenho topo={topo} />;
}

function Lancamentos({ topo }) {
  const { dados, carregando, erro, offline, recarregar } = useLista('lancamentos_financeiros', {
    ordem: 'data',
    asc: false,
  });
  const [mes, setMes] = useState(mesAtual());
  const [abertos, setAbertos] = useState({}); // grupos expandidos
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState({ tipo: 'E', valor: '', descricao: '', data: '' });
  const set = (campo) => (valor) => setF((ant) => ({ ...ant, [campo]: valor }));

  const abrirNovo = () => {
    setEditando(null);
    setF({ tipo: 'E', valor: '', descricao: '', data: isoParaBr(hojeIso()) });
    setAberto(true);
  };
  const abrirEdicao = (l) => {
    setEditando(l);
    setF({ tipo: l.tipo, valor: numero(l.valor), descricao: l.descricao, data: isoParaBr(l.data) });
    setAberto(true);
  };

  const salvar = async () => {
    const valor = lerNumero(f.valor);
    if (!(valor > 0)) return aviso('Atenção', 'Informe um valor maior que zero.');
    if (!f.descricao.trim()) return aviso('Atenção', 'Informe a descrição do lançamento.');
    const dataIso = brParaIso(f.data);
    if (!dataIso) return aviso('Atenção', 'Data inválida. Use DD/MM/AAAA.');
    const registro = { tipo: f.tipo, valor, descricao: f.descricao.trim(), data: dataIso };
    setSalvando(true);
    const { error } = editando
      ? await supabase.from('lancamentos_financeiros').update(registro).eq('id', editando.id)
      : await supabase.from('lancamentos_financeiros').insert(registro);
    setSalvando(false);
    if (error) return aviso('Erro ao salvar', traduzErro(error));
    setAberto(false);
    recarregar();
  };

  const excluir = () => {
    confirmar('Excluir lançamento', 'Deseja apagar este lançamento?', async () => {
      const { error } = await supabase.from('lancamentos_financeiros').delete().eq('id', editando.id);
      if (error) return aviso('Erro ao excluir', traduzErro(error));
      setAberto(false);
      recarregar();
    });
  };

  const doMes = dados.filter((l) => (l.data || '').slice(0, 7) === mes);
  const receitas = doMes.filter((l) => l.tipo === 'E').reduce((t, l) => t + Number(l.valor), 0);
  const despesas = doMes.filter((l) => l.tipo === 'S').reduce((t, l) => t + Number(l.valor), 0);
  const saldo = receitas - despesas;

  // Consolida lancamentos do mes com a mesma descricao (e mesmo tipo)
  const mapaGrupos = {};
  doMes.forEach((l) => {
    const chave = `${l.tipo}|${chaveDescricao(l.descricao)}`;
    if (!mapaGrupos[chave]) mapaGrupos[chave] = { chave, tipo: l.tipo, descricao: l.descricao, total: 0, itens: [] };
    mapaGrupos[chave].total += Number(l.valor) || 0;
    mapaGrupos[chave].itens.push(l);
  });
  const grupos = Object.values(mapaGrupos).sort((a, b) => ((a.itens[0].data || '') < (b.itens[0].data || '') ? 1 : -1));

  return (
    <Tela carregando={carregando} aoAtualizar={recarregar} offline={offline} erro={erro} aoAdicionar={abrirNovo}>
      {topo}
      {/* Seletor de mes */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <TouchableOpacity onPress={() => setMes(somaMes(mes, -1))} style={{ padding: 10 }}>
          <Text style={{ fontSize: 22, color: cores.verde }}>◀</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 17, fontWeight: '800', color: cores.texto }}>{nomeMes(mes)}</Text>
        <TouchableOpacity onPress={() => setMes(somaMes(mes, 1))} style={{ padding: 10 }}>
          <Text style={{ fontSize: 22, color: cores.verde }}>▶</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Indicador rotulo="Receitas" valor={moeda(receitas)} />
        <Indicador rotulo="Despesas" valor={moeda(despesas)} cor={cores.vermelho} />
      </View>
      <Indicador
        largo
        rotulo="Saldo do mês"
        valor={moeda(saldo)}
        cor={saldo >= 0 ? cores.verdeMedio : cores.vermelho}
        fundo={saldo >= 0 ? cores.verdeClaro : cores.vermelhoClaro}
      />

      {doMes.length === 0 && !carregando ? (
        <Vazio texto="Nenhum lançamento neste mês. Toque no + para lançar." />
      ) : null}

      {grupos.map((g) => {
        const cor = g.tipo === 'E' ? cores.verdeMedio : cores.vermelho;
        const sinal = g.tipo === 'E' ? '+' : '-';
        const unico = g.itens.length === 1;
        const expandido = !!abertos[g.chave];
        return (
          <View key={g.chave}>
            <Cartao
              aoPressionar={() =>
                unico ? abrirEdicao(g.itens[0]) : setAbertos((ant) => ({ ...ant, [g.chave]: !ant[g.chave] }))
              }
              estilo={expandido ? { marginBottom: 4 } : null}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: cores.texto }}>
                    {g.tipo === 'E' ? '⬆️' : '⬇️'} {g.descricao}
                  </Text>
                  <Text style={{ color: cores.suave, marginTop: 2 }}>
                    {unico
                      ? isoParaBr(g.itens[0].data)
                      : `${expandido ? '▾' : '▸'} ${g.itens.length} lançamentos · toque para ${expandido ? 'recolher' : 'ver'}`}
                  </Text>
                </View>
                <Text style={{ fontSize: 18, fontWeight: '800', color: cor }}>
                  {sinal} {moeda(g.total)}
                </Text>
              </View>
            </Cartao>
            {expandido
              ? g.itens.map((l) => (
                  <TouchableOpacity
                    key={l.id}
                    onPress={() => abrirEdicao(l)}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginLeft: 16,
                      marginBottom: 6,
                      paddingVertical: 10,
                      paddingHorizontal: 12,
                      backgroundColor: '#FFFFFF',
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: cores.borda,
                    }}
                  >
                    <Text style={{ color: cores.texto }}>{isoParaBr(l.data)}</Text>
                    <Text style={{ fontWeight: '700', color: cor }}>
                      {sinal} {moeda(l.valor)}
                    </Text>
                  </TouchableOpacity>
                ))
              : null}
            {expandido ? <View style={{ height: 6 }} /> : null}
          </View>
        );
      })}

      <Formulario
        visivel={aberto}
        titulo={editando ? 'Editar lançamento' : 'Novo lançamento'}
        aoFechar={() => setAberto(false)}
        aoSalvar={salvar}
        salvando={salvando}
        extra={
          editando ? (
            <View style={{ marginTop: 8 }}>
              <Botao titulo="Excluir lançamento" tipo="perigo" pequeno aoPressionar={excluir} />
            </View>
          ) : null
        }
      >
        <Chips
          rotulo="Tipo"
          opcoes={[
            { valor: 'E', rotulo: '⬆️ Entrada (receita)' },
            { valor: 'S', rotulo: '⬇️ Saída (despesa)' },
          ]}
          valor={f.tipo}
          aoEscolher={set('tipo')}
        />
        <Campo
          rotulo="Valor (R$)"
          value={f.valor}
          onChangeText={set('valor')}
          placeholder="Ex.: 137,50"
          keyboardType="decimal-pad"
        />
        <Chips rotulo="Descrição" opcoes={SUGESTOES[f.tipo]} valor={f.descricao} aoEscolher={set('descricao')} />
        <Campo value={f.descricao} onChangeText={set('descricao')} placeholder="ou digite a descrição" />
        <Campo
          rotulo="Data"
          value={f.data}
          onChangeText={(t) => set('data')(maskData(t))}
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
        />
      </Formulario>
    </Tela>
  );
}

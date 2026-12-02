// =====================================================================
// Desempenho.js  -  Desempenho por animal (aba "Por animal" de Financas)
// Estima, por vaca, receita (litros x preco do litro) menos o custo de
// alimentacao (racao proporcional ao leite + volumoso fixo por dia).
// Os valores sao ESTIMATIVAS baseadas nos parametros do produtor.
// =====================================================================
import React, { useState } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { supabase, useLista } from './supabase';
import { Botao, Campo, Cartao, Chips, Formulario, Indicador, Tela, Vazio } from './ui';
import { aviso, cores, lerNumero, mesAtual, moeda, nomeMes, numero, rotuloAnimal, somaMes, traduzErro } from './util';

const PADRAO = { preco_litro: 0, litros_por_kg_racao: 3, preco_kg_racao: 0, kg_volumoso_dia: 0, preco_kg_volumoso: 0 };

// Janela que sobe da parte de baixo (detalhe do animal)
function Folha({ visivel, titulo, aoFechar, children }) {
  return (
    <Modal visible={visivel} animationType="slide" transparent onRequestClose={aoFechar}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderTopLeftRadius: 22,
            borderTopRightRadius: 22,
            padding: 18,
            maxHeight: '92%',
            width: '100%',
            maxWidth: 640,
            alignSelf: 'center',
          }}
        >
          <Text style={{ fontSize: 20, fontWeight: '800', color: cores.verde, marginBottom: 12 }}>{titulo}</Text>
          <ScrollView>{children}</ScrollView>
          <View style={{ marginTop: 12 }}>
            <Botao titulo="Fechar" tipo="neutro" aoPressionar={aoFechar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Linha({ rotulo, valor, destaque, cor }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 9,
        borderBottomWidth: 1,
        borderBottomColor: cores.borda,
      }}
    >
      <Text style={{ color: cores.texto, flex: 1, paddingRight: 8, fontWeight: destaque ? '800' : '400' }}>{rotulo}</Text>
      <Text style={{ color: cor || cores.texto, fontWeight: destaque ? '800' : '700' }}>{valor}</Text>
    </View>
  );
}

export default function Desempenho({ topo }) {
  const animais = useLista('animais', { ordem: 'brinco_numero', asc: true });
  const prod = useLista('producao_leite', { ordem: 'data', asc: false });
  const params = useLista('parametros_desempenho');

  const [mes, setMes] = useState(mesAtual());
  const [periodo, setPeriodo] = useState('mes'); // 'mes' | 'total'
  const [detalhe, setDetalhe] = useState(null);
  const [abrirParams, setAbrirParams] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState({});
  const set = (campo) => (valor) => setF((ant) => ({ ...ant, [campo]: valor }));

  const carregando = animais.carregando || prod.carregando || params.carregando;
  const atualizar = () => {
    animais.recarregar();
    prod.recarregar();
    params.recarregar();
  };

  const linhaParams = params.dados[0] || null;
  const p = { ...PADRAO, ...(linhaParams || {}) };
  const num = (v) => Number(v) || 0;
  const semParametros = !linhaParams || (num(p.preco_litro) === 0 && num(p.preco_kg_racao) === 0 && num(p.kg_volumoso_dia) === 0);

  const abrirParametros = () => {
    setF({
      preco_litro: numero(p.preco_litro),
      litros_por_kg_racao: numero(p.litros_por_kg_racao),
      preco_kg_racao: numero(p.preco_kg_racao),
      kg_volumoso_dia: numero(p.kg_volumoso_dia),
      preco_kg_volumoso: numero(p.preco_kg_volumoso),
    });
    setAbrirParams(true);
  };

  const salvarParametros = async () => {
    const valores = {};
    for (const campo of ['preco_litro', 'litros_por_kg_racao', 'preco_kg_racao', 'kg_volumoso_dia', 'preco_kg_volumoso']) {
      const v = f[campo] === '' || f[campo] == null ? 0 : lerNumero(f[campo]);
      if (!(v >= 0)) return aviso('Atenção', 'Confira os valores: use apenas números (zero ou maior).');
      valores[campo] = v;
    }
    if (!(valores.litros_por_kg_racao > 0)) return aviso('Atenção', 'Informe quantos litros de leite correspondem a 1 kg de ração (maior que zero).');
    setSalvando(true);
    const { error } = linhaParams
      ? await supabase.from('parametros_desempenho').update(valores).eq('id_produtor', linhaParams.id_produtor)
      : await supabase.from('parametros_desempenho').insert(valores);
    setSalvando(false);
    if (error) return aviso('Erro ao salvar', traduzErro(error));
    setAbrirParams(false);
    params.recarregar();
  };

  // ---- Calculo por animal ----
  // agrupa a producao por animal e por dia (manha + tarde = 1 dia)
  const dias = {};
  prod.dados.forEach((r) => {
    if (r.id_animal == null) return;
    if (periodo === 'mes' && (r.data || '').slice(0, 7) !== mes) return;
    const chave = `${r.id_animal}|${r.data}`;
    dias[chave] = (dias[chave] || 0) + (Number(r.litros) || 0);
  });
  const porAnimal = {};
  Object.keys(dias).forEach((chave) => {
    const id = chave.split('|')[0];
    const litros = dias[chave];
    const a = porAnimal[id] || (porAnimal[id] = { id, litros: 0, dias: 0, racaoKg: 0, volumosoKg: 0 });
    a.litros += litros;
    a.dias += 1;
    a.racaoKg += litros / num(p.litros_por_kg_racao || 1);
    a.volumosoKg += num(p.kg_volumoso_dia);
  });
  const ranking = Object.values(porAnimal)
    .map((a) => {
      const animal = animais.dados.find((x) => String(x.id) === String(a.id));
      const receita = a.litros * num(p.preco_litro);
      const custoRacao = a.racaoKg * num(p.preco_kg_racao);
      const custoVolumoso = a.volumosoKg * num(p.preco_kg_volumoso);
      const custo = custoRacao + custoVolumoso;
      return { ...a, animal, receita, custoRacao, custoVolumoso, custo, resultado: receita - custo };
    })
    .sort((x, y) => y.resultado - x.resultado);

  const totalReceita = ranking.reduce((t, a) => t + a.receita, 0);
  const totalCusto = ranking.reduce((t, a) => t + a.custo, 0);
  const totalResultado = totalReceita - totalCusto;
  const medalha = (i) => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}º`);

  return (
    <Tela carregando={carregando} aoAtualizar={atualizar} offline={params.offline} erro={params.erro || prod.erro}>
      {topo}

      <Chips
        opcoes={[
          { valor: 'mes', rotulo: 'Por mês' },
          { valor: 'total', rotulo: 'Acumulado' },
        ]}
        valor={periodo}
        aoEscolher={setPeriodo}
      />
      {periodo === 'mes' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <TouchableOpacity onPress={() => setMes(somaMes(mes, -1))} style={{ padding: 10 }}>
            <Text style={{ fontSize: 22, color: cores.verde }}>◀</Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 17, fontWeight: '800', color: cores.texto }}>{nomeMes(mes)}</Text>
          <TouchableOpacity onPress={() => setMes(somaMes(mes, 1))} style={{ padding: 10 }}>
            <Text style={{ fontSize: 22, color: cores.verde }}>▶</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={{ marginBottom: 10 }}>
        <Botao titulo="⚙️ Parâmetros (preços e quantidades)" tipo="contorno" pequeno aoPressionar={abrirParametros} />
      </View>

      {semParametros && !carregando ? (
        <Cartao estilo={{ backgroundColor: cores.amareloClaro, borderColor: cores.amarelo }}>
          <Text style={{ color: cores.amarelo, fontWeight: '700' }}>
            Informe os parâmetros (preço do litro, ração e volumoso) para calcular o desempenho de cada animal.
          </Text>
        </Cartao>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Indicador rotulo="Receita estimada" valor={moeda(totalReceita)} />
        <Indicador rotulo="Custo estimado" valor={moeda(totalCusto)} cor={cores.vermelho} />
      </View>
      <Indicador
        largo
        rotulo="Resultado estimado"
        valor={moeda(totalResultado)}
        cor={totalResultado >= 0 ? cores.verdeMedio : cores.vermelho}
        fundo={totalResultado >= 0 ? cores.verdeClaro : cores.vermelhoClaro}
      />

      <Text style={{ fontSize: 17, fontWeight: '800', color: cores.verde, marginTop: 6, marginBottom: 2 }}>
        🏆 Ranking de rentabilidade
      </Text>
      <Text style={{ color: cores.suave, fontSize: 12, marginBottom: 8 }}>
        Do mais para o menos rentável. Toque em um animal para ver o detalhe.
      </Text>
      {ranking.length === 0 && !carregando ? <Vazio texto="Nenhuma produção lançada neste período." /> : null}
      {ranking.map((a, i) => (
        <Cartao key={a.id} aoPressionar={() => setDetalhe(a)}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ width: 40, fontSize: 20, fontWeight: '800', color: cores.verde }}>{medalha(i)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: cores.texto }}>{rotuloAnimal(a.animal)}</Text>
              <Text style={{ color: cores.suave, marginTop: 2, fontSize: 12 }}>
                {numero(a.litros)} L · receita {moeda(a.receita)} · custo {moeda(a.custo)}
              </Text>
            </View>
            <Text style={{ fontSize: 17, fontWeight: '800', color: a.resultado >= 0 ? cores.verdeMedio : cores.vermelho }}>
              {moeda(a.resultado)}
            </Text>
          </View>
        </Cartao>
      ))}
      <Text style={{ color: cores.suave, fontSize: 12, marginTop: 6 }}>
        Valores estimados a partir dos parâmetros informados. Animais sem produção no período não aparecem.
      </Text>

      {/* Detalhe do animal */}
      <Folha visivel={!!detalhe} titulo={detalhe ? rotuloAnimal(detalhe.animal) : ''} aoFechar={() => setDetalhe(null)}>
        {detalhe ? (
          <View>
            <Text style={{ color: cores.suave, marginBottom: 6 }}>
              {periodo === 'mes' ? nomeMes(mes) : 'Acumulado de todo o período'}
            </Text>
            <Linha rotulo="Produção total" valor={`${numero(detalhe.litros)} L`} />
            <Linha rotulo="Dias com produção" valor={String(detalhe.dias)} />
            <Linha rotulo="Média por dia" valor={`${numero(detalhe.dias ? detalhe.litros / detalhe.dias : 0)} L`} />
            <Linha rotulo={`Receita estimada (${numero(p.preco_litro)} R$/L)`} valor={moeda(detalhe.receita)} cor={cores.verdeMedio} />
            <Linha
              rotulo={`Ração: ${numero(detalhe.racaoKg)} kg × ${moeda(p.preco_kg_racao)}`}
              valor={moeda(detalhe.custoRacao)}
              cor={cores.vermelho}
            />
            <Linha
              rotulo={`Volumoso: ${numero(detalhe.volumosoKg)} kg × ${moeda(p.preco_kg_volumoso)}`}
              valor={moeda(detalhe.custoVolumoso)}
              cor={cores.vermelho}
            />
            <Linha rotulo="Custo total estimado" valor={moeda(detalhe.custo)} cor={cores.vermelho} destaque />
            <Linha
              rotulo="Resultado líquido"
              valor={moeda(detalhe.resultado)}
              cor={detalhe.resultado >= 0 ? cores.verdeMedio : cores.vermelho}
              destaque
            />
            <Linha
              rotulo="Resultado por litro"
              valor={moeda(detalhe.litros ? detalhe.resultado / detalhe.litros : 0)}
              cor={detalhe.resultado >= 0 ? cores.verdeMedio : cores.vermelho}
            />
          </View>
        ) : null}
      </Folha>

      {/* Parametros */}
      <Formulario
        visivel={abrirParams}
        titulo="Parâmetros do cálculo"
        aoFechar={() => setAbrirParams(false)}
        aoSalvar={salvarParametros}
        salvando={salvando}
      >
        <Text style={{ color: cores.suave, marginBottom: 12 }}>
          Valores aproximados do seu manejo. Servem para estimar receita e custo de cada vaca.
        </Text>
        <Campo rotulo="Preço do litro de leite (R$/L)" value={f.preco_litro} onChangeText={set('preco_litro')} placeholder="Ex.: 2,80" keyboardType="decimal-pad" />
        <Campo rotulo="Ração: litros de leite para 1 kg de ração" value={f.litros_por_kg_racao} onChangeText={set('litros_por_kg_racao')} placeholder="Ex.: 3" keyboardType="decimal-pad" />
        <Campo rotulo="Preço da ração (R$/kg)" value={f.preco_kg_racao} onChangeText={set('preco_kg_racao')} placeholder="Ex.: 2,50" keyboardType="decimal-pad" />
        <Campo rotulo="Volumoso por animal por dia (kg)" value={f.kg_volumoso_dia} onChangeText={set('kg_volumoso_dia')} placeholder="Ex.: 35" keyboardType="decimal-pad" />
        <Campo rotulo="Preço do volumoso (R$/kg)" value={f.preco_kg_volumoso} onChangeText={set('preco_kg_volumoso')} placeholder="Ex.: 0,35" keyboardType="decimal-pad" />
      </Formulario>
    </Tela>
  );
}

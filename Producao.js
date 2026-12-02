// =====================================================================
// Producao.js  -  Registro da producao diaria de leite em litros (RF02)
// Tela principal: indicadores (toque para filtrar por data ou por mes) e
// botoes das vacas em lactacao (toque para lancar ou ver o historico).
// =====================================================================
import React, { useState } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { supabase, useLista } from './supabase';
import { Botao, Campo, Cartao, Chips, Formulario, Indicador, Tela, Vazio } from './ui';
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
  nomeMes,
  numero,
  rotuloAnimal,
  somaDias,
  somaMes,
  traduzErro,
} from './util';

const soma = (lista) => lista.reduce((t, i) => t + (Number(i.litros) || 0), 0);

// Janela (folha) que sobe da parte de baixo, usada para filtros e historico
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
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
          <View style={{ marginTop: 12 }}>
            <Botao titulo="Fechar" tipo="neutro" aoPressionar={aoFechar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Linha de registro (data/animal + litros), toque para editar
function LinhaRegistro({ titulo, subtitulo, litros, aoPressionar }) {
  return (
    <Cartao aoPressionar={aoPressionar}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={{ fontWeight: '800', color: cores.texto }}>{titulo}</Text>
          {subtitulo ? <Text style={{ color: cores.suave, marginTop: 2 }}>{subtitulo}</Text> : null}
        </View>
        <Text style={{ fontSize: 20, fontWeight: '800', color: cores.verdeMedio }}>{numero(litros)} L</Text>
      </View>
    </Cartao>
  );
}

// Seletor com setas (dia ou mes)
function Seletor({ aoVoltar, aoAvancar, children }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <TouchableOpacity onPress={aoVoltar} style={{ padding: 10 }}>
        <Text style={{ fontSize: 22, color: cores.verde }}>◀</Text>
      </TouchableOpacity>
      {children}
      <TouchableOpacity onPress={aoAvancar} style={{ padding: 10 }}>
        <Text style={{ fontSize: 22, color: cores.verde }}>▶</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function Producao() {
  const prod = useLista('producao_leite', {
    select: '*, animais(brinco_numero, nome)',
    ordem: 'data',
    asc: false,
  });
  const animais = useLista('animais', { ordem: 'brinco_numero', asc: true });

  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [animalFixo, setAnimalFixo] = useState(false); // true = aberto pelo botao da vaca
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState({ animal: 'geral', data: '', litros: '' });
  const set = (campo) => (valor) => setF((ant) => ({ ...ant, [campo]: valor }));

  // painel aberto: { tipo: 'acoes' | 'historico', animal } | { tipo: 'data' } | { tipo: 'mes' } | null
  const [painel, setPainel] = useState(null);
  const [origem, setOrigem] = useState(null); // painel para onde voltar depois do formulario
  const [dataTxt, setDataTxt] = useState(isoParaBr(hojeIso()));
  const [mesFiltro, setMesFiltro] = useState(mesAtual());
  const [vacaMes, setVacaMes] = useState(null); // vaca aberta no filtro por mes (chave)

  const carregando = prod.carregando || animais.carregando;
  const atualizar = () => {
    prod.recarregar();
    animais.recarregar();
  };

  const abrirNovo = (idAnimal = 'geral', fixo = false, vindoDe = null) => {
    setEditando(null);
    setAnimalFixo(fixo);
    setF({ animal: idAnimal, data: isoParaBr(hojeIso()), litros: '' });
    setOrigem(vindoDe);
    setPainel(null);
    setAberto(true);
  };
  const abrirEdicao = (p, vindoDe = null) => {
    setEditando(p);
    setAnimalFixo(false);
    setF({
      animal: p.id_animal == null ? 'geral' : p.id_animal,
      data: isoParaBr(p.data),
      litros: numero(p.litros),
    });
    setOrigem(vindoDe);
    setPainel(null);
    setAberto(true);
  };
  const fecharForm = () => {
    setAberto(false);
    if (origem) setPainel(origem);
    setOrigem(null);
  };

  const salvar = async () => {
    const dataIso = brParaIso(f.data);
    if (!dataIso) return aviso('Atenção', 'Data inválida. Use DD/MM/AAAA.');
    const litros = lerNumero(f.litros);
    if (!(litros > 0)) return aviso('Atenção', 'Informe a quantidade de litros (maior que zero).');
    const registro = {
      id_animal: f.animal === 'geral' ? null : f.animal,
      data: dataIso,
      litros,
    };
    setSalvando(true);
    const { error } = editando
      ? await supabase.from('producao_leite').update(registro).eq('id', editando.id)
      : await supabase.from('producao_leite').insert(registro);
    setSalvando(false);
    if (error) return aviso('Erro ao salvar', traduzErro(error));
    fecharForm();
    prod.recarregar();
  };

  const excluir = () => {
    confirmar('Excluir registro', 'Deseja apagar este registro de produção?', async () => {
      const { error } = await supabase.from('producao_leite').delete().eq('id', editando.id);
      if (error) return aviso('Erro ao excluir', traduzErro(error));
      fecharForm();
      prod.recarregar();
    });
  };

  // ---- Indicadores (iguais aos de antes) ----
  const hoje = hojeIso();
  const litrosHoje = soma(prod.dados.filter((p) => p.data === hoje));
  const litrosMes = soma(prod.dados.filter((p) => (p.data || '').slice(0, 7) === mesAtual()));

  // ---- Botoes das vacas (somente vacas em lactacao) ----
  const lactacao = animais.dados.filter((a) => a.status_produtivo === 'Lactacao');
  const lancadoHoje = (id) => prod.dados.some((p) => p.data === hoje && p.id_animal === id);

  const opcoesAnimal = [
    { valor: 'geral', rotulo: 'Rebanho (geral)' },
    ...animais.dados.map((a) => ({ valor: a.id, rotulo: rotuloAnimal(a) })),
  ];


  const conteudoData = () => {
    const iso = brParaIso(dataTxt);
    const doDia = iso ? prod.dados.filter((p) => p.data === iso) : [];
    return (
      <View>
        <Seletor
          aoVoltar={() => iso && setDataTxt(isoParaBr(somaDias(iso, -1)))}
          aoAvancar={() => iso && setDataTxt(isoParaBr(somaDias(iso, 1)))}
        >
          <View style={{ flex: 1, marginHorizontal: 6 }}>
            <Campo
              value={dataTxt}
              onChangeText={(t) => setDataTxt(maskData(t))}
              placeholder="DD/MM/AAAA"
              keyboardType="number-pad"
              style={{ borderWidth: 1, borderColor: cores.borda, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, textAlign: 'center', fontSize: 18, fontWeight: '800', color: cores.texto, backgroundColor: '#FFFFFF' }}
            />
          </View>
        </Seletor>
        <View style={{ alignItems: 'center', marginBottom: 10 }}>
          <Botao titulo="Ir para hoje" tipo="neutro" pequeno aoPressionar={() => setDataTxt(isoParaBr(hoje))} />
        </View>
        {!iso ? (
          <Vazio texto="Digite uma data válida (DD/MM/AAAA) ou use as setas." />
        ) : (
          <View>
            <Indicador rotulo={`Total em ${isoParaBr(iso)}`} valor={`${numero(soma(doDia))} L`} largo />
            {doDia.length === 0 ? <Vazio texto="Nenhuma produção lançada nesta data." /> : null}
            {doDia.map((p) => (
              <LinhaRegistro
                key={p.id}
                titulo={`🥛 ${rotuloAnimal(p.animais)}`}
                litros={p.litros}
                aoPressionar={() => abrirEdicao(p, { tipo: 'data' })}
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  const conteudoMes = () => {
    const doMes = prod.dados.filter((p) => (p.data || '').slice(0, 7) === mesFiltro);
    const grupos = {};
    doMes.forEach((p) => {
      const chave = p.id_animal == null ? 'geral' : p.id_animal;
      if (!grupos[chave]) grupos[chave] = { chave, nome: rotuloAnimal(p.animais), litros: 0, regs: [] };
      grupos[chave].litros += Number(p.litros) || 0;
      grupos[chave].regs.push(p);
    });
    const lista = Object.values(grupos).sort((a, b) => b.litros - a.litros);
    return (
      <View>
        <Seletor
          aoVoltar={() => { setMesFiltro(somaMes(mesFiltro, -1)); setVacaMes(null); }}
          aoAvancar={() => { setMesFiltro(somaMes(mesFiltro, 1)); setVacaMes(null); }}
        >
          <Text style={{ fontSize: 17, fontWeight: '800', color: cores.texto }}>{nomeMes(mesFiltro)}</Text>
        </Seletor>
        <Indicador rotulo={`Total em ${nomeMes(mesFiltro)}`} valor={`${numero(soma(doMes))} L`} largo />
        {doMes.length === 0 ? <Vazio texto="Nenhuma produção lançada neste mês." /> : null}
        {lista.length > 0 ? (
          <View>
            <Text style={{ fontWeight: '800', color: cores.verde, marginTop: 6 }}>Por vaca</Text>
            <Text style={{ color: cores.suave, fontSize: 12, marginBottom: 6 }}>Toque na vaca para ver os lançamentos dela neste mês.</Text>
            {lista.map((i) => {
              const aberta = vacaMes === i.chave;
              return (
                <View key={String(i.chave)}>
                  <TouchableOpacity
                    onPress={() => setVacaMes(aberta ? null : i.chave)}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingVertical: 10,
                      paddingHorizontal: 6,
                      borderBottomWidth: 1,
                      borderBottomColor: cores.borda,
                      backgroundColor: aberta ? cores.verdeClaro : 'transparent',
                    }}
                  >
                    <Text style={{ color: cores.texto, fontWeight: aberta ? '800' : '400' }}>
                      {aberta ? '▾ ' : '▸ '}
                      {i.nome}
                    </Text>
                    <Text style={{ fontWeight: '800', color: cores.verdeMedio }}>{numero(i.litros)} L</Text>
                  </TouchableOpacity>
                  {aberta ? (
                    <View style={{ paddingTop: 8 }}>
                      {i.regs.map((p) => (
                        <LinhaRegistro
                          key={p.id}
                          titulo={`🥛 ${isoParaBr(p.data)}`}
                          litros={p.litros}
                          aoPressionar={() => abrirEdicao(p, { tipo: 'mes' })}
                        />
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  };

  const conteudoHistorico = (animal) => {
    const regs = prod.dados.filter((p) => p.id_animal === animal.id);
    const total = soma(regs);
    const porMes = {};
    regs.forEach((p) => {
      const m = (p.data || '').slice(0, 7);
      porMes[m] = (porMes[m] || 0) + (Number(p.litros) || 0);
    });
    const meses = Object.keys(porMes).sort().reverse();
    return (
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Indicador rotulo="Total produzido" valor={`${numero(total)} L`} />
          <Indicador rotulo="Média por lançamento" valor={regs.length ? `${numero(total / regs.length)} L` : '0 L'} />
        </View>
        <Text style={{ color: cores.suave, marginBottom: 8 }}>{regs.length} lançamento(s)</Text>
        {regs.length === 0 ? <Vazio texto="Nenhuma produção lançada para esta vaca." /> : null}
        {meses.length > 0 ? (
          <View style={{ marginBottom: 10 }}>
            <Text style={{ fontWeight: '800', color: cores.verde, marginBottom: 6 }}>Por mês</Text>
            {meses.map((m) => (
              <View
                key={m}
                style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: cores.borda }}
              >
                <Text style={{ color: cores.texto }}>{nomeMes(m)}</Text>
                <Text style={{ fontWeight: '800', color: cores.verdeMedio }}>{numero(porMes[m])} L</Text>
              </View>
            ))}
            <Text style={{ fontWeight: '800', color: cores.verde, marginTop: 14, marginBottom: 6 }}>Todos os lançamentos</Text>
          </View>
        ) : null}
        {regs.map((p) => (
          <LinhaRegistro
            key={p.id}
            titulo={`🥛 ${isoParaBr(p.data)}`}
            litros={p.litros}
            aoPressionar={() => abrirEdicao(p, { tipo: 'historico', animal })}
          />
        ))}
      </View>
    );
  };

  const fechar = () => setPainel(null);

  return (
    <Tela
      carregando={carregando}
      aoAtualizar={atualizar}
      offline={prod.offline}
      erro={prod.erro}
      aoAdicionar={() => abrirNovo()}
    >
      {/* Indicadores: mesmo visual de antes; ao tocar abrem o filtro */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <TouchableOpacity style={{ width: '48.5%' }} onPress={() => { setDataTxt(isoParaBr(hojeIso())); setPainel({ tipo: 'data' }); }}>
          <Indicador rotulo="Hoje" valor={`${numero(litrosHoje)} L`} largo />
        </TouchableOpacity>
        <TouchableOpacity style={{ width: '48.5%' }} onPress={() => { setMesFiltro(mesAtual()); setVacaMes(null); setPainel({ tipo: 'mes' }); }}>
          <Indicador rotulo="No mês" valor={`${numero(litrosMes)} L`} largo />
        </TouchableOpacity>
      </View>
      <Text style={{ color: cores.suave, fontSize: 12, marginBottom: 4 }}>
        Toque em “Hoje” ou “No mês” para filtrar a produção por data ou por mês.
      </Text>

      <Text style={{ fontWeight: '700', color: cores.texto, marginTop: 12 }}>
        Toque na vaca para lançar a produção ou ver o histórico
      </Text>
      {lactacao.length === 0 && !carregando ? (
        <Vazio texto="Nenhuma vaca em lactação. Cadastre ou atualize os animais na aba Rebanho." />
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, marginBottom: 4 }}>
        {lactacao.map((a, i) => {
          const feito = lancadoHoje(a.id);
          return (
            <TouchableOpacity
              key={a.id}
              onPress={() => setPainel({ tipo: 'acoes', animal: a })}
              style={{
                width: '31.5%',
                marginRight: i % 3 === 2 ? 0 : '2.75%',
                marginBottom: 10,
                backgroundColor: feito ? cores.verdeClaro : cores.card,
                borderColor: cores.verdeMedio,
                borderWidth: 1,
                borderRadius: 20,
                paddingVertical: 10,
                paddingHorizontal: 8,
              }}
            >
              <Text numberOfLines={1} ellipsizeMode="tail" style={{ color: cores.verde, fontWeight: '700', fontSize: 13, textAlign: 'center' }}>
                🐄 {rotuloAnimal(a)}
              </Text>
              {feito ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -7,
                    right: -4,
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    backgroundColor: cores.verdeMedio,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>✓</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={{ color: cores.suave, fontSize: 12, marginBottom: 8 }}>
        ✓ = já lançada hoje. Só aparecem as vacas em lactação.
      </Text>

      {/* Escolha ao tocar na vaca */}
      <Folha visivel={!!painel && painel.tipo === 'acoes'} titulo={painel && painel.animal ? rotuloAnimal(painel.animal) : ''} aoFechar={fechar}>
        <View style={{ marginBottom: 10 }}>
          <Botao titulo="🥛 Lançar produção" aoPressionar={() => abrirNovo(painel.animal.id, true)} />
        </View>
        <Botao titulo="📋 Ver histórico completo" tipo="neutro" aoPressionar={() => setPainel({ tipo: 'historico', animal: painel.animal })} />
      </Folha>

      {/* Historico completo da vaca */}
      <Folha
        visivel={!!painel && painel.tipo === 'historico'}
        titulo={painel && painel.animal ? `Histórico · ${rotuloAnimal(painel.animal)}` : ''}
        aoFechar={fechar}
      >
        {painel && painel.tipo === 'historico' ? (
          <View>
            <View style={{ marginBottom: 12 }}>
              <Botao titulo="🥛 Lançar produção" pequeno aoPressionar={() => abrirNovo(painel.animal.id, true, painel)} />
            </View>
            {conteudoHistorico(painel.animal)}
          </View>
        ) : null}
      </Folha>

      {/* Filtro por data (card "Hoje") */}
      <Folha visivel={!!painel && painel.tipo === 'data'} titulo="Produção por data" aoFechar={fechar}>
        {painel && painel.tipo === 'data' ? conteudoData() : null}
      </Folha>

      {/* Filtro por mes (card "No mes") */}
      <Folha visivel={!!painel && painel.tipo === 'mes'} titulo="Produção por mês" aoFechar={fechar}>
        {painel && painel.tipo === 'mes' ? conteudoMes() : null}
      </Folha>

      <Formulario
        visivel={aberto}
        titulo={editando ? 'Editar produção' : 'Lançar produção de leite'}
        aoFechar={fecharForm}
        aoSalvar={salvar}
        salvando={salvando}
        extra={
          editando ? (
            <View style={{ marginTop: 8 }}>
              <Botao titulo="Excluir registro" tipo="perigo" pequeno aoPressionar={excluir} />
            </View>
          ) : null
        }
      >
        {animalFixo ? (
          <View style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 13, color: cores.suave, fontWeight: '600', marginBottom: 4 }}>Vaca</Text>
            <Text style={{ fontSize: 18, fontWeight: '800', color: cores.verde }}>
              🐄 {rotuloAnimal(animais.dados.find((a) => a.id === f.animal))}
            </Text>
          </View>
        ) : (
          <Chips rotulo="Animal (ou rebanho todo)" opcoes={opcoesAnimal} valor={f.animal} aoEscolher={set('animal')} />
        )}
        <Campo
          rotulo="Data"
          value={f.data}
          onChangeText={(t) => set('data')(maskData(t))}
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
        />
        <Campo
          rotulo="Litros produzidos"
          value={f.litros}
          onChangeText={set('litros')}
          placeholder="Ex.: 18,5"
          keyboardType="decimal-pad"
          autoFocus={animalFixo}
        />
      </Formulario>
    </Tela>
  );
}

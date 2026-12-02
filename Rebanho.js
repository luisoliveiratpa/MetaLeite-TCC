// =====================================================================
// Rebanho.js  -  Cadastro, edicao, exclusao e busca de animais (RF01, RF10)
// =====================================================================
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { supabase, useLista } from './supabase';
import { Botao, Campo, Cartao, Chips, Formulario, Selo, Tela, Vazio } from './ui';
import {
  ESTADO_REPRODUTIVO,
  STATUS_PRODUTIVO,
  aviso,
  hojeIso,
  brParaIso,
  confirmar,
  cores,
  idadeTexto,
  isoParaBr,
  maskData,
  partoPrevisto,
  rotuloDe,
  situacaoSecagem,
  traduzErro,
} from './util';

const FORM_VAZIO = { brinco: '', nome: '', raca: '', nasc: '', status: 'Lactacao', repro: 'Vazia', insem: '' };

export default function Rebanho() {
  const { dados, carregando, erro, offline, recarregar } = useLista('animais', {
    ordem: 'brinco_numero',
    asc: true,
  });
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('Todos');
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState(FORM_VAZIO);
  const set = (campo) => (valor) => setF((ant) => ({ ...ant, [campo]: valor }));

  const abrirNovo = () => {
    setEditando(null);
    setF(FORM_VAZIO);
    setAberto(true);
  };
  const abrirEdicao = (a) => {
    setEditando(a);
    setF({
      brinco: a.brinco_numero,
      nome: a.nome || '',
      raca: a.raca,
      nasc: isoParaBr(a.data_nascimento),
      status: a.status_produtivo,
      repro: a.estado_reprodutivo,
      insem: isoParaBr(a.data_inseminacao),
    });
    setAberto(true);
  };

  const salvar = async () => {
    if (!f.brinco.trim()) return aviso('Atenção', 'Informe o número do brinco.');
    if (!f.raca.trim()) return aviso('Atenção', 'Informe a raça.');
    let nascIso = null;
    if (f.nasc) {
      nascIso = brParaIso(f.nasc);
      if (!nascIso) return aviso('Atenção', 'Data de nascimento inválida. Use DD/MM/AAAA.');
    }
    // Data da inseminacao: obrigatoria quando a vaca esta Inseminada ou Prenhe
    let inseminIso = null;
    if (f.repro !== 'Vazia') {
      if (!f.insem) return aviso('Atenção', 'Informe a data da inseminação (a mesma data nos dois estados).');
      inseminIso = brParaIso(f.insem);
      if (!inseminIso) return aviso('Atenção', 'Data da inseminação inválida. Use DD/MM/AAAA.');
      if (inseminIso > hojeIso()) return aviso('Atenção', 'A data da inseminação não pode ser futura.');
      if (nascIso && inseminIso < nascIso) return aviso('Atenção', 'A inseminação não pode ser anterior ao nascimento.');
    }
    const registro = {
      brinco_numero: f.brinco.trim(),
      nome: f.nome.trim() || null,
      raca: f.raca.trim(),
      data_nascimento: nascIso,
      status_produtivo: f.status,
      estado_reprodutivo: f.repro,
      data_inseminacao: inseminIso,
    };
    setSalvando(true);
    const { error } = editando
      ? await supabase.from('animais').update(registro).eq('id', editando.id)
      : await supabase.from('animais').insert(registro);
    setSalvando(false);
    if (error) {
      if (error.code === '23505') return aviso('Brinco duplicado', 'Já existe um animal com este número de brinco.');
      return aviso('Erro ao salvar', traduzErro(error));
    }
    setAberto(false);
    recarregar();
  };

  const excluir = () => {
    confirmar(
      'Excluir animal',
      'Isso também apaga as vacinas deste animal. Deseja continuar?',
      async () => {
        const { error } = await supabase.from('animais').delete().eq('id', editando.id);
        if (error) return aviso('Erro ao excluir', traduzErro(error));
        setAberto(false);
        recarregar();
      }
    );
  };

  const termo = busca.trim().toLowerCase();
  const lista = dados.filter(
    (a) =>
      (filtro === 'Todos' || a.status_produtivo === filtro) &&
      `${a.brinco_numero} ${a.nome || ''}`.toLowerCase().includes(termo)
  );

  return (
    <Tela carregando={carregando} aoAtualizar={recarregar} offline={offline} erro={erro} aoAdicionar={abrirNovo}>
      <Campo placeholder="🔎 Buscar por brinco ou nome" value={busca} onChangeText={setBusca} />
      <Chips
        opcoes={[{ valor: 'Todos', rotulo: 'Todos' }, ...STATUS_PRODUTIVO]}
        valor={filtro}
        aoEscolher={setFiltro}
      />
      <Text style={{ color: cores.suave, marginBottom: 8 }}>
        {lista.length} animal(is){filtro !== 'Todos' || termo ? ' encontrado(s)' : ''}
      </Text>

      {lista.length === 0 && !carregando ? (
        <Vazio texto="Nenhum animal cadastrado. Toque no + para adicionar." />
      ) : null}

      {lista.map((a) => {
        const sec = situacaoSecagem(a);
        const emRepro = a.estado_reprodutivo !== 'Vazia';
        return (
        <Cartao key={a.id} aoPressionar={() => abrirEdicao(a)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: cores.texto }}>
              🐄 {a.brinco_numero}
              {a.nome ? ` · ${a.nome}` : ''}
            </Text>
          </View>
          <Text style={{ color: cores.suave, marginTop: 2 }}>
            {a.raca}
            {a.data_nascimento ? ` · ${idadeTexto(a.data_nascimento)}` : ''}
          </Text>
          <View style={{ flexDirection: 'row', marginTop: 8 }}>
            <View style={{ marginRight: 8 }}>
              <Selo texto={rotuloDe(STATUS_PRODUTIVO, a.status_produtivo)} cor={cores.verdeMedio} fundo={cores.verdeClaro} />
            </View>
            <Selo
              texto={rotuloDe(ESTADO_REPRODUTIVO, a.estado_reprodutivo)}
              cor={a.estado_reprodutivo === 'Prenhe' ? cores.amarelo : cores.suave}
              fundo={a.estado_reprodutivo === 'Prenhe' ? cores.amareloClaro : '#EEF1F5'}
            />
          </View>
          {emRepro ? (
            <Text style={{ color: cores.suave, marginTop: 8 }}>
              {a.data_inseminacao
                ? `💉 Inseminação: ${isoParaBr(a.data_inseminacao)}`
                : '⚠️ Informe a data da inseminação (toque para editar)'}
              {a.data_inseminacao && a.estado_reprodutivo === 'Prenhe'
                ? ` · Parto previsto: ${isoParaBr(partoPrevisto(a.data_inseminacao))}`
                : ''}
            </Text>
          ) : null}
          {sec ? (
            <View style={{ flexDirection: 'row', marginTop: 6 }}>
              <Selo texto={`🕒 ${sec.texto}`} cor={sec.cor} fundo={sec.fundo} />
            </View>
          ) : null}
        </Cartao>
        );
      })}

      <Formulario
        visivel={aberto}
        titulo={editando ? 'Editar animal' : 'Novo animal'}
        aoFechar={() => setAberto(false)}
        aoSalvar={salvar}
        salvando={salvando}
        extra={
          editando ? (
            <View style={{ marginTop: 8 }}>
              <Botao titulo="Excluir animal" tipo="perigo" pequeno aoPressionar={excluir} />
            </View>
          ) : null
        }
      >
        <Campo rotulo="Número do brinco *" value={f.brinco} onChangeText={set('brinco')} placeholder="Ex.: 102" autoCapitalize="characters" />
        <Campo rotulo="Nome (opcional)" value={f.nome} onChangeText={set('nome')} placeholder="Ex.: Mimosa" />
        <Campo rotulo="Raça *" value={f.raca} onChangeText={set('raca')} placeholder="Ex.: Holandesa, Jersey, Girolando" />
        <Campo
          rotulo="Data de nascimento"
          value={f.nasc}
          onChangeText={(t) => set('nasc')(maskData(t))}
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
        />
        <Chips rotulo="Categoria / status produtivo" opcoes={STATUS_PRODUTIVO} valor={f.status} aoEscolher={set('status')} />
        <Chips
          rotulo="Estado reprodutivo"
          opcoes={ESTADO_REPRODUTIVO}
          valor={f.repro}
          aoEscolher={(v) => setF((ant) => ({ ...ant, repro: v, insem: v === 'Vazia' ? '' : ant.insem }))}
        />
        {f.repro !== 'Vazia' ? (
          <>
            <Campo
              rotulo="Data da inseminação *"
              value={f.insem}
              onChangeText={(t) => set('insem')(maskData(t))}
              placeholder="DD/MM/AAAA"
              keyboardType="number-pad"
            />
            <Text style={{ color: cores.suave, marginTop: -6, marginBottom: 12 }}>
              Ao confirmar a prenhez, mantenha a mesma data da inseminação. Ela define o parto previsto e o início do
              período seco (60 dias antes do parto).
            </Text>
          </>
        ) : null}
      </Formulario>
    </Tela>
  );
}

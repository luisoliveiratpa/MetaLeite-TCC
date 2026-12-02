// =====================================================================
// Vacinas.js  -  Agendamento, registro e alertas de vacinas/reforcos (RF03)
// =====================================================================
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { supabase, useLista } from './supabase';
import { Botao, Campo, Cartao, Chips, Formulario, Selo, Tela, Vazio } from './ui';
import {
  aviso,
  brParaIso,
  confirmar,
  cores,
  hojeIso,
  isoParaBr,
  maskData,
  rotuloAnimal,
  situacaoVacina,
  somaDias,
  traduzErro,
} from './util';

const VACINAS_COMUNS = ['Aftosa', 'Brucelose', 'Raiva', 'Clostridiose', 'Vermífugo', 'Mastite'];
const ATALHOS_REFORCO = [
  { valor: 0, rotulo: 'Sem reforço' },
  { valor: 30, rotulo: '+30 dias' },
  { valor: 90, rotulo: '+90 dias' },
  { valor: 180, rotulo: '+180 dias' },
];

export default function Vacinas() {
  const vac = useLista('vacinas_aplicadas', {
    select: '*, animais(brinco_numero, nome)',
    ordem: 'data_aplicacao',
    asc: true,
  });
  const animais = useLista('animais', { ordem: 'brinco_numero', asc: true });

  const [filtro, setFiltro] = useState('Pendentes');
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState({ animal: null, vacina: '', data: '', status: 'Agendada', reforco: '' });
  const set = (campo) => (valor) => setF((ant) => ({ ...ant, [campo]: valor }));

  const carregando = vac.carregando || animais.carregando;
  const atualizar = () => {
    vac.recarregar();
    animais.recarregar();
  };

  const abrirNovo = () => {
    setEditando(null);
    setF({ animal: null, vacina: '', data: isoParaBr(hojeIso()), status: 'Agendada', reforco: '' });
    setAberto(true);
  };
  const abrirEdicao = (v) => {
    setEditando(v);
    setF({
      animal: v.id_animal,
      vacina: v.nome_vacina,
      data: isoParaBr(v.data_aplicacao),
      status: v.aplicada ? 'Aplicada' : 'Agendada',
      reforco: isoParaBr(v.data_reforco),
    });
    setAberto(true);
  };

  const reforcoRapido = (dias) => {
    const base = brParaIso(f.data) || hojeIso();
    set('reforco')(dias ? isoParaBr(somaDias(base, dias)) : '');
  };

  const salvar = async () => {
    if (f.animal == null) return aviso('Atenção', 'Escolha o animal.');
    if (!f.vacina.trim()) return aviso('Atenção', 'Informe o nome da vacina ou medicamento.');
    const dataIso = brParaIso(f.data);
    if (!dataIso) return aviso('Atenção', 'Data inválida. Use DD/MM/AAAA.');
    let reforcoIso = null;
    if (f.reforco) {
      reforcoIso = brParaIso(f.reforco);
      if (!reforcoIso) return aviso('Atenção', 'Data de reforço inválida. Use DD/MM/AAAA.');
      if (reforcoIso < dataIso) return aviso('Atenção', 'O reforço não pode ser antes da aplicação.');
    }
    const registro = {
      id_animal: f.animal,
      nome_vacina: f.vacina.trim(),
      data_aplicacao: dataIso,
      data_reforco: reforcoIso,
      aplicada: f.status === 'Aplicada',
    };
    setSalvando(true);
    const { error } = editando
      ? await supabase.from('vacinas_aplicadas').update(registro).eq('id', editando.id)
      : await supabase.from('vacinas_aplicadas').insert(registro);
    setSalvando(false);
    if (error) return aviso('Erro ao salvar', traduzErro(error));
    setAberto(false);
    vac.recarregar();
  };

  const excluir = () => {
    confirmar('Excluir registro', 'Deseja apagar este registro de vacina?', async () => {
      const { error } = await supabase.from('vacinas_aplicadas').delete().eq('id', editando.id);
      if (error) return aviso('Erro ao excluir', traduzErro(error));
      setAberto(false);
      vac.recarregar();
    });
  };

  // Atalhos direto no cartao
  const marcarAplicada = async (v) => {
    const { error } = await supabase
      .from('vacinas_aplicadas')
      .update({ aplicada: true, data_aplicacao: hojeIso() })
      .eq('id', v.id);
    if (error) return aviso('Erro', traduzErro(error));
    vac.recarregar();
  };
  const reforcoFeito = async (v) => {
    const { error } = await supabase
      .from('vacinas_aplicadas')
      .update({ data_reforco: null })
      .eq('id', v.id);
    if (error) return aviso('Erro', traduzErro(error));
    vac.recarregar();
  };

  const itens = vac.dados
    .map((v) => ({ v, s: situacaoVacina(v) }))
    .filter((x) => filtro === 'Todas' || x.s.pendente);

  const opcoesAnimal = animais.dados.map((a) => ({ valor: a.id, rotulo: rotuloAnimal(a) }));

  return (
    <Tela
      carregando={carregando}
      aoAtualizar={atualizar}
      offline={vac.offline}
      erro={vac.erro}
      aoAdicionar={abrirNovo}
    >
      <Chips opcoes={['Pendentes', 'Todas']} valor={filtro} aoEscolher={setFiltro} />

      {itens.length === 0 && !carregando ? (
        <Vazio
          texto={
            filtro === 'Pendentes'
              ? 'Nada pendente nos próximos 7 dias. 👍'
              : 'Nenhuma vacina registrada. Toque no + para agendar.'
          }
        />
      ) : null}

      {itens.map(({ v, s }) => (
        <Cartao key={v.id} aoPressionar={() => abrirEdicao(v)}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: cores.texto }}>
            💉 {v.nome_vacina}
          </Text>
          <Text style={{ color: cores.suave, marginTop: 2 }}>
            {rotuloAnimal(v.animais)} · aplicação {isoParaBr(v.data_aplicacao)}
          </Text>
          <View style={{ marginTop: 8 }}>
            <Selo texto={s.texto} cor={s.cor} fundo={s.fundo} />
          </View>
          {s.acao === 'aplicar' && !v.aplicada ? (
            <View style={{ marginTop: 10 }}>
              <Botao titulo="Marcar como aplicada hoje" pequeno aoPressionar={() => marcarAplicada(v)} />
            </View>
          ) : null}
          {s.acao === 'reforco' && s.pendente ? (
            <View style={{ marginTop: 10 }}>
              <Botao titulo="Reforço feito" pequeno aoPressionar={() => reforcoFeito(v)} />
            </View>
          ) : null}
        </Cartao>
      ))}

      <Formulario
        visivel={aberto}
        titulo={editando ? 'Editar vacina' : 'Agendar / registrar vacina'}
        aoFechar={() => setAberto(false)}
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
        {opcoesAnimal.length === 0 ? (
          <Text style={{ color: cores.vermelho, marginBottom: 12 }}>
            Cadastre um animal na aba Rebanho antes de registrar vacinas.
          </Text>
        ) : (
          <Chips rotulo="Animal *" opcoes={opcoesAnimal} valor={f.animal} aoEscolher={set('animal')} />
        )}
        <Chips rotulo="Vacina / medicamento *" opcoes={VACINAS_COMUNS} valor={f.vacina} aoEscolher={set('vacina')} />
        <Campo value={f.vacina} onChangeText={set('vacina')} placeholder="ou digite o nome" />
        <Campo
          rotulo="Data da aplicação"
          value={f.data}
          onChangeText={(t) => set('data')(maskData(t))}
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
        />
        <Chips rotulo="Situação" opcoes={['Agendada', 'Aplicada']} valor={f.status} aoEscolher={set('status')} />
        <Campo
          rotulo="Data do reforço (opcional)"
          value={f.reforco}
          onChangeText={(t) => set('reforco')(maskData(t))}
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
        />
        <Chips opcoes={ATALHOS_REFORCO} valor={null} aoEscolher={reforcoRapido} />
      </Formulario>
    </Tela>
  );
}

// =====================================================================
// Estoque.js  -  Controle de insumos, entradas, baixas e alerta de
// estoque minimo (RF04, RF05)
// =====================================================================
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { supabase, useLista } from './supabase';
import { Botao, Campo, Cartao, Chips, Formulario, Selo, Tela, Vazio } from './ui';
import { CATEGORIAS_INSUMO, aviso, confirmar, cores, lerNumero, numero, rotuloDe, traduzErro } from './util';

const UNIDADES = ['kg', 'L', 'dose', 'un', 'saco'];
// Compara nomes sem diferenciar maiusculas, acentos e espacos repetidos
const chaveNome = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const FORM_VAZIO = { nome: '', categoria: 'Racao', quantidade: '', unidade: 'kg', minima: '' };

export default function Estoque() {
  const { dados, carregando, erro, offline, recarregar } = useLista('insumos', {
    ordem: 'nome',
    asc: true,
  });
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState(FORM_VAZIO);
  const set = (campo) => (valor) => setF((ant) => ({ ...ant, [campo]: valor }));

  // janela de entrada/baixa
  const [mov, setMov] = useState(null); // { insumo, tipo: 'entrada' | 'baixa' }
  const [qtdMov, setQtdMov] = useState('');

  const abrirNovo = () => {
    setEditando(null);
    setF(FORM_VAZIO);
    setAberto(true);
  };
  const abrirEdicao = (i) => {
    setEditando(i);
    setF({
      nome: i.nome,
      categoria: i.categoria,
      quantidade: numero(i.quantidade),
      unidade: i.unidade_medida,
      minima: numero(i.qtd_minima),
    });
    setAberto(true);
  };

  const salvar = async () => {
    if (!f.nome.trim()) return aviso('Atenção', 'Informe o nome do insumo.');
    const quantidade = f.quantidade === '' ? 0 : lerNumero(f.quantidade);
    const minima = f.minima === '' ? 0 : lerNumero(f.minima);
    if (!(quantidade >= 0)) return aviso('Atenção', 'Quantidade inválida.');
    if (!(minima >= 0)) return aviso('Atenção', 'Quantidade mínima inválida.');
    const registro = {
      nome: f.nome.trim(),
      categoria: f.categoria,
      quantidade,
      unidade_medida: f.unidade,
      qtd_minima: minima,
    };
    // Mesmo nome na mesma categoria = mesmo insumo (nao duplica a linha)
    const igual = dados.find(
      (i) => i.categoria === registro.categoria && chaveNome(i.nome) === chaveNome(registro.nome) && (!editando || i.id !== editando.id),
    );
    if (igual && editando) {
      return aviso('Atenção', `Já existe "${igual.nome}" nesta categoria. Use outro nome ou lance uma entrada nele.`);
    }
    if (igual) {
      if (igual.unidade_medida !== registro.unidade_medida) {
        return aviso(
          'Unidade diferente',
          `"${igual.nome}" já está cadastrado em ${igual.unidade_medida}. Use a mesma unidade ou outro nome.`,
        );
      }
      if (!(quantidade > 0)) {
        return aviso('Insumo já cadastrado', `"${igual.nome}" já existe com ${numero(igual.quantidade)} ${igual.unidade_medida}. Informe a quantidade a somar.`);
      }
      const total = Number(igual.quantidade) + quantidade;
      return confirmar(
        'Insumo já cadastrado',
        `"${igual.nome}" já existe com ${numero(igual.quantidade)} ${igual.unidade_medida}.\nSomar ${numero(quantidade)} ${igual.unidade_medida}? Novo saldo: ${numero(total)} ${igual.unidade_medida}.`,
        async () => {
          setSalvando(true);
          const { error } = await supabase.from('insumos').update({ quantidade: total }).eq('id', igual.id);
          setSalvando(false);
          if (error) return aviso('Erro ao salvar', traduzErro(error));
          setAberto(false);
          recarregar();
        },
      );
    }
    setSalvando(true);
    const { error } = editando
      ? await supabase.from('insumos').update(registro).eq('id', editando.id)
      : await supabase.from('insumos').insert(registro);
    setSalvando(false);
    if (error) return aviso('Erro ao salvar', traduzErro(error));
    setAberto(false);
    recarregar();
  };

  // Nomes ja cadastrados na categoria escolhida (para reutilizar)
  const salvosNaCategoria = dados.filter((i) => i.categoria === f.categoria);
  const usarSalvo = (nome) => {
    const i = dados.find((x) => x.categoria === f.categoria && x.nome === nome);
    if (!i) return;
    setF((ant) => ({ ...ant, nome: i.nome, unidade: i.unidade_medida, minima: numero(i.qtd_minima) }));
  };

  const excluir = () => {
    confirmar('Excluir insumo', 'Deseja apagar este insumo do estoque?', async () => {
      const { error } = await supabase.from('insumos').delete().eq('id', editando.id);
      if (error) return aviso('Erro ao excluir', traduzErro(error));
      setAberto(false);
      recarregar();
    });
  };

  const abrirMov = (insumo, tipo) => {
    setQtdMov('');
    setMov({ insumo, tipo });
  };
  const salvarMov = async () => {
    const q = lerNumero(qtdMov);
    if (!(q > 0)) return aviso('Atenção', 'Informe uma quantidade maior que zero.');
    const atual = Number(mov.insumo.quantidade);
    const novo = mov.tipo === 'entrada' ? atual + q : atual - q;
    if (novo < 0) {
      return aviso('Saldo insuficiente', `Há apenas ${numero(atual)} ${mov.insumo.unidade_medida} em estoque.`);
    }
    setSalvando(true);
    const { error } = await supabase.from('insumos').update({ quantidade: novo }).eq('id', mov.insumo.id);
    setSalvando(false);
    if (error) return aviso('Erro ao salvar', traduzErro(error));
    const baixo = novo <= Number(mov.insumo.qtd_minima);
    const nome = mov.insumo.nome;
    const un = mov.insumo.unidade_medida;
    setMov(null);
    recarregar();
    if (baixo && mov.tipo === 'baixa') {
      aviso('⚠️ Estoque baixo', `${nome} chegou a ${numero(novo)} ${un}, no limite mínimo ou abaixo dele.`);
    }
  };

  return (
    <Tela carregando={carregando} aoAtualizar={recarregar} offline={offline} erro={erro} aoAdicionar={abrirNovo}>
      {dados.length === 0 && !carregando ? (
        <Vazio texto="Nenhum insumo cadastrado. Toque no + para adicionar ração, vacinas, medicamentos..." />
      ) : null}

      {dados.map((i) => {
        const baixo = Number(i.quantidade) <= Number(i.qtd_minima);
        return (
          <Cartao
            key={i.id}
            aoPressionar={() => abrirEdicao(i)}
            estilo={baixo ? { borderColor: cores.vermelho, backgroundColor: cores.vermelhoClaro } : null}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: cores.texto }}>📦 {i.nome}</Text>
                <Text style={{ color: cores.suave, marginTop: 2 }}>
                  {rotuloDe(CATEGORIAS_INSUMO, i.categoria)} · mínimo {numero(i.qtd_minima)} {i.unidade_medida}
                </Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: '800', color: baixo ? cores.vermelho : cores.verdeMedio }}>
                {numero(i.quantidade)} {i.unidade_medida}
              </Text>
            </View>
            {baixo ? (
              <View style={{ marginTop: 8 }}>
                <Selo texto="ESTOQUE BAIXO" cor={cores.vermelho} fundo="#FFFFFF" />
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Botao titulo="− Baixa" tipo="contorno" pequeno aoPressionar={() => abrirMov(i, 'baixa')} />
              </View>
              <View style={{ flex: 1, marginLeft: 6 }}>
                <Botao titulo="+ Entrada" pequeno aoPressionar={() => abrirMov(i, 'entrada')} />
              </View>
            </View>
          </Cartao>
        );
      })}

      <Formulario
        visivel={aberto}
        titulo={editando ? 'Editar insumo' : 'Novo insumo'}
        aoFechar={() => setAberto(false)}
        aoSalvar={salvar}
        salvando={salvando}
        extra={
          editando ? (
            <View style={{ marginTop: 8 }}>
              <Botao titulo="Excluir insumo" tipo="perigo" pequeno aoPressionar={excluir} />
            </View>
          ) : null
        }
      >
        <Campo rotulo="Nome *" value={f.nome} onChangeText={set('nome')} placeholder="Ex.: Ração 22% proteína" />
        <Chips rotulo="Categoria" opcoes={CATEGORIAS_INSUMO} valor={f.categoria} aoEscolher={set('categoria')} />
        {!editando && salvosNaCategoria.length > 0 ? (
          <View>
            <Chips
              rotulo="Já cadastrados nesta categoria (toque para usar)"
              opcoes={salvosNaCategoria.map((i) => i.nome)}
              valor={f.nome}
              aoEscolher={usarSalvo}
            />
            <Text style={{ color: cores.suave, fontSize: 12, marginTop: -6, marginBottom: 12 }}>
              Se o nome for igual a um já cadastrado, a quantidade informada é somada ao estoque dele.
            </Text>
          </View>
        ) : null}
        <Chips rotulo="Unidade de medida" opcoes={UNIDADES} valor={f.unidade} aoEscolher={set('unidade')} />
        <Campo
          rotulo="Quantidade em estoque"
          value={f.quantidade}
          onChangeText={set('quantidade')}
          placeholder="Ex.: 500"
          keyboardType="decimal-pad"
        />
        <Campo
          rotulo="Quantidade mínima (alerta)"
          value={f.minima}
          onChangeText={set('minima')}
          placeholder="Ex.: 100"
          keyboardType="decimal-pad"
        />
      </Formulario>

      <Formulario
        visivel={!!mov}
        titulo={mov ? `${mov.tipo === 'entrada' ? 'Entrada' : 'Baixa'}: ${mov.insumo.nome}` : ''}
        aoFechar={() => setMov(null)}
        aoSalvar={salvarMov}
        salvando={salvando}
      >
        {mov ? (
          <>
            <Text style={{ color: cores.suave, marginBottom: 10 }}>
              Saldo atual: {numero(mov.insumo.quantidade)} {mov.insumo.unidade_medida}
            </Text>
            <Campo
              rotulo={`Quantidade (${mov.insumo.unidade_medida})`}
              value={qtdMov}
              onChangeText={setQtdMov}
              placeholder="Ex.: 10"
              keyboardType="decimal-pad"
              autoFocus
            />
          </>
        ) : null}
      </Formulario>
    </Tela>
  );
}

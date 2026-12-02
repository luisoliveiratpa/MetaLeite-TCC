// =====================================================================
// ui.js  -  Componentes visuais reutilizados em todas as telas
// =====================================================================
import React from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { cores } from './util';

// Logo do aplicativo (envie o arquivo para assets/logo.png no Snack)
const imagemLogo = require('./assets/logo.png');

export function Logo({ tamanho = 110 }) {
  return (
    <Image
      source={imagemLogo}
      style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }}
      resizeMode="contain"
    />
  );
}

// Estrutura padrao de uma tela: faixa offline, erro, rolagem e botao "+"
export function Tela({ children, carregando, aoAtualizar, offline, erro, aoAdicionar }) {
  return (
    <View style={{ flex: 1, backgroundColor: cores.fundo }}>
      {offline ? (
        <View style={estilos.faixaOffline}>
          <Text style={estilos.faixaTexto}>
            Sem conexão: mostrando os últimos dados salvos (somente leitura)
          </Text>
        </View>
      ) : null}
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          aoAtualizar ? (
            <RefreshControl refreshing={!!carregando} onRefresh={aoAtualizar} />
          ) : undefined
        }
      >
        {erro && !offline ? (
          <View style={estilos.caixaErro}>
            <Text style={estilos.textoErro}>Não foi possível carregar: {erro}</Text>
            {/schema cache|does not exist|relation/i.test(erro) ? (
              <Text style={estilos.textoErro}>
                Dica: execute o script SQL do banco no Supabase (passo 2 do guia).
              </Text>
            ) : null}
          </View>
        ) : null}
        {carregando && !aoAtualizar ? <ActivityIndicator color={cores.verde} /> : null}
        {children}
      </ScrollView>
      {aoAdicionar ? (
        <TouchableOpacity style={estilos.fab} onPress={aoAdicionar} activeOpacity={0.8}>
          <Text style={estilos.fabTexto}>+</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function Cartao({ children, estilo, aoPressionar }) {
  if (aoPressionar) {
    return (
      <TouchableOpacity style={[estilos.cartao, estilo]} onPress={aoPressionar} activeOpacity={0.7}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={[estilos.cartao, estilo]}>{children}</View>;
}

export function Titulo({ children }) {
  return <Text style={estilos.titulo}>{children}</Text>;
}

export function Vazio({ texto }) {
  return <Text style={estilos.vazio}>{texto}</Text>;
}

// tipo: 'primario' | 'neutro' | 'perigo' | 'contorno'
export function Botao({ titulo, aoPressionar, tipo = 'primario', desabilitado, pequeno }) {
  const fundo = {
    primario: cores.verdeMedio,
    neutro: '#E5E7EB',
    perigo: cores.vermelho,
    contorno: 'transparent',
  }[tipo];
  const corTexto = tipo === 'neutro' || tipo === 'contorno' ? cores.texto : '#FFFFFF';
  return (
    <TouchableOpacity
      onPress={aoPressionar}
      disabled={desabilitado}
      activeOpacity={0.8}
      style={[
        estilos.botao,
        {
          backgroundColor: fundo,
          opacity: desabilitado ? 0.6 : 1,
          paddingVertical: pequeno ? 8 : 14,
          borderWidth: tipo === 'contorno' ? 1 : 0,
          borderColor: cores.borda,
        },
      ]}
    >
      <Text style={{ color: corTexto, fontWeight: '700', fontSize: pequeno ? 13 : 16 }}>
        {titulo}
      </Text>
    </TouchableOpacity>
  );
}

export function Campo({ rotulo, ...resto }) {
  return (
    <View style={{ marginBottom: 12 }}>
      {rotulo ? <Text style={estilos.rotulo}>{rotulo}</Text> : null}
      <TextInput style={estilos.campo} placeholderTextColor="#9CA3AF" {...resto} />
    </View>
  );
}

// opcoes: lista de textos ou de { valor, rotulo }
export function Chips({ rotulo, opcoes, valor, aoEscolher }) {
  return (
    <View style={{ marginBottom: 12 }}>
      {rotulo ? <Text style={estilos.rotulo}>{rotulo}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {opcoes.map((o) => {
          const item = typeof o === 'object' ? o : { valor: o, rotulo: o };
          const ativo = item.valor === valor;
          return (
            <TouchableOpacity
              key={String(item.valor)}
              onPress={() => aoEscolher(item.valor)}
              style={[
                estilos.chip,
                ativo && { backgroundColor: cores.verdeMedio, borderColor: cores.verdeMedio },
              ]}
            >
              <Text style={{ color: ativo ? '#FFFFFF' : cores.texto, fontSize: 14 }}>
                {item.rotulo}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// Janela de formulario (cadastro / edicao)
export function Formulario({ visivel, titulo, aoFechar, aoSalvar, salvando, children, extra }) {
  return (
    <Modal visible={visivel} animationType="slide" transparent onRequestClose={aoFechar}>
      <View style={estilos.fundoModal}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={estilos.caixaModal}
        >
          <Text style={estilos.tituloModal}>{titulo}</Text>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
          {extra}
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <View style={{ flex: 1, marginRight: 6 }}>
              <Botao titulo="Cancelar" tipo="neutro" aoPressionar={aoFechar} />
            </View>
            <View style={{ flex: 1, marginLeft: 6 }}>
              <Botao
                titulo={salvando ? 'Salvando...' : 'Salvar'}
                aoPressionar={aoSalvar}
                desabilitado={salvando}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// Cartao de indicador (numero grande) usado no Dashboard
export function Indicador({ rotulo, valor, cor = cores.verdeMedio, fundo = cores.card, largo }) {
  return (
    <View style={[estilos.indicador, { backgroundColor: fundo }, largo && { width: '100%' }]}>
      <Text style={{ color: cores.texto, fontSize: 13 }}>{rotulo}</Text>
      <Text style={{ color: cor, fontSize: 22, fontWeight: '800', marginTop: 4 }}>{valor}</Text>
    </View>
  );
}

// Selo colorido (ex.: "ESTOQUE BAIXO")
export function Selo({ texto, cor, fundo }) {
  return (
    <View style={{ backgroundColor: fundo, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ color: cor, fontSize: 12, fontWeight: '700' }}>{texto}</Text>
    </View>
  );
}

// Grafico de barras simples (RF08) feito apenas com Views
export function Barras({ itens, cor = cores.verdeMedio, formatar = (v) => String(v) }) {
  const maximo = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <View>
      {itens.map((i) => (
        <View key={i.rotulo} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 4 }}>
          <Text style={{ width: 70, fontSize: 12, color: cores.suave }}>{i.rotulo}</Text>
          <View style={{ flex: 1, height: 14, backgroundColor: cores.borda, borderRadius: 7, overflow: 'hidden' }}>
            <View style={{ width: `${(i.valor / maximo) * 100}%`, height: '100%', backgroundColor: i.cor || cor }} />
          </View>
          <Text style={{ width: 90, textAlign: 'right', fontSize: 12, color: cores.texto }}>
            {formatar(i.valor)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  faixaOffline: { backgroundColor: cores.amareloClaro, padding: 8 },
  faixaTexto: { color: cores.amarelo, fontSize: 12, textAlign: 'center' },
  caixaErro: { backgroundColor: cores.vermelhoClaro, padding: 12, borderRadius: 10, marginBottom: 12 },
  textoErro: { color: cores.vermelho, fontSize: 13 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: cores.verdeMedio,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabTexto: { color: '#FFFFFF', fontSize: 34, lineHeight: 38, fontWeight: '300' },
  cartao: {
    backgroundColor: cores.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  titulo: { fontSize: 17, fontWeight: '800', color: cores.verde, marginTop: 8, marginBottom: 8 },
  vazio: { textAlign: 'center', color: cores.suave, marginVertical: 24 },
  botao: { borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  rotulo: { fontSize: 13, color: cores.suave, marginBottom: 4, fontWeight: '600' },
  campo: {
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: cores.texto,
  },
  chip: {
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  fundoModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  caixaModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    maxHeight: '92%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  tituloModal: { fontSize: 20, fontWeight: '800', color: cores.verde, marginBottom: 12 },
  indicador: {
    width: '48.5%',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: cores.borda,
  },
});

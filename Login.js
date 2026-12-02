// =====================================================================
// Login.js  -  Cadastro e autenticacao do produtor (RF09)
// =====================================================================
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { configurado, supabase } from './supabase';
import { Botao, Campo, Cartao, Logo } from './ui';
import { aviso, cores, traduzErro } from './util';

export default function Login() {
  const [modoCadastro, setModoCadastro] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  const entrar = async () => {
    const mail = email.trim().toLowerCase();
    if (!mail || !senha) return aviso('Atenção', 'Informe e-mail e senha.');
    if (modoCadastro && !nome.trim()) return aviso('Atenção', 'Informe o seu nome.');
    if (modoCadastro && senha.length < 6) return aviso('Atenção', 'A senha deve ter pelo menos 6 caracteres.');

    setCarregando(true);
    try {
      if (modoCadastro) {
        const { data, error } = await supabase.auth.signUp({
          email: mail,
          password: senha,
          options: { data: { nome: nome.trim() } },
        });
        if (error) throw error;
        if (!data.session) {
          aviso(
            'Conta criada',
            'Confirme o e-mail enviado pelo Supabase e depois faça login. (Dica: desative "Confirm email" no painel do Supabase para entrar direto.)'
          );
          setModoCadastro(false);
        }
        // se data.session existir, o App detecta o login automaticamente
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password: senha });
        if (error) {
          if (/invalid login/i.test(error.message)) throw new Error('E-mail ou senha incorretos.');
          throw error;
        }
      }
    } catch (e) {
      aviso('Não foi possível entrar', traduzErro(e));
    }
    setCarregando(false);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={{ padding: 20, alignItems: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: 460 }}>
          <View style={{ alignItems: 'center', marginTop: 24, marginBottom: 16 }}>
            <Logo tamanho={150} />
            <Text style={{ fontSize: 30, fontWeight: '800', color: cores.verde, marginTop: 8 }}>MetaLeite</Text>
            <Text style={{ color: cores.suave, marginTop: 2 }}>Gestão simples para a pecuária leiteira</Text>
          </View>

          {!configurado ? (
            <Cartao estilo={{ backgroundColor: cores.amareloClaro, borderColor: cores.amarelo }}>
              <Text style={{ color: cores.amarelo, fontWeight: '700' }}>Banco de dados não configurado</Text>
              <Text style={{ color: cores.amarelo, marginTop: 4 }}>
                Abra o arquivo supabase.js e cole a Project URL e a Publishable key do seu projeto Supabase.
              </Text>
            </Cartao>
          ) : null}

          <Cartao>
            <Text style={{ fontSize: 18, fontWeight: '800', color: cores.texto, marginBottom: 12 }}>
              {modoCadastro ? 'Criar conta do produtor' : 'Entrar'}
            </Text>
            {modoCadastro ? (
              <Campo rotulo="Nome" value={nome} onChangeText={setNome} placeholder="Ex.: João da Silva" />
            ) : null}
            <Campo
              rotulo="E-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="voce@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Campo
              rotulo="Senha"
              value={senha}
              onChangeText={setSenha}
              placeholder="Mínimo 6 caracteres"
              secureTextEntry
              autoCapitalize="none"
            />
            <Botao
              titulo={carregando ? 'Aguarde...' : modoCadastro ? 'Criar conta' : 'Entrar'}
              aoPressionar={entrar}
              desabilitado={carregando}
            />
            <TouchableOpacity onPress={() => setModoCadastro(!modoCadastro)} style={{ marginTop: 16, alignItems: 'center' }}>
              <Text style={{ color: cores.verdeMedio, fontWeight: '700' }}>
                {modoCadastro ? 'Já tenho conta · Entrar' : 'Não tenho conta · Cadastrar'}
              </Text>
            </TouchableOpacity>
          </Cartao>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

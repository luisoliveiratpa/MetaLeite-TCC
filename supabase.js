// =====================================================================
// supabase.js  -  Camada de dados do MetaLeite
// Conecta o app ao banco PostgreSQL (Supabase) e oferece o hook useLista.
// =====================================================================
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

// >>> PASSO IMPORTANTE: troque os dois textos abaixo pelos dados do SEU projeto
// (Supabase > Project Settings > API Keys / Data API).
const SUPABASE_URL = 'COLE_AQUI_A_PROJECT_URL';
const SUPABASE_KEY = 'COLE_AQUI_A_PUBLISHABLE_KEY';

export const configurado =
  SUPABASE_URL.startsWith('https://') && !SUPABASE_KEY.startsWith('COLE_');

export const supabase = createClient(
  configurado ? SUPABASE_URL : 'https://exemplo.supabase.co',
  configurado ? SUPABASE_KEY : 'chave-nao-configurada',
  {
    auth: {
      storage: AsyncStorage, // guarda a sessao do produtor no aparelho
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

// Limpa os dados guardados para uso sem internet (chamado no logout)
export async function limparCache() {
  try {
    const chaves = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(chaves.filter((k) => k.startsWith('cache:')));
  } catch (e) {
    // sem problemas: apenas nao conseguiu limpar
  }
}

// Hook que carrega uma tabela inteira, recarrega ao voltar para a tela
// e guarda uma copia local para consulta quando estiver sem internet.
export function useLista(tabela, { select = '*', ordem = null, asc = false } = {}) {
  const [dados, setDados] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [offline, setOffline] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    const chave = `cache:${tabela}:${select}`;
    try {
      let consulta = supabase.from(tabela).select(select);
      if (ordem) consulta = consulta.order(ordem, { ascending: asc });
      const { data, error } = await consulta;
      if (error) throw error;
      setDados(data || []);
      setErro(null);
      setOffline(false);
      AsyncStorage.setItem(chave, JSON.stringify(data || [])).catch(() => {});
    } catch (e) {
      setErro(e && e.message ? e.message : 'Erro ao carregar dados');
      try {
        const copia = await AsyncStorage.getItem(chave);
        if (copia) {
          setDados(JSON.parse(copia));
          setOffline(true);
        }
      } catch (e2) {
        // sem copia local
      }
    }
    setCarregando(false);
  }, [tabela, select, ordem, asc]);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar])
  );

  return { dados, carregando, erro, offline, recarregar: carregar };
}

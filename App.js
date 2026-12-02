// =====================================================================
// App.js  -  MetaLeite: controle de sessao (login) e navegacao por abas
// =====================================================================
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { limparCache, supabase } from './supabase';
import { Logo } from './ui';
import { cores } from './util';
import Login from './Login';
import Dashboard from './Dashboard';
import Rebanho from './Rebanho';
import Producao from './Producao';
import Vacinas from './Vacinas';
import Estoque from './Estoque';
import Financeiro from './Financeiro';

const Abas = createBottomTabNavigator();

const icone = (emoji) => ({ focused }) => (
  <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>
);

export default function App() {
  const [sessao, setSessao] = useState(null);
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSessao(data.session))
      .catch(() => setSessao(null))
      .finally(() => setVerificando(false));

    const { data: escuta } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      setSessao(novaSessao);
    });
    return () => escuta.subscription.unsubscribe();
  }, []);

  const sair = async () => {
    await supabase.auth.signOut();
    await limparCache();
  };

  if (verificando) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.fundo }}>
        <Logo tamanho={140} />
        <ActivityIndicator color={cores.verde} style={{ marginTop: 20 }} />
      </View>
    );
  }

  if (!sessao) {
    return (
      <SafeAreaProvider>
        <Login />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Abas.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: cores.verde },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: { fontWeight: '800' },
            tabBarActiveTintColor: cores.verde,
            tabBarLabelStyle: { fontSize: 11 },
            headerRight: () => (
              <TouchableOpacity onPress={sair} style={{ paddingHorizontal: 16 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Sair</Text>
              </TouchableOpacity>
            ),
          }}
        >
          <Abas.Screen name="Início" component={Dashboard} options={{ title: 'MetaLeite', tabBarLabel: 'Início', tabBarIcon: icone('🏠') }} />
          <Abas.Screen name="Rebanho" component={Rebanho} options={{ tabBarIcon: icone('🐄') }} />
          <Abas.Screen name="Produção" component={Producao} options={{ tabBarIcon: icone('🥛') }} />
          <Abas.Screen name="Vacinas" component={Vacinas} options={{ tabBarIcon: icone('💉') }} />
          <Abas.Screen name="Estoque" component={Estoque} options={{ tabBarIcon: icone('📦') }} />
          <Abas.Screen name="Finanças" component={Financeiro} options={{ tabBarIcon: icone('💰') }} />
        </Abas.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

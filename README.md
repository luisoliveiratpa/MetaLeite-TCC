<p align="center"><img src="logo.png" width="180"></p>

# MetaLeite

Aplicativo móvel para gestão de propriedades de pecuária leiteira, desenvolvido como Trabalho de Conclusão de Curso (TCC) do Curso Técnico em Desenvolvimento de Sistemas da Etec Profª Ilza Nascimento Pintus (São José dos Campos – SP), 2026.

- **Autor:** Luís Henrique Maciel Oliveira
- **Orientador:** Prof. Jean Carlos Lourenço Costa

## Sobre o projeto

Muitos pequenos e médios produtores de leite ainda controlam rebanho, vacinas, estoque e finanças em cadernos e anotações informais. O MetaLeite reúne essas rotinas em um único aplicativo, simples de usar no celular, com os dados de cada produtor isolados dos demais.

## Funcionalidades

- **Início:** resumo da propriedade, alertas de vacinas, estoque baixo e animais em período seco.
- **Rebanho:** cadastro de animais (brinco duplicado é bloqueado), situação reprodutiva, data de inseminação, parto previsto e aviso de secagem (60 dias antes do parto).
- **Produção:** lançamento diário de leite por vaca, filtros por dia e por mês e histórico completo de cada animal.
- **Vacinas:** agenda de vacinas e reforços com alertas.
- **Estoque:** controle de insumos por categoria (incluindo volumoso), baixa de saldo e alerta de estoque mínimo; nomes repetidos são unificados.
- **Finanças:** receitas e despesas por mês, lançamentos consolidados e análise de desempenho por animal (receita do leite menos custo de ração e volumoso), com ranking.

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Front-end | React Native, Expo (SDK 54), JavaScript, React Navigation, AsyncStorage |
| Back-end | Supabase, PostgreSQL, Supabase Auth, API REST, Row Level Security (RLS) |
| Ferramentas | Expo Snack, Expo Go, Supabase SQL Editor |

## Como executar

1. Crie um projeto gratuito no [Supabase](https://supabase.com).
2. No **SQL Editor** do Supabase, execute o arquivo `banco_de_dados/01_banco_metaleite.sql`. Ele cria todas as tabelas, as regras de segurança (RLS) e o gatilho de cadastro de usuário.
   - Os arquivos `02` a `05` são atualizações para quem já tinha uma versão anterior do banco. Em uma instalação nova, não são necessários.
3. Em **Settings → API**, copie a *Project URL* e a *Publishable key*.
4. Crie um projeto no [Expo Snack](https://snack.expo.dev) (SDK 54) e copie para ele os arquivos .js e o package.json deste repositório. Crie também a pasta assets no Snack e envie nela o arquivo logo.png da pasta assets deste repositório.
5. No arquivo `supabase.js`, substitua os valores de exemplo pela URL e pela chave do seu projeto.
6. Execute no emulador Android do Snack ou no aplicativo Expo Go.

> **Atenção:** o arquivo `supabase.js` deste repositório contém apenas valores de exemplo. Nunca publique as chaves do seu projeto.

## Resultados dos testes

- 12 casos de teste funcional, todos aprovados.
- 6 tarefas de usabilidade, todas concluídas pelos participantes.
- Requisitos funcionais: 8 de 10 atendidos integralmente e 2 parcialmente (RF04 e RF08).

## Limitações e trabalhos futuros

- O aplicativo exige conexão com a internet para gravar dados; os registros consultados ficam em cache somente para leitura.
- O plano gratuito do Supabase pausa o projeto após 7 dias de inatividade e não faz backup automático.
- Trabalhos futuros: funcionamento offline com sincronização, versão para iOS, publicação nas lojas, integração com coletores automáticos de tanques e emissão de nota fiscal rural.

## Trabalho escrito

O texto completo do TCC (fundamentação, modelagem, implementação, testes e referências) está disponível na versão entregue à Etec.

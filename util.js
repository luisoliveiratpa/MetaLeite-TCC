// =====================================================================
// util.js  -  Cores, formatacao (R$, datas), mensagens e regras de negocio
// =====================================================================
import { Alert, Platform } from 'react-native';

export const cores = {
  verde: '#1B5E20',
  verdeMedio: '#2E7D32',
  verdeClaro: '#E8F5E9',
  vermelho: '#C62828',
  vermelhoClaro: '#FDECEA',
  amarelo: '#B26A00',
  amareloClaro: '#FFF4D6',
  fundo: '#F5F7FA',
  card: '#FFFFFF',
  texto: '#1F2933',
  suave: '#6B7280',
  borda: '#E2E8F0',
};

// ---------- Listas de opcoes (valor gravado no banco / texto mostrado) ----------
export const STATUS_PRODUTIVO = [
  { valor: 'Lactacao', rotulo: 'Em lactação' },
  { valor: 'Seca', rotulo: 'Seca' },
  { valor: 'Novilha', rotulo: 'Novilha' },
  { valor: 'Bezerro', rotulo: 'Bezerro(a)' },
];
export const ESTADO_REPRODUTIVO = [
  { valor: 'Vazia', rotulo: 'Vazia' },
  { valor: 'Inseminada', rotulo: 'Inseminada' },
  { valor: 'Prenhe', rotulo: 'Prenhe' },
];
export const CATEGORIAS_INSUMO = [
  { valor: 'Racao', rotulo: 'Ração' },
  { valor: 'Volumoso', rotulo: 'Volumoso' },
  { valor: 'Vacina', rotulo: 'Vacina' },
  { valor: 'Medicamento', rotulo: 'Medicamento' },
  { valor: 'Outro', rotulo: 'Outro' },
];
export const rotuloDe = (lista, valor) => {
  const item = lista.find((i) => i.valor === valor);
  return item ? item.rotulo : valor;
};
export const rotuloAnimal = (a) =>
  a ? (a.nome ? `${a.brinco_numero} · ${a.nome}` : `${a.brinco_numero}`) : 'Rebanho (geral)';

// ---------- Numeros e dinheiro ----------
export const moeda = (v) => {
  const n = Number(v) || 0;
  const [inteiro, decimal] = Math.abs(n).toFixed(2).split('.');
  const milhar = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '-' : ''}R$ ${milhar},${decimal}`;
};
export const numero = (v) => String(parseFloat((Number(v) || 0).toFixed(2))).replace('.', ',');

// Aceita "12,5" ou "12.5" ou "1.250,50". Retorna NaN se invalido.
export const lerNumero = (texto) => {
  let s = String(texto == null ? '' : texto).trim();
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : NaN;
};

// ---------- Datas (banco usa AAAA-MM-DD, tela usa DD/MM/AAAA) ----------
const dois = (n) => String(n).padStart(2, '0');
const paraIso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

export const hojeIso = () => paraIso(new Date());
export const mesAtual = () => hojeIso().slice(0, 7);

export const somaDias = (iso, dias) => {
  const [y, m, d] = iso.split('-').map(Number);
  return paraIso(new Date(y, m - 1, d + dias));
};
export const diasAte = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const alvo = new Date(y, m - 1, d);
  const h = new Date();
  const hoje = new Date(h.getFullYear(), h.getMonth(), h.getDate());
  return Math.round((alvo - hoje) / 86400000);
};
export const isoParaBr = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
export const brParaIso = (br) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br || '');
  if (!m) return null;
  const [, d, mo, y] = m;
  const dt = new Date(Number(y), Number(mo) - 1, Number(d));
  const ok =
    dt.getFullYear() === Number(y) &&
    dt.getMonth() === Number(mo) - 1 &&
    dt.getDate() === Number(d) &&
    Number(y) >= 1990;
  return ok ? `${y}-${mo}-${d}` : null;
};
// Mascara enquanto digita: 25122026 -> 25/12/2026
export const maskData = (texto) => {
  const n = texto.replace(/\D/g, '').slice(0, 8);
  if (n.length > 4) return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}`;
  if (n.length > 2) return `${n.slice(0, 2)}/${n.slice(2)}`;
  return n;
};

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
export const nomeMes = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MESES[m - 1]} de ${y}`;
};
export const somaMes = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}`;
};

export const idadeTexto = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const h = new Date();
  let meses = (h.getFullYear() - y) * 12 + (h.getMonth() + 1 - m);
  if (h.getDate() < d) meses -= 1;
  if (meses < 0) return '';
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  const txtMes = `${resto} ${resto === 1 ? 'mês' : 'meses'}`;
  const txtAno = `${anos} ${anos === 1 ? 'ano' : 'anos'}`;
  if (anos === 0) return txtMes;
  return resto === 0 ? txtAno : `${txtAno} e ${txtMes}`;
};

// ---------- Mensagens (Alert.alert nao funciona na versao web do Snack) ----------
export const aviso = (titulo, mensagem) => {
  if (Platform.OS === 'web') {
    window.alert(mensagem ? `${titulo}\n\n${mensagem}` : titulo);
  } else {
    Alert.alert(titulo, mensagem);
  }
};
export const confirmar = (titulo, mensagem, aoConfirmar) => {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n\n${mensagem}`)) aoConfirmar();
  } else {
    Alert.alert(titulo, mensagem, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', style: 'destructive', onPress: aoConfirmar },
    ]);
  }
};
export const traduzErro = (erro) => {
  if (!erro) return '';
  if (erro.code === '23505') return 'Já existe um registro com este valor (duplicado).';
  if (erro.code === '23514') return 'Algum valor informado é inválido.';
  if (erro.code === '23503') return 'Este registro está ligado a outros dados.';
  const msg = erro.message || 'Erro desconhecido.';
  if (/fetch|network/i.test(msg)) return 'Sem conexão com a internet. Tente novamente.';
  return msg;
};

// ---------- Regra de negocio: reproducao e periodo seco ----------
export const GESTACAO_DIAS = 283; // gestacao media da vaca (parto previsto)
export const SECAGEM_DIAS = 60; // descanso minimo antes do parto, sem ordenha
export const ALERTA_SECAGEM_DIAS = 15; // avisa quando faltam ate 15 dias para secar

// Datas previstas a partir da data da inseminacao (AAAA-MM-DD)
export const partoPrevisto = (inseminacaoIso) => somaDias(inseminacaoIso, GESTACAO_DIAS);
export const inicioSecagem = (inseminacaoIso) => somaDias(inseminacaoIso, GESTACAO_DIAS - SECAGEM_DIAS);

// Situacao da secagem de uma vaca prenhe.
// Retorna null (nada a mostrar) ou { texto, cor, fundo, pendente, parto }
export function situacaoSecagem(a) {
  if (!a || a.estado_reprodutivo !== 'Prenhe' || !a.data_inseminacao) return null;
  const parto = partoPrevisto(a.data_inseminacao);
  const secar = inicioSecagem(a.data_inseminacao);
  const d = diasAte(secar);
  const vermelho = { cor: cores.vermelho, fundo: cores.vermelhoClaro };
  const amarelo = { cor: cores.amarelo, fundo: cores.amareloClaro };
  const verde = { cor: cores.verdeMedio, fundo: cores.verdeClaro };
  const cinza = { cor: cores.suave, fundo: '#EEF1F5' };
  if (a.status_produtivo === 'Seca') {
    const p = diasAte(parto);
    const txt = p < 0 ? `Parto previsto há ${-p} dia(s)` : `Seca · parto previsto em ${isoParaBr(parto)}`;
    return { ...(p < 0 ? vermelho : verde), texto: txt, pendente: p < 0, parto, secar };
  }
  if (d < 0) return { ...vermelho, texto: `Secagem atrasada há ${-d} dia(s)`, pendente: true, parto, secar };
  if (d === 0) return { ...amarelo, texto: 'Secar hoje', pendente: true, parto, secar };
  if (d <= ALERTA_SECAGEM_DIAS) return { ...amarelo, texto: `Secar em ${d} dia(s)`, pendente: true, parto, secar };
  return { ...cinza, texto: `Secar em ${isoParaBr(secar)}`, pendente: false, parto, secar };
}

// ---------- Regra de negocio: situacao de uma vacina (RF03) ----------
// Retorna { texto, cor, fundo, pendente, acao } - acao: 'aplicar' | 'reforco' | null
export function situacaoVacina(v) {
  const vermelho = { cor: cores.vermelho, fundo: cores.vermelhoClaro };
  const amarelo = { cor: cores.amarelo, fundo: cores.amareloClaro };
  const verde = { cor: cores.verdeMedio, fundo: cores.verdeClaro };
  const cinza = { cor: cores.suave, fundo: '#EEF1F5' };

  if (!v.aplicada) {
    const d = diasAte(v.data_aplicacao);
    if (d < 0) return { ...vermelho, texto: `Atrasada há ${-d} dia(s)`, pendente: true, acao: 'aplicar' };
    if (d === 0) return { ...amarelo, texto: 'Aplicar hoje', pendente: true, acao: 'aplicar' };
    if (d <= 7) return { ...amarelo, texto: `Aplicar em ${d} dia(s)`, pendente: true, acao: 'aplicar' };
    return { ...cinza, texto: `Agendada para ${isoParaBr(v.data_aplicacao)}`, pendente: false, acao: 'aplicar' };
  }
  if (v.data_reforco) {
    const d = diasAte(v.data_reforco);
    if (d < 0) return { ...vermelho, texto: `Reforço atrasado há ${-d} dia(s)`, pendente: true, acao: 'reforco' };
    if (d === 0) return { ...amarelo, texto: 'Reforço hoje', pendente: true, acao: 'reforco' };
    if (d <= 7) return { ...amarelo, texto: `Reforço em ${d} dia(s)`, pendente: true, acao: 'reforco' };
    return { ...verde, texto: `Aplicada · reforço em ${isoParaBr(v.data_reforco)}`, pendente: false, acao: 'reforco' };
  }
  return { ...verde, texto: 'Aplicada', pendente: false, acao: null };
}

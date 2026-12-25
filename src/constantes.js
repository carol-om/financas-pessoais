import { Utensils, ShoppingBag, House, Bus, Car, Heart, Laptop, Landmark, TrendingUp, Shapes, Star, CircleHelp, HandCoins, Gift, ArrowRightLeft, Target, Plane, GraduationCap, PiggyBank } from 'lucide-react'

// [id, nome, natureza, ícone, cor, [[sub, nome, natureza]]]  O obrigatório, N necessário, D desejo
export const GRUPOS = [
  ['comida', 'Comidas e bebidas', 'N', Utensils, '#B4530A', [['mercado', 'Mercado', 'N'], ['restaurante', 'Restaurante e lanche', 'D'], ['bar', 'Bar e café', 'D']]],
  ['compras', 'Compras', 'D', ShoppingBag, '#A0276B', [['roupas', 'Roupas e calçados', 'N'], ['casa', 'Casa e jardim', 'N'], ['farmacia', 'Farmácia', 'N'], ['eletronicos', 'Eletrônicos', 'D'], ['presentes', 'Presentes', 'D']]],
  ['moradia', 'Moradia', 'O', House, '#7A5230', [['aluguel', 'Aluguel', 'O'], ['financiamento', 'Financiamento imobiliário', 'O'], ['condominio', 'Condomínio', 'O'], ['contas', 'Água, luz e gás', 'O'], ['manutencao', 'Manutenção', 'N']]],
  ['transporte', 'Transporte', 'N', Bus, '#1F5FAD', [['publico', 'Transporte público', 'N'], ['aplicativo', 'Aplicativo e táxi', 'D'], ['viagem', 'Viagem longa', 'D']]],
  ['veiculo', 'Veículo', 'N', Car, '#4B4FA6', [['combustivel', 'Combustível', 'N'], ['financiamento', 'Financiamento de veículo', 'O'], ['manutencao', 'Manutenção', 'N'], ['seguro', 'Seguro e impostos', 'O'], ['estacionamento', 'Estacionamento', 'N']]],
  ['vida', 'Vida e entretenimento', 'D', Heart, '#B12F45', [['saude', 'Saúde', 'N'], ['educacao', 'Educação', 'N'], ['academia', 'Academia e esporte', 'D'], ['lazer', 'Lazer e eventos', 'D'], ['beleza', 'Beleza', 'D']]],
  ['comunicacao', 'Comunicação e PC', 'N', Laptop, '#0B7285', [['internet', 'Internet e telefone', 'N'], ['software', 'Software, aplicativos e jogos', 'D']]],
  ['financeiras', 'Despesas financeiras', 'O', Landmark, '#5B6875', [['juros', 'Empréstimos e juros', 'O'], ['taxas', 'Taxas e tarifas', 'O'], ['impostos', 'Impostos', 'O'], ['multas', 'Multas', 'O']]],
  ['investimentos', 'Investimentos', 'D', TrendingUp, '#2F7D32', [['aplicacoes', 'Aplicações', 'D'], ['poupanca', 'Poupança', 'D']]],
  ['outros', 'Outros', 'N', Shapes, '#6B5B95', []],
  ['personalizado', 'Personalizado', 'D', Star, '#955800', []],
  ['desconhecida', 'Despesa desconhecida', 'N', CircleHelp, '#6B7280', []],
  ['receita', 'Receita', '', HandCoins, '#1B7F50', [['salario', 'Salário'], ['extra', 'Renda extra'], ['venda', 'Venda'], ['reembolso', 'Reembolso'], ['presente', 'Presente']]],
  ['receita-desconhecida', 'Receita desconhecida', '', Gift, '#1B7F50', []],
]

export function categoria(id) {
  if (!id) return { nome: 'Transferência', Icone: ArrowRightLeft, cor: '#5B6875' }
  const [g, s] = id.split('/')
  const grupo = GRUPOS.find(x => x[0] === g) ?? GRUPOS.find(x => x[0] === 'outros')
  return { nome: grupo[5].find(x => x[0] === s)?.[1] ?? grupo[1], Icone: grupo[3], cor: grupo[4] }
}

export const TIPOS_CONTA = [['dinheiro', 'Dinheiro'], ['corrente', 'Conta corrente'], ['credito', 'Cartão de crédito'], ['poupanca', 'Poupança'], ['investimento', 'Investimento'], ['outro', 'Outro']]
export const MOEDAS = [['BRL', 'Real', 'real'], ['USD', 'Dólar', 'dólar'], ['EUR', 'Euro', 'euro'], ['GBP', 'Libra', 'libra'], ['ARS', 'Peso argentino', 'peso argentino'], ['UYU', 'Peso uruguaio', 'peso uruguaio'], ['PYG', 'Guarani', 'guarani']]
export const PAGAMENTOS = [['dinheiro', 'Dinheiro'], ['debito', 'Débito'], ['credito', 'Crédito'], ['pix', 'Pix'], ['boleto', 'Boleto'], ['transferencia', 'Transferência']]
export const GARANTIAS = [['', 'Nenhuma'], ['3', '3 meses'], ['6', '6 meses'], ['12', '1 ano'], ['24', '2 anos'], ['outra', 'Outra data']]
export const CORES = ['#0F5C63', '#1F5FAD', '#4B4FA6', '#A0276B', '#BF3B2B', '#B4530A', '#1B7F50', '#5B6875']
export const ICONES = { alvo: Target, cofre: PiggyBank, casa: House, carro: Car, viagem: Plane, presente: Gift, estudo: GraduationCap, saude: Heart, computador: Laptop, estrela: Star }

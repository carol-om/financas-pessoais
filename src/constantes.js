import { Utensils, ShoppingBag, House, Bus, Car, Heart, Laptop, Landmark, TrendingUp, Shapes, Star, CircleHelp, HandCoins, Gift, Target, Plane, GraduationCap, PiggyBank, PawPrint, Baby, Shirt, Dumbbell, Coffee, Wrench } from 'lucide-react'

export const ICONES = {
  alvo: Target, cofre: PiggyBank, casa: House, carro: Car, viagem: Plane, presente: Gift, estudo: GraduationCap, saude: Heart, computador: Laptop, estrela: Star,
  comida: Utensils, compras: ShoppingBag, onibus: Bus, banco: Landmark, grafico: TrendingUp, formas: Shapes, duvida: CircleHelp, dinheiro: HandCoins,
  animal: PawPrint, crianca: Baby, roupa: Shirt, esporte: Dumbbell, cafe: Coffee, ferramenta: Wrench,
}

// natureza: O obrigatório, N necessário, D desejo
const g = (id, nome, natureza, icone, cor, subs = [], receita = false) =>
  ({ id, nome, natureza, icone, cor, receita, subs: subs.map(([s, n, nat = '']) => ({ id: s, nome: n, natureza: nat })) })

// só o ponto de partida: depois a lista fica salva nos dados e é editada em Mais > Categorias
export const CATEGORIAS_PADRAO = [
  g('comida', 'Comidas e bebidas', 'N', 'comida', '#B4530A', [['mercado', 'Mercado', 'N'], ['restaurante', 'Restaurante e lanche', 'D'], ['bar', 'Bar e café', 'D']]),
  g('compras', 'Compras', 'D', 'compras', '#A0276B', [['roupas', 'Roupas e calçados', 'N'], ['casa', 'Casa e jardim', 'N'], ['farmacia', 'Farmácia', 'N'], ['eletronicos', 'Eletrônicos', 'D'], ['presentes', 'Presentes', 'D']]),
  g('moradia', 'Moradia', 'O', 'casa', '#7A5230', [['aluguel', 'Aluguel', 'O'], ['financiamento', 'Financiamento imobiliário', 'O'], ['condominio', 'Condomínio', 'O'], ['contas', 'Água, luz e gás', 'O'], ['manutencao', 'Manutenção', 'N']]),
  g('transporte', 'Transporte', 'N', 'onibus', '#1F5FAD', [['publico', 'Transporte público', 'N'], ['aplicativo', 'Aplicativo e táxi', 'D'], ['viagem', 'Viagem longa', 'D']]),
  g('veiculo', 'Veículo', 'N', 'carro', '#4B4FA6', [['combustivel', 'Combustível', 'N'], ['financiamento', 'Financiamento de veículo', 'O'], ['manutencao', 'Manutenção', 'N'], ['seguro', 'Seguro e impostos', 'O'], ['estacionamento', 'Estacionamento', 'N']]),
  g('vida', 'Vida e entretenimento', 'D', 'saude', '#B12F45', [['saude', 'Saúde', 'N'], ['educacao', 'Educação', 'N'], ['academia', 'Academia e esporte', 'D'], ['lazer', 'Lazer e eventos', 'D'], ['beleza', 'Beleza', 'D']]),
  g('comunicacao', 'Comunicação e PC', 'N', 'computador', '#0B7285', [['internet', 'Internet e telefone', 'N'], ['software', 'Software, aplicativos e jogos', 'D']]),
  g('financeiras', 'Despesas financeiras', 'O', 'banco', '#5B6875', [['juros', 'Empréstimos e juros', 'O'], ['taxas', 'Taxas e tarifas', 'O'], ['impostos', 'Impostos', 'O'], ['multas', 'Multas', 'O']]),
  g('investimentos', 'Investimentos', 'D', 'grafico', '#2F7D32', [['aplicacoes', 'Aplicações', 'D'], ['poupanca', 'Poupança', 'D']]),
  g('outros', 'Outros', 'N', 'formas', '#6B5B95'),
  g('personalizado', 'Personalizado', 'D', 'estrela', '#955800'),
  g('desconhecida', 'Despesa desconhecida', 'N', 'duvida', '#6B7280'),
  g('receita', 'Receita', '', 'dinheiro', '#1B7F50', [['salario', 'Salário'], ['extra', 'Renda extra'], ['venda', 'Venda'], ['reembolso', 'Reembolso'], ['presente', 'Presente']], true),
  g('receita-desconhecida', 'Receita desconhecida', '', 'presente', '#1B7F50', [], true),
]
export const CORES_CATEGORIA = [...new Set(CATEGORIAS_PADRAO.map(x => x.cor))]
export const NATUREZAS = [['O', 'Obrigatório'], ['N', 'Necessário'], ['D', 'Desejo']]

export const TIPOS_CONTA = [['dinheiro', 'Dinheiro'], ['corrente', 'Conta corrente'], ['credito', 'Cartão de crédito'], ['poupanca', 'Poupança'], ['investimento', 'Investimento'], ['outro', 'Outro']]
export const MOEDAS = [['BRL', 'Real', 'real'], ['USD', 'Dólar', 'dólar'], ['EUR', 'Euro', 'euro'], ['GBP', 'Libra', 'libra'], ['ARS', 'Peso argentino', 'peso argentino'], ['UYU', 'Peso uruguaio', 'peso uruguaio'], ['PYG', 'Guarani', 'guarani']]
export const PAGAMENTOS = [['dinheiro', 'Dinheiro'], ['debito', 'Débito'], ['credito', 'Crédito'], ['pix', 'Pix'], ['boleto', 'Boleto'], ['transferencia', 'Transferência']]
export const GARANTIAS = [['', 'Nenhuma'], ['3', '3 meses'], ['6', '6 meses'], ['12', '1 ano'], ['24', '2 anos'], ['outra', 'Outra data']]
export const CORES = ['#0F5C63', '#1F5FAD', '#4B4FA6', '#A0276B', '#BF3B2B', '#B4530A', '#1B7F50', '#5B6875']

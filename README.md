<p align="center">
  <img src="assets/logo.png" alt="Logo do app Finanças" width="140">
</p>

<h1 align="center">Finanças</h1>

<p align="center">
  Aplicativo Android de controle financeiro pessoal: offline, sem cadastro e sem anúncios.
</p>

<p align="center">
  <a href="https://github.com/carol-om/financas-pessoais/releases/latest"><strong>Baixar a versão mais recente</strong></a>
</p>

## Sobre

O **Finanças** foi criado para registrar gastos em poucos toques e responder, com números confiáveis, para onde o dinheiro está indo. Os dados ficam no aparelho: não há login, servidor nem envio de informações.

## Telas

<table>
  <tr>
    <td align="center"><img src="docs/inicio.png" alt="Tela Início" width="250"><br>Início</td>
    <td align="center"><img src="docs/novo.png" alt="Tela Novo registro" width="250"><br>Novo registro</td>
    <td align="center"><img src="docs/estatisticas.png" alt="Tela Estatísticas" width="250"><br>Estatísticas</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/contas.png" alt="Tela Contas" width="250"><br>Contas</td>
    <td align="center"><img src="docs/orcamentos.png" alt="Tela Orçamentos" width="250"><br>Orçamentos</td>
    <td align="center"><img src="docs/metas.png" alt="Tela Metas" width="250"><br>Metas</td>
  </tr>
</table>

<sub>Imagens com dados fictícios.</sub>

## Funcionalidades

| Módulo | O que faz |
|---|---|
| **Início** | Saldo total, contas, avisos de vencimento e cartões personalizáveis |
| **Contas** | Contas de diferentes tipos e moedas, com saldo calculado |
| **Registros** | Despesas, receitas e transferências, com calculadora, modelos, comprovantes e busca |
| **Pagamentos planejados** | Contas a pagar e a receber, únicas ou recorrentes |
| **Orçamentos** | Limites semanais, mensais, anuais ou de uma vez só, com alerta de estouro |
| **Metas** | Acompanhamento de quanto falta para cada objetivo |
| **Dívidas** | Controle do que você emprestou e do que deve |
| **Estatísticas** | Gráficos de saldo, fluxo de caixa, gastos, crédito, relatórios e ativos |
| **Listas de compras** | Itens, valores e total previsto |
| **Garantias** | Prazos de garantia dos produtos comprados |
| **Categorias** | Categorias e subcategorias personalizáveis |

## Instalação

Requer Android 7.0 ou superior.

1. No celular, abra a [página da versão mais recente](https://github.com/carol-om/financas-pessoais/releases/latest).
2. Baixe o arquivo `financas-pessoais.apk`.
3. Abra o arquivo e, se o Android pedir, permita a instalação por essa fonte.

Para atualizar, instale a nova versão **por cima** da atual. Desinstalar o app apaga os dados.

## Privacidade

- Funciona totalmente sem internet.
- O app não coleta dados. Informações só saem por ele quando você toca em compartilhar.
- Não há cópia de segurança própria. O backup automático do Android, se ativado no celular, pode incluir os dados do app.

## Tecnologias

- [React](https://react.dev) e [Vite](https://vite.dev)
- [Capacitor 8](https://capacitorjs.com) para gerar o app Android
- [Lucide](https://lucide.dev) para os ícones
- Gráficos em SVG desenhados no próprio projeto
- [GitHub Actions](.github/workflows/apk.yml) para testar, assinar e publicar o APK

## Desenvolvimento

É necessário ter o Node.js 22.

```bash
npm ci          # instala as dependências
npm run dev     # abre no navegador
npm test        # testa os cálculos
npm run build   # gera a versão final
```

### Estrutura

```
src/
├── App.jsx           navegação
├── dados.js          leitura e gravação dos dados
├── calculos.js       todas as contas com dinheiro (testadas)
├── constantes.js     categorias iniciais, moedas, ícones e cores
├── ui.jsx            componentes da interface
├── graficos.jsx      gráficos
├── cartoes.jsx       cartões de estatísticas
└── telas/            uma tela por arquivo
```

Os valores são guardados em centavos (números inteiros), o que evita erros de arredondamento.

### Publicação

Cada alteração de código enviada à branch `main` gera um APK em [Releases](https://github.com/carol-om/financas-pessoais/releases). A assinatura usa os segredos `CHAVE_BASE64` e `CHAVE_SENHA` do repositório, que nunca devem ser incluídos no código.

## Autora

Desenvolvido por [carol-om](https://github.com/carol-om), com auxílio de inteligência artificial.

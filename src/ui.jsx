export function Tela({ titulo, children }) {
  return (
    <>
      <header className="topo"><h1>{titulo}</h1></header>
      <main>{children}</main>
    </>
  )
}

export const Vazio = ({ frase }) => <p className="vazio">{frase}</p>

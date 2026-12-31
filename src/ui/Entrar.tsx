import { useState } from 'react'
import { entrar, jogarAnonimo, useConta } from '../conta/index.ts'
import Dialogo from './Dialogo.tsx'
import { clique } from './util.ts'

function LogoGoogle() {
  return <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
}

/** Leva a pessoa para o Google. Se não der para sair da página, o botão volta. */
export function BotaoGoogle({ texto = 'Entrar com Google' }: { texto?: string }) {
  const [indo, setIndo] = useState(false)
  const ir = () => { clique(); setIndo(true); entrar().catch(() => {}).finally(() => setIndo(false)) }
  return <button className="btn btn-google" disabled={indo} onClick={ir}><LogoGoogle /> {indo ? 'Abrindo o Google…' : texto}</button>
}

/** Convite do hub, para quem ainda não escolheu onde guardar a partida. */
export default function Entrar() {
  const erro = useConta(s => s.erro)
  return <Dialogo titulo="Onde guardar a sua ficha?" classe="entrar" aoFechar={() => jogarAnonimo(false)}>
    <h2>Quer abrir uma ficha?</h2>
    <p><b>Com Google</b>, partida, gavetas, finais e histórico ficam no servidor e abrem em qualquer aparelho.</p>
    <p><b>Como anônimo</b>, tudo fica só neste navegador.</p>
    {erro && <p className="salvo sem" role="alert">{erro}</p>}
    <BotaoGoogle />
    <button className="btn btn-papel" onClick={() => { clique(); jogarAnonimo(true) }}>Jogar como anônimo</button>
    <p className="nota">Da conta Google, guardamos só um identificador, seu nome e seu e-mail. Dá para entrar depois, pela tela inicial.</p>
  </Dialogo>
}

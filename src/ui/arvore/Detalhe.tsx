import type { CSSProperties, Ref } from 'react'
import type { Upgrade } from '../../game/types.ts'
import { CHEFES, assinado, computeStats, fmt, precoCheio, upgradeCost, useGame } from '../../game/engine.ts'
import { POR_ID, RAMOS, descontoRamo, escolhida, rivais, semPrefixo } from './base.ts'
import type { Levels } from './base.ts'
import { cliqueCom, gente, nomeStat, poderCom, textoEfeito, valorStat, viaFila } from './formato.ts'

export function Estouro() {
  return <span className="arv-estouro" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--a': `${i * 30 + (i % 3) * 7}deg`, '--l': `${90 + (i % 4) * 18}px` } as CSSProperties} />)}</span>
}

function Rodape({ u, nivel, toque, armado, comprar }: { u: Upgrade; nivel: number; toque: boolean; armado: boolean; comprar: (id: string) => void }) {
  const custo = upgradeCost(u, nivel), cheio = u.id === 'decreto' ? 0 : precoCheio(u, nivel)
  const falta = useGame(s => s.coins >= custo ? '' : fmt(Math.ceil(custo - s.coins)))
  return (
    <div className="arv-rodape">
      <span className="arv-custo"><b>🥟 {cheio > custo && <s>{fmt(cheio)}</s>} {fmt(custo)}</b><small>{falta ? `Faltam ${falta}` : armado ? (toque ? 'Não dá para voltar atrás' : 'Clique de novo para assumir') : toque ? 'Saldo suficiente' : 'Clique no selo para comprar'}</small></span>
      {toque && <button type="button" className="arv-comprar" aria-disabled={!!falta} onClick={() => comprar(u.id)}>{armado ? 'Confirmar' : u.excl ? 'Assumir' : 'Carimbar'}</button>}
    </div>
  )
}

/** Em destaque na ficha: quanto isto esvazia a fila. */
function NaFila({ u, levels, max }: { u: Upgrade; levels: Levels; max: boolean }) {
  const via = viaFila(u); if (!via) return null
  const poder = poderCom(u, levels), [de, para] = cliqueCom(u, levels)
  return <div className={'arv-nafila arv-via-' + via}>
    {via === 'clique' && <p><span>👥 Cada carimbada tira</span><strong>{max ? gente(de) : <>{gente(de)} <i>→</i> {gente(para)}</>}</strong></p>}
    {via === 'equipe' && <p>👥 A equipe tira mais gente junto com você</p>}
    {via === 'poder' && !poder && u.id !== 'decreto' && <p>👥 Os poderes tiram mais gente de uma vez</p>}
    {u.id === 'decreto' && <p><span>👥 A cada 10 s, tira</span><strong>10 mil</strong></p>}
    {poder && poder.leva > 0 && <p><span>👥 A cada {poder.cada} carimbadas, leva</span><strong>+{gente(poder.leva)}</strong></p>}
  </div>
}

export function Detalhe({ ref, u, aberto, levels, toque, golpe, armado, comprar }: {
  ref: Ref<HTMLDivElement>; u: Upgrade; aberto: boolean; levels: Levels; toque: boolean; golpe: number; armado: boolean; comprar: (id: string) => void
}) {
  const nivel = levels[u.id] ?? 0, max = nivel >= u.max, ramo = RAMOS[u.branch]
  const stats = [...new Set(u.effects.map(e => e.stat))].filter(s => s !== 'people') // gente por carimbada já está em destaque
  const atual = computeStats(levels), prox = max ? atual : computeStats({ ...levels, [u.id]: nivel + 1 })
  const outra = escolhida(u, levels)
  const semAssinatura = useGame(() => !assinado(u)) && u.requires.some(r => (levels[r] ?? 0) > 0)
  const foco = useGame(s => s.foco === u.branch)
  const desconto = !foco || max || u.excl || u.id === 'decreto' || u.id === 'raiz' ? 0 : descontoRamo(u.branch, levels)
  const chaves = u.requires.flatMap(r => POR_ID.get(r)?.name ?? [])
  return (
    <div ref={ref} id="arv-detalhe" className={'arv-detalhe' + (toque ? ' arv-toque' : '')} style={{ '--ramo': ramo.cor } as CSSProperties}>
      <>
        <div className="arv-corpo">
          <div className="arv-cab">
            <span className="arv-cab-icone" aria-hidden="true">{u.icon}</span>
            <div><h3>{u.name}</h3><p className="arv-cab-ramo"><span>{ramo.nome}</span> Nível {nivel} de {u.max}{desconto > 0 && <> · <b>🎓 −{desconto}%</b></>}</p></div>
          </div>
          {outra ? <p className="arv-unica arv-perdida"><b>Você já tem um cargo</b>É {semPrefixo(outra.name)}. Só dá para trocar em um jogo novo.</p>
            : u.excl && !max && <p className="arv-unica"><b>Cargo: escolha só 1 de {rivais(u).length + 1}</b>É um bônus forte que vale a partida toda. Os outros fecham: {rivais(u).map(o => semPrefixo(o.name)).join(' e ')}. Não é preciso ter cargo para completar o ramo.</p>}
          <NaFila u={u} levels={levels} max={max} />
          <p className="arv-piada">{u.joke}</p>
          <ul className="arv-efeitos">{u.special && <li><b>{u.special}</b></li>}{u.effects.map((e, i) => <li key={i}>{textoEfeito(e)}</li>)}</ul>
          {stats.length > 0 && <dl className="arv-valores">{stats.map(s => {
            const a = valorStat(s, atual[s]), b = valorStat(s, prox[s])
            return <div key={s}><dt>{nomeStat(s)}</dt><dd>{max ? a : a === b ? `${a} (no limite)` : <>{a} → <b>{b}</b></>}</dd></div>
          })}</dl>}
        </div>
        {!aberto ? <div className="arv-rodape arv-falta"><p>🔒 {semAssinatura ? <>Falta a assinatura do <b>Seu Osvaldo</b>, na última visita, aos {fmt(CHEFES.at(-1)!.em)} atendidos.</> : <>Compre antes: <b>{chaves.join(' ou ')}</b></>}</p><small>{u.id === 'decreto' && !assinado(u) ? 'O preço sai na assinatura' : <>🥟 {fmt(upgradeCost(u, 0))}</>}</small></div>
          : outra ? <div className="arv-rodape"><b className="arv-fim">🔒 Bloqueada nesta partida</b></div> : max ? <div className="arv-rodape"><b className="arv-fim">Nível máximo. Nada mais a declarar.</b></div>
          : <Rodape u={u} nivel={nivel} toque={toque} armado={armado} comprar={comprar} />}
      </>
      {golpe > 0 && <span key={golpe} className="arv-golpe" aria-hidden="true"><Estouro /><b>DEFERIDO</b></span>}
    </div>
  )
}

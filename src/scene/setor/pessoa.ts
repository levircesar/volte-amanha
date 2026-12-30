import { Group, Mesh } from 'three'
import type { BufferGeometry, Material } from 'three'
import type { Visitor } from '../../game/types.ts'
import { montar } from '../fila/visitante.ts'

/** Boneco articulado da equipe, com as mesmas peças dos visitantes da fila. */
export class Pessoa {
  raiz = new Group(); corpo = new Group(); cranio = new Group()
  bracoE: Mesh; bracoD: Mesh; pernaE: Mesh; pernaD: Mesh; olhos: Mesh
  private geos: BufferGeometry[]
  constructor(v: Visitor, mat: Material, sentada = false) {
    const c = montar(v)
    this.geos = [c.tronco, c.perna, c.braco, c.cabeca, c.olhos, c.sobr, ...(c.prop ? [c.prop] : [])]
    const por = (g: BufferGeometry, pai: Group, x = 0, y = 0, z = 0) => { const m = new Mesh(g, mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = !sentada; pai.add(m); return m }
    por(c.tronco, this.corpo)
    this.pernaE = por(c.perna, this.corpo, -0.115, 0.52); this.pernaD = por(c.perna, this.corpo, 0.115, 0.52)
    this.bracoE = por(c.braco, this.corpo, -0.29, 1.03); this.bracoD = por(c.braco, this.corpo, 0.29, 1.03)
    if (c.prop) por(c.prop, this.corpo)
    por(c.cabeca, this.cranio); this.olhos = por(c.olhos, this.cranio, 0, 0.035); por(c.sobr, this.cranio, 0, 0.135, 0.232)
    this.cranio.position.y = 1.4; this.corpo.add(this.cranio); this.raiz.add(this.corpo)
    if (sentada) { this.pernaE.visible = this.pernaD.visible = false; this.corpo.position.y = -0.2 }
  }
  liberar() { for (const g of this.geos) g.dispose() }
}

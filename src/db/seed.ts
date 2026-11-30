import { normalizar } from '../utils/texto'
import { db } from './banco'
import { importarProdutos } from './produtos'
import type { LinhaProduto } from './tipos'

/** Categorias de exemplo com a cor padrão dos botões. */
const CATEGORIAS: { nome: string; cor: string; ordemGrupos?: string[] }[] = [
  { nome: 'Cervejas', cor: '#b45309', ordemGrupos: ['Lata', 'Long neck', '600ml', 'Litrão'] },
  { nome: 'Destilados', cor: '#7c2d12' },
  { nome: 'Drinks', cor: '#be185d' },
  { nome: 'Refrigerantes', cor: '#b91c1c', ordemGrupos: ['Lata', '600ml', '2 litros'] },
  { nome: 'Águas e Sucos', cor: '#0e7490' },
  { nome: 'Energéticos', cor: '#4d7c0f' },
  { nome: 'Porções', cor: '#7e22ce' },
  { nome: 'Lanches', cor: '#1d4ed8' },
  { nome: 'Cigarros', cor: '#4b5563' },
  { nome: 'Outros', cor: '#15803d' },
]

// [nome, preço, custo, código, grupo?] em centavos.
const PRODUTOS: Record<string, [string, number, number, string, string?][]> = {
  Cervejas: [
    ['Brahma lata 350ml', 600, 380, '101', 'Lata'],
    ['Skol lata 350ml', 600, 370, '102', 'Lata'],
    ['Amstel lata 350ml', 700, 420, '103', 'Lata'],
    ['Heineken long neck', 1200, 650, '104', 'Long neck'],
    ['Budweiser long neck', 1000, 550, '105', 'Long neck'],
    ['Corona long neck', 1200, 680, '106', 'Long neck'],
    ['Original 600ml', 1400, 850, '107', '600ml'],
    ['Spaten 600ml', 1500, 900, '108', '600ml'],
    ['Brahma litrão', 1300, 800, '109', 'Litrão'],
    ['Skol litrão', 1200, 750, '110', 'Litrão'],
  ],
  Destilados: [
    ['Dose de cachaça', 500, 150, '201'],
    ['Dose de conhaque', 600, 200, '202'],
    ['Dose de vodka', 1200, 400, '203'],
    ['Dose de gin', 1500, 500, '204'],
    ['Dose de whisky', 2000, 800, '205'],
  ],
  Drinks: [
    ['Caipirinha', 2000, 600, '301'],
    ['Caipiroska', 2200, 700, '302'],
    ['Gin tônica', 2800, 900, '303'],
  ],
  Refrigerantes: [
    ['Coca-Cola lata 350ml', 600, 320, '401', 'Lata'],
    ['Guaraná lata 350ml', 550, 280, '402', 'Lata'],
    ['Refrigerante 600ml', 800, 450, '403', '600ml'],
    ['Coca-Cola 2L', 1400, 850, '404', '2 litros'],
    ['Guaraná 2L', 1200, 700, '405', '2 litros'],
  ],
  'Águas e Sucos': [
    ['Água sem gás 500ml', 400, 120, '501'],
    ['Água com gás 500ml', 450, 150, '502'],
    ['Suco lata 335ml', 700, 380, '503'],
  ],
  Energéticos: [
    ['Red Bull 250ml', 1400, 850, '601'],
    ['Monster 473ml', 1300, 780, '602'],
  ],
  Porções: [
    ['Amendoim', 800, 300, '701'],
    ['Mandioca frita', 3000, 900, '702'],
    ['Batata frita', 3500, 1100, '703'],
    ['Calabresa acebolada', 4000, 1400, '704'],
    ['Frango a passarinho', 4500, 1600, '705'],
  ],
  Lanches: [
    ['Pastel', 1000, 350, '801'],
    ['Misto quente', 1200, 450, '802'],
    ['X-Burguer', 2200, 900, '803'],
    ['X-Salada', 2500, 1000, '804'],
  ],
  Cigarros: [
    ['Cigarro maço', 1200, 1000, '901'],
    ['Isqueiro', 600, 300, '902'],
  ],
  Outros: [
    ['Gelo 5kg', 1500, 600, '951'],
    ['Carvão 3kg', 2500, 1400, '952'],
  ],
}

export function linhasDeExemplo(): LinhaProduto[] {
  return CATEGORIAS.flatMap(({ nome: categoria }) =>
    (PRODUTOS[categoria] ?? []).map(([nome, preco, custo, codigo, grupo]) => ({
      nome,
      categoria,
      grupo,
      preco,
      custo,
      codigo,
      ativo: true,
    })),
  )
}

/**
 * Carrega produtos típicos de adega/bar para testar o sistema.
 * Pode ser rodado mais de uma vez: produtos com o mesmo código são atualizados, não duplicados.
 */
export async function carregarExemplos() {
  const resultado = await importarProdutos(linhasDeExemplo())
  const categorias = await db.categorias.toArray()
  for (const exemplo of CATEGORIAS) {
    const categoria = categorias.find((c) => normalizar(c.nome) === normalizar(exemplo.nome))
    if (!categoria) continue
    if (!categoria.cor) await db.categorias.update(categoria.id!, { cor: exemplo.cor })
    if (exemplo.ordemGrupos && !categoria.ordemGrupos) {
      await db.categorias.update(categoria.id!, { ordemGrupos: exemplo.ordemGrupos })
    }
  }
  return resultado
}

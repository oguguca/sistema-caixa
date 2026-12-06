import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { exportarProdutos, importarProdutos, lerJsonProdutos } from '../../db/produtos'
import { baixarArquivo, carimboArquivo } from '../../utils/arquivo'
import { csvParaProdutos, produtosParaCsv } from '../../utils/csv'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { Modal } from '../Modal'

export function ImportarExportar({ aoFechar }: { aoFechar: () => void }) {
  const avisar = useAvisar()
  const entrada = useRef<HTMLInputElement>(null)
  const [erros, setErros] = useState<string[]>([])

  const exportar = async (formato: 'csv' | 'json') => {
    const linhas = await exportarProdutos()
    if (linhas.length === 0) return avisar('Nenhum produto para exportar', 'info')
    const nome = `produtos_${carimboArquivo()}.${formato}`
    if (formato === 'csv') baixarArquivo(nome, produtosParaCsv(linhas), 'text/csv')
    else baixarArquivo(nome, JSON.stringify({ tipo: 'produtos', versao: 1, produtos: linhas }, null, 2))
  }

  const importar = async (arquivo: File) => {
    setErros([])
    try {
      const texto = await arquivo.text()
      const ehJson = arquivo.name.toLowerCase().endsWith('.json') || texto.trimStart().startsWith('{')
      let linhas
      let problemas: string[] = []
      if (ehJson) {
        linhas = lerJsonProdutos(texto)
      } else {
        const resultado = csvParaProdutos(texto)
        linhas = resultado.linhas
        problemas = resultado.erros
      }
      setErros(problemas)
      if (linhas.length === 0) return avisar('Nenhum produto válido no arquivo', 'erro')
      const { criados, atualizados } = await importarProdutos(linhas)
      avisar(`${criados} produto(s) novo(s), ${atualizados} atualizado(s)`)
      if (problemas.length === 0) aoFechar()
    } catch (falha) {
      setErros([`Não foi possível ler o arquivo: ${(falha as Error).message}`])
    }
  }

  return (
    <Modal aberto aoFechar={aoFechar} titulo="Importar / exportar produtos" rodape={<Botao onClick={aoFechar}>Fechar</Botao>}>
      <div className="grid gap-5">
        <section className="grid gap-2">
          <h3 className="font-bold">Exportar</h3>
          <p className="text-suave">Baixa um arquivo com todos os produtos. Serve de backup ou para editar no Excel.</p>
          <div className="flex flex-wrap gap-2">
            <Botao onClick={() => exportar('csv')}>
              <Download size={20} /> Planilha (CSV)
            </Botao>
            <Botao onClick={() => exportar('json')}>
              <Download size={20} /> JSON
            </Botao>
          </div>
        </section>

        <section className="grid gap-2">
          <h3 className="font-bold">Importar</h3>
          <p className="text-suave">
            Aceita o CSV ou JSON exportado aqui. Na planilha, as colunas são:{' '}
            <code className="rounded-md bg-preenchimento px-1">nome; categoria; grupo; preco; custo; codigo; ativo</code>. Produtos com
            o mesmo código (ou nome) são atualizados; os outros são criados.
          </p>
          <input
            ref={entrada}
            type="file"
            accept=".csv,.json,text/csv,application/json"
            className="hidden"
            onChange={(e) => {
              const arquivo = e.target.files?.[0]
              if (arquivo) importar(arquivo)
              e.target.value = ''
            }}
          />
          <div>
            <Botao variante="primario" onClick={() => entrada.current?.click()}>
              <Upload size={20} /> Escolher arquivo
            </Botao>
          </div>
          {erros.length > 0 && (
            <ul className="mt-2 grid gap-1 rounded-xl bg-perigo/15 p-3 text-sm text-perigo">
              {erros.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  )
}

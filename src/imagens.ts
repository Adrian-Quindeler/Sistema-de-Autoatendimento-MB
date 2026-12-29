import path from 'path';
import { unlink } from 'fs/promises';

export const CATEGORIAS = ['Comida', 'Bebida', 'Doce', 'Combo'];
export const PASTA_IMAGENS = path.join(process.cwd(), 'public', 'imagens');

// Só aceita caminhos gerados pelo upload: /imagens/<Categoria>/<arquivo>
const URL_IMAGEM = new RegExp(`^/imagens/(${CATEGORIAS.join('|')})/[\\w-]+\\.\\w+$`);

export const imagemValida = (url: unknown): url is string => typeof url === 'string' && URL_IMAGEM.test(url);

// Remove o arquivo de um produto excluído. Caminho fora do padrão é ignorado.
export async function apagarImagem(url: unknown) {
  if (!imagemValida(url)) return;
  try {
    await unlink(path.join(PASTA_IMAGENS, url.slice('/imagens/'.length)));
  } catch (err: any) {
    if (err.code !== 'ENOENT') console.error('Imagem não removida:', url, err.message);
  }
}

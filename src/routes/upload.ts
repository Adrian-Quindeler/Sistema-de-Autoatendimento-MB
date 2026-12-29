import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { randomUUID } from 'crypto';
import { CATEGORIAS, PASTA_IMAGENS } from '../imagens';

const uploadRouter = Router();

// SVG fica de fora: pode carregar scripts. A extensão vem do conteúdo, não do nome enviado.
function extensaoDaImagem(b: Buffer): string | null {
    if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return '.jpg';
    if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
    if (b.toString('latin1', 0, 4) === 'GIF8') return '.gif';
    if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return '.webp';
    if (b.toString('latin1', 4, 12) === 'ftypavif') return '.avif';
    return null;
}

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // 5MB
}).single('imagem');

uploadRouter.post('/', (req: Request, res: Response) => {
    upload(req, res, async (err: any) => {
        if (err) {
            const grande = err.code === 'LIMIT_FILE_SIZE';
            res.status(400).json({ error: grande ? 'A imagem passa de 5 MB' : 'Erro no upload da imagem' });
            return;
        }
        if (!req.file) {
            res.status(400).json({ error: 'Nenhuma imagem foi enviada' });
            return;
        }
        const categoria = req.body?.categoria;
        if (!CATEGORIAS.includes(categoria)) {
            res.status(400).json({ error: 'Categoria inválida' });
            return;
        }
        const extensao = extensaoDaImagem(req.file.buffer);
        if (!extensao) {
            res.status(400).json({ error: 'Formato não aceito. Use JPG, PNG, WebP, GIF ou AVIF' });
            return;
        }

        try {
            const arquivo = `${randomUUID()}${extensao}`;
            const pasta = path.join(PASTA_IMAGENS, categoria);
            await mkdir(pasta, { recursive: true });
            await writeFile(path.join(pasta, arquivo), req.file.buffer);
            res.json({ imageUrl: `/imagens/${categoria}/${arquivo}` });
        } catch (error) {
            console.error('Erro ao salvar imagem:', error);
            res.status(500).json({ error: 'Erro interno ao processar imagem' });
        }
    });
});

export default uploadRouter;

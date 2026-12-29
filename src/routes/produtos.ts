import { Request, Response, Router } from 'express';
import pool from '../db/connection';
import { exigirLogin } from '../sessao';
import { apagarImagem, CATEGORIAS, imagemValida } from '../imagens';

const produtosRouter = Router();

// Devolve a mensagem do primeiro problema encontrado, ou null se estiver tudo certo
function validarProduto(produto: any): string | null {
	const { nome, preco, categoria, quantidade_estoque } = produto ?? {};
	if (typeof nome !== 'string' || !nome.trim()) return 'Informe o nome do produto';
	if (typeof preco !== 'number' || !Number.isFinite(preco) || preco < 0) return 'Preço inválido';
	if (!CATEGORIAS.includes(categoria)) return 'Categoria inválida';
	if (!Number.isInteger(quantidade_estoque) || quantidade_estoque < 0) return 'Estoque inválido';
	return null;
}

produtosRouter.get('/produtos', async (req: Request, res: Response) => {
	try {
		const [rows] = await pool.execute('SELECT * FROM produtos');
		res.json(rows);
	} catch (error) {
		console.error('Erro ao buscar produtos:', error);
		res.status(500).json({ error: 'Erro ao buscar produtos' });
	}
});

produtosRouter.get('/produtos/id/:id', async (req: Request, res: Response) => {
	try {
		const [rows] = await pool.execute('SELECT * FROM produtos WHERE id = ?', [String(req.params.id)]);
		res.json(rows);
	} catch (error) {
		console.error('Erro ao buscar produto por ID:', error);
		res.status(500).json({ error: 'Erro ao buscar produto por ID' });
	}
});

produtosRouter.get('/produtos/categoria/:categoria', async (req: Request, res: Response) => {
	try {
		const [rows] = await pool.execute('SELECT * FROM produtos WHERE categoria = ?', [String(req.params.categoria)]);
		res.json(rows);
	} catch (error) {
		console.error('Erro ao buscar produtos por categoria:', error);
		res.status(500).json({ error: 'Erro ao buscar produtos por categoria' });
	}
});

produtosRouter.post('/produtos', exigirLogin, async (req: Request, res: Response) => {
	const problema = validarProduto(req.body) ?? (imagemValida(req.body.imagem_url) ? null : 'Imagem inválida');
	if (problema) {
		res.status(400).json({ error: problema });
		return;
	}

	const { nome, preco, categoria, imagem_url, quantidade_estoque } = req.body;
	try {
		await pool.execute(
			`INSERT INTO produtos (nome, preco, categoria, imagem_url, quantidade_estoque)
			VALUES (?, ?, ?, ?, ?)`,
			[nome.trim(), preco, categoria, imagem_url, quantidade_estoque]
		);
		res.status(201).json({ message: 'Produto cadastrado com sucesso' });
	} catch (error) {
		console.error('Erro ao cadastrar produto:', error);
		await apagarImagem(imagem_url); // sem produto, a foto enviada ficaria órfã
		res.status(500).json({ error: 'Erro ao cadastrar produto' });
	}
});

// A foto não muda na edição
produtosRouter.put('/produtos/:id', exigirLogin, async (req: Request, res: Response) => {
	const problema = validarProduto(req.body);
	if (problema) {
		res.status(400).json({ error: problema });
		return;
	}

	const { nome, preco, categoria, quantidade_estoque } = req.body;
	try {
		const [result] = await pool.execute<any>(
			`UPDATE produtos
			SET nome = ?, preco = ?, categoria = ?, quantidade_estoque = ?
			WHERE id = ?`,
			[nome.trim(), preco, categoria, quantidade_estoque, String(req.params.id)]
		);
		if (!result.affectedRows) {
			res.status(404).json({ error: 'Produto não encontrado' });
			return;
		}
		res.json({ message: 'Produto atualizado com sucesso' });
	} catch (error) {
		console.error('Erro ao atualizar produto:', error);
		res.status(500).json({ error: 'Erro ao atualizar produto' });
	}
});

produtosRouter.delete('/produtos/:id', exigirLogin, async (req: Request, res: Response) => {
	const id = String(req.params.id);
	try {
		const [rows] = await pool.execute<any[]>('SELECT imagem_url FROM produtos WHERE id = ?', [id]);
		if (!rows.length) {
			res.status(404).json({ error: 'Produto não encontrado' });
			return;
		}
		// Banco primeiro: se falhar, o produto não fica sem foto
		await pool.execute('DELETE FROM produtos WHERE id = ?', [id]);
		await apagarImagem(rows[0].imagem_url);
		res.json({ message: 'Produto e imagem deletados com sucesso!' });
	} catch (error) {
		console.error('Erro ao deletar produto:', error);
		res.status(500).json({ error: 'Erro ao deletar produto' });
	}
});

export default produtosRouter;

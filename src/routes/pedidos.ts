import { Request, Response, Router } from 'express';
import pool from '../db/connection';

const pedidosRouter = Router();

pedidosRouter.get('/', async (req: Request, res: Response) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM pedidos WHERE finalizado = 0 ORDER BY id ASC');
        res.json(rows);
    } catch (error) {
        console.error('Erro ao buscar pedidos:', error);
        res.status(500).json({ error: 'Erro ao buscar os pedidos' });
    }
});

pedidosRouter.get('/total', async (req: Request, res: Response) => {
    try {
        const [rows] = await pool.execute('SELECT SUM(valor) as valor_total, COUNT(*) as total_pedidos FROM pedidos WHERE finalizado = 1');
        res.json(rows);
    } catch (error) {
        console.error('Erro ao buscar totais:', error);
        res.status(500).json({ error: 'Erro ao buscar o total de pedidos' });
    }
});

pedidosRouter.put('/:id', async (req: Request, res: Response) => {
    try {
        const [result] = await pool.execute<any>('UPDATE pedidos SET finalizado = 1 WHERE id = ?', [String(req.params.id)]);
        if (!result.affectedRows) {
            res.status(404).json({ error: 'Pedido não encontrado' });
            return;
        }
        res.status(204).send();
    } catch (error) {
        console.error('Erro ao finalizar pedido:', error);
        res.status(500).json({ error: 'Erro ao finalizar pedido' });
    }
});

export default pedidosRouter;

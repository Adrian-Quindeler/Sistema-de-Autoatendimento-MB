import { Router, Request, Response } from 'express';
import MercadoPagoConfig, { Payment, Preference } from 'mercadopago';
import dotenv from 'dotenv';
import * as ngrok from '@ngrok/ngrok';
import path from 'path';
import pool from '../db/connection';

dotenv.config();

const pagamentoRouter = Router();

const mercadopago = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN ?? '' });
const preferenceClient = new Preference(mercadopago);
const paymentClient = new Payment(mercadopago);

// O túnel é aberto uma vez só; se falhar, a próxima compra tenta de novo
let tunel: Promise<string> | undefined;
function urlPublica(): Promise<string> {
  tunel ??= ngrok
    .forward({ addr: Number(process.env.PORT) || 3000, authtoken_from_env: true })
    .then((listener) => {
      const url = listener.url();
      if (!url) throw new Error('ngrok não devolveu uma URL');
      return url;
    })
    .catch((err) => {
      tunel = undefined;
      throw err;
    });
  return tunel;
}

// Endereço que o totem usava em cada pedido, para voltar a ele depois do pagamento
const origens = new Map<string, string>();

type Item = { nome: string; preco: number; quantidade: number };

class CarrinhoInvalido extends Error {}

// Os preços vêm do banco: o valor enviado pelo navegador só serve para detectar mudança
async function montarItens(cart: unknown): Promise<Item[]> {
  const entradas = Object.entries((cart ?? {}) as Record<string, any>);
  if (!entradas.length) throw new CarrinhoInvalido('O pedido está vazio.');

  const [produtos] = await pool.execute<any[]>(
    `SELECT nome, preco FROM produtos WHERE nome IN (${entradas.map(() => '?').join(', ')})`,
    entradas.map(([nome]) => nome)
  );

  return entradas.map(([nome, detalhes]) => {
    const quantidade = Number(detalhes?.quantity);
    if (!Number.isInteger(quantidade) || quantidade < 1) throw new CarrinhoInvalido('Quantidade inválida no pedido.');
    const produto = produtos.find((p) => p.nome === nome);
    if (!produto) throw new CarrinhoInvalido(`“${nome}” não está mais disponível. Volte ao cardápio e refaça o pedido.`);
    const preco = Number(produto.preco);
    if (preco !== Number(detalhes.price)) {
      throw new CarrinhoInvalido(`O preço de “${nome}” mudou. Volte ao cardápio e refaça o pedido.`);
    }
    return { nome, preco, quantidade };
  });
}

pagamentoRouter.post('/criar-preferencia', async (req: Request, res: Response) => {
  let pedidoId: number | undefined;
  try {
    const itens = await montarItens(req.body?.cart);
    const cliente = String(req.body?.cliente ?? '').trim().slice(0, 60) || 'Cliente';
    const total = itens.reduce((soma, i) => soma + Math.round(i.preco * 100) * i.quantidade, 0) / 100;
    const url = await urlPublica();

    const [result] = await pool.execute<any>(
      'INSERT INTO pedidos (cliente, produtos, valor, pago, finalizado) VALUES (?, ?, ?, 0, 0)',
      [cliente, itens.map((i) => `${i.quantidade}x ${i.nome}`).join('\n'), total]
    );
    pedidoId = Number(result.insertId);

    const preference = await preferenceClient.create({
      body: {
        items: itens.map((i) => ({
          id: i.nome,
          title: i.nome,
          quantity: i.quantidade,
          currency_id: 'BRL',
          unit_price: i.preco,
        })),
        external_reference: String(pedidoId),
        notification_url: `${url}/pagamento/webhook`,
        payment_methods: {
          excluded_payment_types: [{ id: 'credit_card' }, { id: 'ticket' }],
          default_payment_method_id: 'pix',
        },
        back_urls: {
          success: `${url}/pagamento/sucesso`,
          failure: `${url}/pagamento/erro`,
          pending: `${url}/pagamento/pendente`,
        },
        auto_return: 'approved',
      },
    });

    origens.set(String(pedidoId), `${req.protocol}://${req.get('host')}`);
    res.json({ id: preference.id });
  } catch (err) {
    if (err instanceof CarrinhoInvalido) {
      res.status(409).json({ error: err.message });
      return;
    }
    console.error('Erro ao criar preferência:', err);
    // Sem cobrança criada, o pedido não deve ficar na lista
    if (pedidoId) {
      await pool.execute('DELETE FROM pedidos WHERE id = ?', [pedidoId])
        .catch((e) => console.error('Pedido sem cobrança não removido:', pedidoId, e));
    }
    res.status(500).json({ error: 'Erro ao criar preferência' });
  }
});

// Consulta o pagamento no Mercado Pago; nunca confia no que veio na URL ou no aviso
async function confirmarPagamento(paymentId: string): Promise<boolean> {
  const pagamento = await paymentClient.get({ id: paymentId });
  if (pagamento.status !== 'approved' || !pagamento.external_reference) return false;
  await pool.execute('UPDATE pedidos SET pago = 1 WHERE id = ?', [pagamento.external_reference]);
  return true;
}

// Aviso do Mercado Pago: cobre o cliente que paga e fecha a página
pagamentoRouter.post('/webhook', async (req: Request, res: Response) => {
  const tipo = req.body?.type ?? req.query.type;
  const id = String(req.body?.data?.id ?? req.query['data.id'] ?? '');
  if (tipo !== 'payment' || !/^\d+$/.test(id)) {
    res.sendStatus(200);
    return;
  }
  try {
    await confirmarPagamento(id);
    res.sendStatus(200);
  } catch (err) {
    console.error('Erro ao confirmar pagamento:', err);
    res.sendStatus(500); // o Mercado Pago tenta de novo
  }
});

pagamentoRouter.get(['/sucesso', '/pendente', '/erro'], async (req: Request, res: Response) => {
  let pagina = req.path.slice(1);
  if (pagina === 'sucesso') {
    const id = String(req.query.payment_id ?? '');
    try {
      if (!/^\d+$/.test(id) || !(await confirmarPagamento(id))) pagina = 'pendente';
    } catch (err) {
      console.error('Erro ao confirmar pagamento:', err);
      pagina = 'pendente';
    }
  }

  const arquivo = `/html/pagamento/${pagina}.html`;
  const origem = origens.get(String(req.query.external_reference ?? ''));
  if (origem) res.redirect(origem + arquivo);
  else res.sendFile(path.join(process.cwd(), 'public', arquivo));
});

export default pagamentoRouter;

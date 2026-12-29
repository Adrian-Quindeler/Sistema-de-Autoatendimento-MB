import path            from 'path';
import dotenv          from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import usersRoutes     from './routes/users';
import uploadRoutes    from './routes/upload';
import pedidosRouter   from './routes/pedidos';
import produtosRoutes  from './routes/produtos';
import pagamentoRouter from './routes/pagamento';
import { encerrarSessao, exigirLogin, exigirLoginPagina } from './sessao';

dotenv.config();

// Sem DB_HOST, o sistema usa o banco interno e não precisa das outras do MySQL
const doBanco = process.env.DB_HOST ? ['DB_USER', 'DB_PASSWORD', 'DB_NAME'] : [];
const faltando = [...doBanco, 'MP_ACCESS_TOKEN', 'NGROK_AUTHTOKEN'].filter((v) => !process.env[v]);
if (faltando.length) console.warn('Variáveis ausentes no .env:', faltando.join(', '));

const app = express();
const port = process.env.PORT || 3000;
const pasta = path.join(process.cwd(), 'public');
const pagina = (nome: string) => (req: Request, res: Response) => res.sendFile(path.join(pasta, 'html', `${nome}.html`));

app.disable('x-powered-by');
app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    next();
});
app.use(express.json());

app.use('/api', produtosRoutes);
app.use('/user', usersRoutes);
app.use('/upload', exigirLogin, uploadRoutes);
app.use('/pedidos', exigirLogin, pedidosRouter);
app.use('/pagamento', pagamentoRouter);
app.use(express.static(pasta));

// Login e totem
app.get('/', encerrarSessao, pagina('login'));
app.get('/tela_inicial', encerrarSessao, pagina('tela_inicial'));
app.get('/tela_compras', pagina('tela_compras'));
app.get('/tela_pagamento', pagina('tela_pagamento'));

// Painel
for (const nome of ['index', 'tela_pedidos', 'cadastro_produtos', 'gerenciamento_produtos']) {
    app.get(`/${nome}`, exigirLoginPagina, pagina(nome));
}

// Último recurso: responde sem expor detalhes internos
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    const status = err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) console.error('Erro não tratado:', err);
    res.status(status).json({ error: status === 500 ? 'Erro interno no servidor' : 'Requisição inválida' });
});

app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});

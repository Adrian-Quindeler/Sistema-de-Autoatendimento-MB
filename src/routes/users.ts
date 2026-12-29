import { Router, Request, Response } from 'express';
import pool from '../db/connection';
import { conferirSenha } from '../senha';
import { abrirSessao } from '../sessao';

const usersRouter = Router();

// O login fica exposto na internet pelo túnel de pagamento: limita as tentativas
const MAX_FALHAS = 10;
const BLOQUEIO_MS = 5 * 60 * 1000;
const falhas = new Map<string, { total: number; ate: number }>();

function registrarFalha(chave: string) {
  const agora = Date.now();
  for (const [k, f] of falhas) if (f.ate <= agora) falhas.delete(k);
  falhas.set(chave, { total: (falhas.get(chave)?.total ?? 0) + 1, ate: agora + BLOQUEIO_MS });
}

usersRouter.post('/login', async (req: Request, res: Response) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ success: false, message: 'Informe usuário e senha.' });
    return;
  }

  const chave = `${req.ip}|${username.toLowerCase()}`;
  const anterior = falhas.get(chave);
  if (anterior && anterior.total >= MAX_FALHAS && anterior.ate > Date.now()) {
    res.status(429).json({ success: false, message: 'Muitas tentativas. Aguarde 5 minutos e tente de novo.' });
    return;
  }

  try {
    const [rows] = await pool.execute<any[]>('SELECT username, password FROM users WHERE username = ?', [username]);
    const usuario = rows[0];

    if (usuario && (await conferirSenha(password, String(usuario.password)))) {
      falhas.delete(chave);
      abrirSessao(res);
      res.json({ success: true, usuario: { username: usuario.username } });
    } else {
      registrarFalha(chave);
      res.status(401).json({ success: false, message: 'Credenciais inválidas.' });
    }
  } catch (err) {
    console.error('Erro no login:', err);
    res.status(500).json({ success: false, message: 'Erro interno no servidor.' });
  }
});

export default usersRouter;

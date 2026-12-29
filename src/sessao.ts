import { randomBytes } from 'crypto';
import { Request, Response, NextFunction } from 'express';

// Sessões em memória: reiniciar o servidor encerra todas.
const COOKIE = 'mb_sessao';
const DURACAO_MS = 12 * 60 * 60 * 1000;
const sessoes = new Map<string, number>(); // id -> expiração

function lerId(req: Request): string | undefined {
  const par = (req.headers.cookie ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  return par?.slice(COOKIE.length + 1);
}

export function abrirSessao(res: Response) {
  const agora = Date.now();
  for (const [id, expira] of sessoes) if (expira <= agora) sessoes.delete(id);

  const id = randomBytes(32).toString('hex');
  sessoes.set(id, agora + DURACAO_MS);
  res.cookie(COOKIE, id, { httpOnly: true, sameSite: 'strict', maxAge: DURACAO_MS });
}

function autenticado(req: Request): boolean {
  const id = lerId(req);
  return id !== undefined && (sessoes.get(id) ?? 0) > Date.now();
}

// Para rotas de dados
export function exigirLogin(req: Request, res: Response, next: NextFunction) {
  if (autenticado(req)) return next();
  res.status(401).json({ error: 'Faça login para continuar' });
}

// Para páginas do painel
export function exigirLoginPagina(req: Request, res: Response, next: NextFunction) {
  if (autenticado(req)) return next();
  res.redirect('/');
}

// Login e totem encerram a sessão: o cliente não pode abrir o painel pelo endereço
export function encerrarSessao(req: Request, res: Response, next: NextFunction) {
  const id = lerId(req);
  if (id) sessoes.delete(id);
  res.clearCookie(COOKIE);
  next();
}

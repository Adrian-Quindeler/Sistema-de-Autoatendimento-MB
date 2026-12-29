import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import { DatabaseSync } from 'node:sqlite';
import { gerarHash } from '../senha';

// Banco interno (SQLite embutido no Node), usado quando não há MySQL configurado.
// Imita as duas funções do mysql2 que o sistema usa: execute e end.
const PASTA = path.join(process.cwd(), 'dados');
const ARQUIVO_ACESSO = path.join(PASTA, 'acesso-inicial.txt');

export function abrirBancoInterno() {
  mkdirSync(PASTA, { recursive: true });
  const db = new DatabaseSync(path.join(PASTA, 'mariabonita.db'));
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      preco REAL NOT NULL,
      categoria TEXT NOT NULL,
      imagem_url TEXT,
      quantidade_estoque INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS pedidos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente TEXT NOT NULL,
      produtos TEXT NOT NULL,
      valor REAL NOT NULL,
      pago INTEGER NOT NULL DEFAULT 0,
      finalizado INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Primeiro uso: cria o usuário padrão com senha aleatória, entregue só no arquivo local
  async function criarUsuarioPadrao() {
    if (db.prepare('SELECT id FROM users LIMIT 1').get()) return;
    const senha = randomBytes(9).toString('base64url');
    const hash = await gerarHash(senha);
    writeFileSync(ARQUIVO_ACESSO, `Usuário: admin\nSenha: ${senha}\n`);
    db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run('admin', hash);
    console.log('Usuário padrão criado. Acesso em:', ARQUIVO_ACESSO);
  }
  const pronto = criarUsuarioPadrao();
  pronto.catch((err) => console.error('Erro ao criar o usuário padrão:', err.message));

  return {
    async execute(sql: string, valores: any[] = []) {
      await pronto;
      const comando = db.prepare(sql);
      if (/^\s*SELECT/i.test(sql)) return [comando.all(...valores), []];
      const { changes, lastInsertRowid } = comando.run(...valores);
      return [{ affectedRows: Number(changes), insertId: Number(lastInsertRowid) }, []];
    },
    async end() {
      await pronto;
      db.close();
    },
  };
}

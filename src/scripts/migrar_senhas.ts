// Converte para hash as senhas ainda em texto puro. Faça backup da tabela users antes.
import pool from '../db/connection';
import { estaProtegida, gerarHash, TAMANHO_HASH } from '../senha';

async function migrar() {
  const [colunas] = await pool.execute<any[]>(
    `SELECT CHARACTER_MAXIMUM_LENGTH AS tamanho FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'password'`
  );
  if (!colunas.length || Number(colunas[0].tamanho) < TAMANHO_HASH) {
    throw new Error(`A coluna users.password precisa ter ao menos ${TAMANHO_HASH} caracteres. Aumente-a e rode de novo.`);
  }

  const [usuarios] = await pool.execute<any[]>('SELECT id, password FROM users');
  const pendentes = usuarios.filter((u) => !estaProtegida(u.password));
  for (const usuario of pendentes) {
    await pool.execute('UPDATE users SET password = ? WHERE id = ?', [await gerarHash(usuario.password), usuario.id]);
  }
  console.log(`${pendentes.length} senha(s) convertida(s).`);
}

migrar()
  .catch((err) => {
    console.error('Migração interrompida:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

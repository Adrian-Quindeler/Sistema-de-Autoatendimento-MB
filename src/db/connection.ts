import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { abrirBancoInterno } from './interno';

dotenv.config();

function conectarMySQL() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    });

    // Teste de conexão ao iniciar; a conexão volta para o pool em seguida
    pool.getConnection()
      .then((conexao) => {
        conexao.release();
        console.log('Conectado ao MySQL com sucesso!');
      })
      .catch((err) => console.error('Erro ao conectar ao MySQL:', err.message || err.code));

    return pool;
}

function usarBancoInterno() {
    console.warn('DB_HOST não definido: usando o banco interno (pasta dados/).');
    return abrirBancoInterno() as unknown as mysql.Pool;
}

export default process.env.DB_HOST ? conectarMySQL() : usarBancoInterno();

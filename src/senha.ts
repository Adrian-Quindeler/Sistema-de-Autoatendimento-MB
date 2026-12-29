import { randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const derivar = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number) => Promise<Buffer>;
const PREFIXO = 'scrypt$';
export const TAMANHO_HASH = PREFIXO.length + 32 + 1 + 64;

export const estaProtegida = (guardada: string) => guardada.startsWith(PREFIXO);

export async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  return `${PREFIXO}${sal.toString('hex')}$${(await derivar(senha, sal, 32)).toString('hex')}`;
}

// Aceita senhas antigas em texto puro até a migração (npm run migrar-senhas)
export async function conferirSenha(senha: string, guardada: string): Promise<boolean> {
  if (!estaProtegida(guardada)) {
    const a = Buffer.from(senha);
    const b = Buffer.from(guardada);
    return a.length === b.length && timingSafeEqual(a, b);
  }
  const [, sal, hash] = guardada.split('$');
  const esperado = Buffer.from(hash, 'hex');
  return timingSafeEqual(await derivar(senha, Buffer.from(sal, 'hex'), esperado.length), esperado);
}

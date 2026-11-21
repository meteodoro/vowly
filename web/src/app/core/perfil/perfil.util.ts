export const NOME_MINIMO = 2;
export const NOME_MAXIMO = 60;
export const SENHA_MINIMA = 8;

/** Devolve a mensagem de erro do nome, ou null se ele é válido. */
export function validarNome(nome: string): string | null {
  const limpo = nome.trim();
  if (limpo.length < NOME_MINIMO) return `Informe um nome com pelo menos ${NOME_MINIMO} letras.`;
  if (limpo.length > NOME_MAXIMO) return `O nome pode ter no máximo ${NOME_MAXIMO} caracteres.`;
  return null;
}

/** Devolve a mensagem de erro da troca de senha, ou null se os dados estão corretos. */
export function validarNovaSenha(atual: string, nova: string, confirmacao: string): string | null {
  if (!atual) return 'Informe a senha atual.';
  if (nova.length < SENHA_MINIMA) return `A nova senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`;
  if (nova === atual) return 'A nova senha deve ser diferente da atual.';
  if (nova !== confirmacao) return 'A confirmação não é igual à nova senha.';
  return null;
}

/** Primeiras letras do nome para o avatar ("Maria Eduarda" vira "ME"). */
export function iniciaisDoNome(nome: string): string {
  return nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');
}

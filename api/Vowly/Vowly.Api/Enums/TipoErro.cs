namespace Vowly.Api.Enums;

public enum TipoErro
{
    NaoEncontrado,
    Conflito,
    Invalido,
    NaoAutorizado,
    ErroInterno,
    // Logado, mas sem direito ao recurso (ex.: plano gratuito). Vira 403, nunca 401:
    // o front trata 401 como sessão expirada e desloga.
    Proibido
}
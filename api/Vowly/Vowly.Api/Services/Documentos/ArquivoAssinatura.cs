namespace Vowly.Api.Services.Documentos;

/// Descobre o tipo real do arquivo pelos primeiros bytes. A extensão e o Content-Type enviados
/// pelo navegador podem ser falsos, então não são usados.
public static class ArquivoAssinatura
{
    /// Tipo MIME (application/pdf, image/jpeg, image/png ou image/webp), ou null se não for permitido.
    public static string? Detectar(ReadOnlySpan<byte> bytes)
    {
        if (Comeca(bytes, "%PDF-"u8)) return "application/pdf";
        if (Comeca(bytes, [0xFF, 0xD8, 0xFF])) return "image/jpeg";
        if (Comeca(bytes, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) return "image/png";

        // WebP: "RIFF" + 4 bytes de tamanho + "WEBP"
        if (bytes.Length >= 12 && Comeca(bytes, "RIFF"u8) && bytes.Slice(8, 4).SequenceEqual("WEBP"u8))
            return "image/webp";

        return null;
    }

    private static bool Comeca(ReadOnlySpan<byte> bytes, ReadOnlySpan<byte> prefixo) =>
        bytes.Length >= prefixo.Length && bytes[..prefixo.Length].SequenceEqual(prefixo);
}

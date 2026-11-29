using System.Text;
using Vowly.Api.Services.Documentos;

namespace Vowly.Api.Tests;

public class ArquivoAssinaturaTests
{
    [Fact]
    public void Reconhece_pdf() =>
        Assert.Equal("application/pdf", ArquivoAssinatura.Detectar(Encoding.ASCII.GetBytes("%PDF-1.7\n...")));

    [Fact]
    public void Reconhece_jpeg() =>
        Assert.Equal("image/jpeg", ArquivoAssinatura.Detectar(new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0x00 }));

    [Fact]
    public void Reconhece_png() =>
        Assert.Equal("image/png",
            ArquivoAssinatura.Detectar(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00 }));

    [Fact]
    public void Reconhece_webp()
    {
        var bytes = Encoding.ASCII.GetBytes("RIFF").Concat(new byte[] { 1, 2, 3, 4 })
            .Concat(Encoding.ASCII.GetBytes("WEBPVP8 ")).ToArray();
        Assert.Equal("image/webp", ArquivoAssinatura.Detectar(bytes));
    }

    [Fact]
    public void Recusa_riff_que_nao_e_webp()
    {
        var bytes = Encoding.ASCII.GetBytes("RIFF").Concat(new byte[] { 1, 2, 3, 4 })
            .Concat(Encoding.ASCII.GetBytes("WAVEfmt ")).ToArray();
        Assert.Null(ArquivoAssinatura.Detectar(bytes));
    }

    [Fact]
    public void Recusa_executavel_com_extensao_de_pdf() =>
        Assert.Null(ArquivoAssinatura.Detectar(Encoding.ASCII.GetBytes("MZ\x90\x00 programa.exe")));

    [Fact]
    public void Recusa_arquivo_vazio_ou_curto()
    {
        Assert.Null(ArquivoAssinatura.Detectar(Array.Empty<byte>()));
        Assert.Null(ArquivoAssinatura.Detectar(new byte[] { 0xFF, 0xD8 }));
    }
}
using System.Globalization;
using Microsoft.AspNetCore.Http;
using SistemaEscolar.Application.Notas;
using SistemaEscolar.Web.Extensions;

namespace SistemaEscolar.Web.Pages.Notas;

// Leitura dos campos enviados pelo salvamento automático (Lançamento em Massa e Boletim) e formato da
// resposta com os valores gravados, que a tela usa para atualizar os campos e os "originais".
public static class SalvamentoLinha
{
    private static readonly CultureInfo PtBr = CultureInfo.GetCultureInfo("pt-BR");
    private static readonly string[] Campos = { "avaliacao1", "avaliacao2", "avaliacao3", "recuperacaoParalela" };

    public static bool TryLer(IFormCollection form, out NotaValores enviados, out NotaValores? originais)
    {
        enviados = NotaValores.Vazio;
        originais = null;

        if (!TryLerValores(form, string.Empty, out var e))
        {
            return false;
        }

        enviados = e;

        // Só a tela nova manda os originais; uma página aberta antes desta versão grava como antes.
        if (form["comparar"] == "1")
        {
            if (!TryLerValores(form, "original_", out var o))
            {
                return false;
            }

            originais = o;
        }

        return true;
    }

    public static object ValoresParaTela(NotaValores? valores) => new Dictionary<string, string>
    {
        [Campos[0]] = Formatar(valores?.Avaliacao1),
        [Campos[1]] = Formatar(valores?.Avaliacao2),
        [Campos[2]] = Formatar(valores?.Avaliacao3),
        [Campos[3]] = Formatar(valores?.RecuperacaoParalela),
    };

    public const string MensagemFormatoInvalido = "Formato de nota inválido. Use valores numéricos entre 0 e 10.";

    private static bool TryLerValores(IFormCollection form, string prefixo, out NotaValores valores)
    {
        valores = NotaValores.Vazio;
        var lidos = new decimal?[4];
        for (var i = 0; i < Campos.Length; i++)
        {
            if (!DecimalParsing.TryParseNota(form[prefixo + Campos[i]], out lidos[i]))
            {
                return false;
            }
        }

        valores = new NotaValores(lidos[0], lidos[1], lidos[2], lidos[3]);
        return true;
    }

    private static string Formatar(decimal? valor) =>
        valor.HasValue ? valor.Value.ToString("0.##", PtBr) : string.Empty;
}

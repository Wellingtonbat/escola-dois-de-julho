namespace SistemaEscolar.Application.Notas;

// Os quatro campos de um lançamento (avaliações e recuperação paralela).
public sealed record NotaValores(decimal? Avaliacao1, decimal? Avaliacao2, decimal? Avaliacao3, decimal? RecuperacaoParalela)
{
    public static readonly NotaValores Vazio = new(null, null, null, null);

    internal decimal?[] ComoLista() => new[] { Avaliacao1, Avaliacao2, Avaliacao3, RecuperacaoParalela };

    internal static NotaValores DeLista(IReadOnlyList<decimal?> v) => new(v[0], v[1], v[2], v[3]);
}

// Salvamento automático de uma linha (Lançamento em Massa e Boletim).
// "Originais" são os valores que a tela tinha quando foi carregada (ou no último salvamento confirmado):
// com eles o servidor sabe quais campos a pessoa realmente mudou e não apaga o que foi lançado em outra
// tela no meio-tempo. Nulo = tela antiga, sem essa informação (grava os valores como vieram).
public sealed record NotaLancamentoRequest(
    Guid AlunoId,
    Guid DisciplinaId,
    Guid? ProfessorIdSugerido,
    Guid PeriodoLancamentoId,
    NotaValores Enviados,
    NotaValores? Originais);

public sealed record NotaLancamentoResult(
    bool Succeeded,
    string? ErrorMessage,
    NotaValores? Valores,
    bool Conflito = false,
    bool AtualizadoDeOutraTela = false);

public static class NotaMesclagem
{
    public const string MensagemConflito =
        "Esta nota foi alterada em outra tela (ou por outra pessoa) enquanto esta página estava aberta, e a sua alteração NÃO foi salva. "
        + "Os valores que estão gravados agora foram carregados nos campos: confira e, se precisar, digite de novo.";

    // Para cada campo:
    //  - a pessoa não mexeu (enviado == original) → fica o que está gravado no banco;
    //  - mexeu e o banco ainda tem o original (ou já tem o mesmo valor) → grava o que ela digitou;
    //  - mexeu, mas o banco mudou para outro valor nesse meio-tempo → conflito: nada é gravado.
    public static (NotaValores? Resultado, bool Conflito) Mesclar(NotaValores banco, NotaValores originais, NotaValores enviados)
    {
        var b = banco.ComoLista();
        var o = originais.ComoLista();
        var e = enviados.ComoLista();
        var resultado = new decimal?[4];

        for (var i = 0; i < 4; i++)
        {
            if (e[i] == o[i])
            {
                resultado[i] = b[i];
            }
            else if (b[i] == o[i] || b[i] == e[i])
            {
                resultado[i] = e[i];
            }
            else
            {
                return (null, true);
            }
        }

        return (NotaValores.DeLista(resultado), false);
    }
}

using System.Reflection;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace SistemaEscolar.Web.Filters;

// Força a atualização de telas abertas antes de uma nova versão do sistema.
// O salvamento automático (notas e ata) manda a versão da tela no cabeçalho X-App-Versao. Se a tela é de uma
// versão anterior (ou nem manda a versão: telas abertas antes desta proteção existir), o salvamento é
// recusado com um aviso para recarregar a página. Assim uma tela antiga, com regras antigas, nunca grava nada.
public sealed class VersaoDaTelaFilter : IAsyncPageFilter
{
    public const string Cabecalho = "X-App-Versao";

    public const string Mensagem =
        "O sistema foi atualizado para uma nova versão e esta alteração NÃO foi salva. "
        + "A página será recarregada: depois, confira os campos e digite de novo o que faltar.";

    // Telas com salvamento automático.
    private static readonly string[] Paginas = { "/Notas/LancamentoMassa", "/Notas/Boletim", "/Atas/Detalhe" };

    public static string Atual { get; } = LerVersao();

    public Task OnPageHandlerSelectionAsync(PageHandlerSelectedContext context) => Task.CompletedTask;

    public async Task OnPageHandlerExecutionAsync(PageHandlerExecutingContext context, PageHandlerExecutionDelegate next)
    {
        var request = context.HttpContext.Request;
        var ehSalvamentoAutomatico = HttpMethods.IsPost(request.Method)
            && request.Headers.XRequestedWith == "XMLHttpRequest"
            && Paginas.Contains(context.ActionDescriptor.ViewEnginePath, StringComparer.OrdinalIgnoreCase);

        if (ehSalvamentoAutomatico && request.Headers[Cabecalho] != Atual)
        {
            context.Result = new JsonResult(new { succeeded = false, versaoNova = true, error = Mensagem })
            {
                StatusCode = StatusCodes.Status409Conflict
            };
            return;
        }

        await next();
    }

    private static string LerVersao()
    {
        var assembly = Assembly.GetEntryAssembly() ?? typeof(VersaoDaTelaFilter).Assembly;
        var versao = assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
        return string.IsNullOrWhiteSpace(versao) ? assembly.GetName().Version?.ToString(3) ?? "1.0.0" : versao;
    }
}

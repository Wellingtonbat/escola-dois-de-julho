using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Core.Infrastructure;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.Extensions.Primitives;

namespace SistemaEscolar.Web.Filters;

// Um formulário enviado com a proteção antiforgery vencida (a tela ficou aberta durante um reinício do sistema ou
// por muito tempo) era recusado com a página em branco "HTTP ERROR 400". Agora a pessoa volta para a mesma tela
// com um aviso; nas chamadas automáticas das telas (salvar nota ao sair do campo), a resposta é um JSON com a
// mensagem, que a tela mostra.
public sealed class AntiforgeryFalhaFilter : IAlwaysRunResultFilter
{
    public const string MensagemTela =
        "A página ficou aberta por muito tempo e, por segurança, o envio não foi aceito. Confira os dados e tente de novo.";

    public const string MensagemLogin =
        "A tela de login ficou aberta por muito tempo. Digite o CPF e a senha de novo e clique em Entrar.";

    public const string MensagemSalvamento =
        "Sua sessão expirou e esta alteração NÃO foi salva. Recarregue a página (F5), entre de novo se o sistema pedir e digite a nota outra vez.";

    private readonly ILogger<AntiforgeryFalhaFilter> _logger;

    public AntiforgeryFalhaFilter(ILogger<AntiforgeryFalhaFilter> logger)
    {
        _logger = logger;
    }

    public void OnResultExecuting(ResultExecutingContext context)
    {
        if (context.Result is not IAntiforgeryValidationFailedResult)
        {
            return;
        }

        var request = context.HttpContext.Request;
        _logger.LogWarning("Envio recusado pela proteção antiforgery (token vencido) em {Path}", request.Path);

        if (request.Headers.XRequestedWith == "XMLHttpRequest")
        {
            context.Result = new JsonResult(new { succeeded = false, sessaoExpirada = true, error = MensagemSalvamento })
            {
                StatusCode = StatusCodes.Status400BadRequest
            };
            return;
        }

        var ehLogin = request.Path.StartsWithSegments("/Login", StringComparison.OrdinalIgnoreCase);
        var tempData = context.HttpContext.RequestServices.GetRequiredService<ITempDataDictionaryFactory>().GetTempData(context.HttpContext);
        tempData["ErrorMessage"] = ehLogin ? MensagemLogin : MensagemTela;
        tempData.Save();

        // Volta para a própria tela (GET), sem o "handler" do envio recusado; o returnUrl do login é mantido.
        var consulta = Microsoft.AspNetCore.WebUtilities.QueryHelpers.ParseQuery(request.QueryString.Value)
            .Where(x => !string.Equals(x.Key, "handler", StringComparison.OrdinalIgnoreCase))
            .ToDictionary(x => x.Key, x => (StringValues)x.Value);
        context.Result = new RedirectResult(Microsoft.AspNetCore.WebUtilities.QueryHelpers.AddQueryString(
            request.PathBase + request.Path, consulta));
    }

    public void OnResultExecuted(ResultExecutedContext context)
    {
    }
}

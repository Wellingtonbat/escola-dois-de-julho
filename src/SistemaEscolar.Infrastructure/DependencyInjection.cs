using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SistemaEscolar.Application.Abstractions;
using SistemaEscolar.Application.Alunos;
using SistemaEscolar.Application.Atas;
using SistemaEscolar.Application.Auditoria;
using SistemaEscolar.Application.Disciplinas;
using SistemaEscolar.Application.Notas;
using SistemaEscolar.Application.Periodos;
using SistemaEscolar.Application.Professores;
using SistemaEscolar.Application.Resultados;
using SistemaEscolar.Application.Seguranca;
using SistemaEscolar.Application.Series;
using SistemaEscolar.Application.Turmas;
using SistemaEscolar.Application.Usuarios;
using SistemaEscolar.Infrastructure.Identity;
using SistemaEscolar.Infrastructure.Persistence;
using SistemaEscolar.Infrastructure.Persistence.Interceptors;
using SistemaEscolar.Infrastructure.Persistence.Repositories;
using SistemaEscolar.Infrastructure.Services;

namespace SistemaEscolar.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' was not found.");

        services.AddScoped<AuditableEntitySaveChangesInterceptor>();
        services.AddScoped<ApplicationDbInitializer>();
        services.AddScoped<IAlunoRepository, AlunoRepository>();
        services.AddScoped<IAtaRepository, AtaRepository>();
        services.AddScoped<IAuditoriaRepository, AuditoriaRepository>();
        services.AddScoped<IDisciplinaRepository, DisciplinaRepository>();
        services.AddScoped<IDisciplinaSerieRepository, DisciplinaSerieRepository>();
        services.AddScoped<INotaRepository, NotaRepository>();
        services.AddScoped<IPeriodoRepository, PeriodoRepository>();
        services.AddScoped<IProfessorRepository, ProfessorRepository>();
        services.AddScoped<IProfessorAtribuicaoRepository, ProfessorAtribuicaoRepository>();
        services.AddScoped<IResultadoAcademicoRepository, ResultadoAcademicoRepository>();
        services.AddScoped<IRecuperacaoFinalRepository, RecuperacaoFinalRepository>();
        services.AddScoped<ISerieRepository, SerieRepository>();
        services.AddScoped<ITurmaRepository, TurmaRepository>();
        services.AddScoped<IAlunoImportService, AlunoImportService>();
        services.AddScoped<IAccountProvisioner, AccountProvisioner>();
        services.AddScoped<IUsuarioService, UsuarioService>();
        services.AddScoped<IPerfilService, PerfilService>();

        // Chaves que protegem o cookie de login e os formulários (antiforgery) ficam no banco, e não dentro do
        // contêiner: assim um reinício não desloga ninguém nem invalida uma tela aberta.
        services.AddDataProtection()
            .SetApplicationName("SistemaEscolar")
            .PersistKeysToDbContext<ApplicationDbContext>();

        services.AddDbContext<ApplicationDbContext>((serviceProvider, options) =>
        {
            options.UseNpgsql(connectionString);
            options.AddInterceptors(serviceProvider.GetRequiredService<AuditableEntitySaveChangesInterceptor>());
        });

        services
            .AddIdentity<ApplicationUser, ApplicationRole>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireUppercase = false;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequiredLength = 8;
            })
            .AddEntityFrameworkStores<ApplicationDbContext>()
            .AddClaimsPrincipalFactory<ApplicationUserClaimsPrincipalFactory>()
            .AddDefaultTokenProviders();

        // Perfis ficam no cookie de login. Reavaliar a sessão a cada minuto (o padrão é 30) faz com que a
        // revogação de um perfil, como o de Vice-Diretor, passe a valer rapidamente para quem já está logado.
        services.Configure<SecurityStampValidatorOptions>(options =>
            options.ValidationInterval = TimeSpan.FromMinutes(1));

        services.ConfigureApplicationCookie(options =>
        {
            options.LoginPath = "/Login";
            options.AccessDeniedPath = "/AccessDenied";
        });

        // As permissões de cada tela vêm dos perfis (tela "Perfis e Permissões") e são verificadas por
        // PermissoesPerfil nas páginas e nos serviços.
        services.AddAuthorization();

        return services;
    }
}

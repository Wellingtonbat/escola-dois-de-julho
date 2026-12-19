namespace SistemaEscolar.Application.Professores;

public sealed record ProfessorEscopoDto(
    Guid ProfessorId,
    IReadOnlyList<Guid> TurmaIds,
    IReadOnlyList<Guid> DisciplinaIds,
    IReadOnlyList<Guid> SerieIds,
    IReadOnlyList<ProfessorAtribuicaoParDto>? Atribuicoes = null);

// Um vínculo exato do professor: esta turma nesta disciplina.
public sealed record ProfessorAtribuicaoParDto(Guid TurmaId, Guid DisciplinaId);

using Task4.Game;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<GameStore>();
builder.Services.AddHttpClient<Assistant>(client => client.Timeout = TimeSpan.FromSeconds(30));
var app = builder.Build();

var port = Environment.GetEnvironmentVariable("PORT");
if (port is not null)
{
    app.Urls.Add($"http://0.0.0.0:{port}");
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapPost("/api/games", (StartRequest request, GameStore store) =>
{
    var error = GameRules.Validate(request.Moves);
    if (error is not null)
    {
        return Results.BadRequest(new { error });
    }
    var id = store.Start(request.Moves!, out var hmac);
    return Results.Ok(new { id, hmac });
});

app.MapPost("/api/games/{id:guid}/move", (Guid id, MoveRequest request, GameStore store) =>
{
    var game = store.Finish(id);
    if (game is null)
    {
        return Results.NotFound(new { error = "Game not found. Start a new one." });
    }
    if (request.Move < 0 || request.Move >= game.Moves.Length)
    {
        return Results.BadRequest(new { error = "Unknown move." });
    }
    var outcome = GameRules.Judge(request.Move, game.ComputerMove, game.Moves.Length);
    return Results.Ok(new
    {
        playerMove = game.Moves[request.Move],
        computerMove = game.Moves[game.ComputerMove],
        outcome = outcome.ToString().ToLower(),
        key = Convert.ToHexString(game.Key)
    });
});

app.MapPost("/api/assistant", async (AssistantRequest request, Assistant assistant, ILogger<Assistant> logger) =>
{
    var error = GameRules.Validate(request.Moves);
    if (error is not null)
    {
        return Results.BadRequest(new { error });
    }
    if (string.IsNullOrWhiteSpace(request.Question) || request.Question.Length > Assistant.MaxQuestionLength)
    {
        return Results.BadRequest(new { error = $"Ask a question of up to {Assistant.MaxQuestionLength} characters." });
    }
    try
    {
        return Results.Ok(new { answer = await assistant.Ask(request.Moves!, request.Question) });
    }
    catch (Exception exception) when (exception is HttpRequestException or TaskCanceledException)
    {
        logger.LogError(exception, "The AI service request failed");
        return Results.Json(new { error = "The assistant is unavailable. Try again later." }, statusCode: 503);
    }
});

app.Run();

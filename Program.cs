using Task4.Game;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<GameStore>();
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

app.Run();

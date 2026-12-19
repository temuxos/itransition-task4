using Task4.Game;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddMemoryCache();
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
    var moves = request.Moves!.Select(move => move.Trim()).ToArray();
    var (id, session) = store.Start(moves);
    return Results.Ok(new { id, hmac = session.Hmac });
});

app.MapPost("/api/games/{id:guid}/move", (Guid id, MoveRequest request, GameStore store) =>
{
    var session = store.Finish(id);
    if (session is null)
    {
        return Results.NotFound(new { error = "This game has expired. Start a new one." });
    }
    if (request.Move < 0 || request.Move >= session.Moves.Length)
    {
        return Results.BadRequest(new { error = "Unknown move." });
    }
    var outcome = GameRules.Judge(request.Move, session.ComputerMove, session.Moves.Length);
    return Results.Ok(new
    {
        playerMove = session.Moves[request.Move],
        computerMove = session.Moves[session.ComputerMove],
        outcome = outcome.ToString().ToLowerInvariant(),
        key = Convert.ToHexString(session.Key),
        hmac = session.Hmac
    });
});

app.Run();

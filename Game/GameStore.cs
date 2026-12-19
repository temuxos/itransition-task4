using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;

namespace Task4.Game;

public class GameStore
{
    private readonly ConcurrentDictionary<Guid, GameSession> games = new();

    public Guid Start(string[] moves, out string hmac)
    {
        var key = RandomNumberGenerator.GetBytes(32);
        var computerMove = RandomNumberGenerator.GetInt32(moves.Length);
        hmac = Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(moves[computerMove])));
        var id = Guid.NewGuid();
        games[id] = new GameSession(moves, computerMove, key, hmac);
        return id;
    }

    public GameSession? Finish(Guid id)
    {
        games.TryRemove(id, out var session);
        return session;
    }
}

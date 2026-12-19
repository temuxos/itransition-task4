using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Caching.Memory;

namespace Task4.Game;

// Keeps an unfinished game only until the player moves, so the computer
// cannot change its choice after the HMAC was shown.
public sealed class GameStore(IMemoryCache cache)
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(30);

    public (Guid Id, GameSession Session) Start(string[] moves)
    {
        var key = RandomNumberGenerator.GetBytes(32);
        var computerMove = RandomNumberGenerator.GetInt32(moves.Length);
        var hmac = Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(moves[computerMove])));
        var session = new GameSession(moves, computerMove, key, hmac);
        var id = Guid.NewGuid();
        cache.Set(id, session, Lifetime);
        return (id, session);
    }

    public GameSession? Finish(Guid id)
    {
        if (!cache.TryGetValue(id, out GameSession? session))
        {
            return null;
        }
        cache.Remove(id);
        return session;
    }
}

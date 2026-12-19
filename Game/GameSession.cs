namespace Task4.Game;

public sealed record GameSession(string[] Moves, int ComputerMove, byte[] Key, string Hmac);

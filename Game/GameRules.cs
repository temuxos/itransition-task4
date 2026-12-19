namespace Task4.Game;

public static class GameRules
{
    // Moves stand in a circle. A move beats the next half of the moves and loses to the previous half.
    public static Outcome Judge(int playerMove, int computerMove, int moveCount)
    {
        var distance = (computerMove - playerMove + moveCount) % moveCount;
        if (distance == 0)
        {
            return Outcome.Draw;
        }
        return distance <= moveCount / 2 ? Outcome.Win : Outcome.Lose;
    }

    public static string? Validate(string[]? moves)
    {
        if (moves is null || moves.Length < 3 || moves.Length % 2 == 0)
        {
            return "The number of moves must be odd and at least 3.";
        }
        if (moves.Any(string.IsNullOrWhiteSpace))
        {
            return "Move names cannot be empty.";
        }
        if (moves.Distinct(StringComparer.OrdinalIgnoreCase).Count() != moves.Length)
        {
            return "Move names must be unique.";
        }
        return null;
    }
}

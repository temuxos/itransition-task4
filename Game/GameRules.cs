namespace Task4.Game;

// Moves form a circle: every move beats the next (count - 1) / 2 moves
// and loses to the previous (count - 1) / 2 moves, so the relation is intransitive.
public static class GameRules
{
    public static Outcome Judge(int playerMove, int computerMove, int moveCount)
    {
        var distance = (computerMove - playerMove + moveCount) % moveCount;
        if (distance == 0)
        {
            return Outcome.Draw;
        }
        return distance <= moveCount / 2 ? Outcome.Win : Outcome.Lose;
    }

    public static string? Validate(IReadOnlyList<string>? moves)
    {
        if (moves is null || moves.Count < 3 || moves.Count % 2 == 0)
        {
            return "The number of moves must be odd and at least 3.";
        }
        if (moves.Any(string.IsNullOrWhiteSpace))
        {
            return "Move names cannot be empty.";
        }
        var distinctCount = moves.Select(move => move.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).Count();
        return distinctCount == moves.Count ? null : "Move names must be unique.";
    }
}

namespace LagerAPI.Models;

// Typ av lagerhändelse som sparas i historiken
public enum StockChangeType
{
    Created = 0,     // Produkten lades upp med ett startsaldo
    Delivery = 1,    // Varor kom in via en leverans (+)
    Withdrawal = 2,  // Varor togs ut från lagret (-)
    Adjustment = 3   // Manuell justering, t.ex. efter inventering (+/-)
}

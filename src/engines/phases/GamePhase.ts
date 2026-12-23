export abstract class GamePhase<Id extends string, Context> {
  abstract readonly id: Id;
  // Return a duration in seconds, or leave the phase untimed.
  enter(_context: Context): number | undefined {
    return undefined;
  }
  exit(_context: Context) {}
  abstract advance(context: Context): Id | "finished";
  onTimeout(context: Context): Id | "finished" {
    return this.advance(context);
  }
}

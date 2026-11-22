import { PREFIX } from "./identity";

/** Owns private recovery-token mappings, independent of transport connection IDs. */
export class SeatRegistry {
  private readonly seats = new Map<string, string>();

  resolve(token: string): string {
    return this.seats.get(token) ?? this.newSeatId();
  }

  assign(token: string, seatId: string): void {
    if (token) this.seats.set(token, seatId);
  }

  revoke(seatId: string): void {
    for (const [token, seat] of this.seats) {
      if (seat === seatId) this.seats.set(token, this.newSeatId());
    }
  }

  private newSeatId(): string {
    return `${PREFIX}seat-${crypto.randomUUID()}`;
  }
}

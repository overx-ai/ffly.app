export interface Bookable {
  book: readonly { url: string }[];
}

export const linkedLegs = <T extends Bookable>(legs: readonly T[]): T[] => legs.filter((leg) => leg.book.length > 0);

// Two or more flights are bought as separate tickets, and the fares aren't live.
export const needsCheck = (legs: readonly Bookable[]) => linkedLegs(legs).length >= 2;

// A route is known by its flights' links, so a redraw of the same result stays checked.
export const bookingKey = (legs: readonly Bookable[]) => linkedLegs(legs).map((leg) => leg.book[0].url).join(' ');

// Spec 026: the routes checked on this page load.
export class CheckedRoutes {
  private readonly checked = new Set<string>();

  asks(legs: readonly Bookable[]): boolean {
    return needsCheck(legs) && !this.checked.has(bookingKey(legs));
  }

  mark(legs: readonly Bookable[]) {
    this.checked.add(bookingKey(legs));
  }
}

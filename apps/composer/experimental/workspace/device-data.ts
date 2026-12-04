/**
 * Data a task's simulated agent derives on this device for a version that declares it (D1.1a, sample world).
 *
 * The reviewed Hotel results v3 and v4 show a reservation's material details from `confirmation` data. On an authority
 * those details are the server's own: it derives them from its search record, the fixture hotel and the booking intent
 * (apps/authority/src/tasks.ts, confirmationOf), and an agent's data must equal them. Here there is no authority: the
 * simulated agent derives the same details, the same way, from this run's own search and choice. A completed
 * simulation says nothing about any authority.
 *
 * Only a version that declares the data receives it: Hotel results v1 is shown exactly as before. The session stays
 * generic: it asks this module, by task, for any data a version declares that the scripted agent does not supply.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import type { Hotel, Query } from "./task-hotel";

type Json = Record<string, any>;

export interface DeviceDataInput {
  step: string;
  definition: CompositionDefinition;
  data: Json;
  memory: Json;
  /** Reservations of the same entity that already succeeded in this run (the authority's ordinal counts them). */
  succeeded: (action: string, entity: Record<string, string | number | boolean>) => number;
}

/**
 * A reservation's material details, as the authority derives them (confirmationOf): the fixture hotel's id, name, area
 * and nightly price; the search's destination and nights; the requested dates and guests; the total; the currency; and
 * which reservation for these details this is. Null when there is no choice to confirm.
 */
export function hotelConfirmation(results: Json, query: Query | undefined, earlier: number): Json | null {
  const chosen = results.selection as { id?: string } | undefined;
  if (!chosen?.id || !query || !Array.isArray(results.hotels)) return null;
  const hotel = (results.hotels as Hotel[]).find((h) => h.id === chosen.id);
  if (!hotel) return null;
  const nights = Number(results.nights);
  return { hotelId: hotel.id, name: hotel.name, area: hotel.area, destination: String(results.destination), checkIn: query.checkIn, checkOut: query.checkOut, nights, guests: query.guests, perNight: hotel.price, total: hotel.price * nights, currency: "USD", ordinal: earlier + 1 };
}

const declares = (d: CompositionDefinition, name: string) => d.data.some((x) => x.name === name);

const DERIVED: Record<string, (input: DeviceDataInput) => Json | null> = {
  "reserve-hotel": ({ step, definition, data, memory, succeeded }) => {
    if (step !== "results" || !declares(definition, "confirmation") || data.confirmation !== undefined) return null;
    const id = (data.selection as { id?: string } | undefined)?.id;
    if (!id) return null;
    const confirmation = hotelConfirmation(data, memory.query as Query | undefined, succeeded("reserve", { hotelId: id }));
    return confirmation ? { ...data, confirmation } : null;
  },
};

/** The data to show: the scripted agent's, with anything the version declares that this device derives for it. */
export function withDeviceData(task: string, input: DeviceDataInput): Json {
  return DERIVED[task]?.(input) ?? input.data;
}

import { size, type Item } from "./world.ts";

// Each stream advances one block per cycle. IDs follow the moving
// stream instead of changing at chunk boundaries.
export function traffic(
  i: number,
  j: number,
  time: number,
  density: number,
  out: Item[],
) {
  for (const axis of [0, 1]) {
    const road = axis ? j : i,
      junction = axis ? i : j;
    for (const direction of [-1, 1]) {
      const reverse = direction < 0;
      const stream = road * 4 + axis * 2 + Number(reverse);
      function emit(car: boolean, slot: number) {
        const period = car ? 8 : 16;
        const t =
          time + axis * 4 + (slot % 2) * 8 + Math.floor(slot / 2) * 0.43;
        const cycle = Math.floor(t / period);
        const id =
          ((junction - direction * cycle) * 317 + stream * 97 + slot * 53) &
          65535;
        if (!car && (id * 37) % 1000 >= (density / 144 - slot) * 1000) return;
        const elapsed = t % period;
        const u = Math.min(1, elapsed / 6);
        // Smooth acceleration and braking at alternating signals.
        const distance = car ? 5 * u * u * (3 - 2 * u) : (elapsed * 5) / 16;
        const along =
          junction * 5 + 0.5 + direction * (distance - (car ? 1.03 : 0.5));
        const lane =
          road * 5 +
          0.5 +
          direction *
            (axis ? 1 : -1) *
            (car ? 0.15 : 0.41 + ((slot % 3) - 1) * 0.027);
        if (along < 0 || along >= size || lane >= size) return;
        out.push({
          x: axis ? along : lane,
          y: axis ? lane : along,
          kind: car ? 5 : 4,
          r: car ? 0.17 : 0.07,
          levels: id * 2 + axis,
          reverse,
          stopped: car && u === 1,
        });
      }
      emit(true, 0);
      for (let slot = 0; slot < Math.ceil(density / 144); slot++)
        emit(false, slot);
    }
  }
}

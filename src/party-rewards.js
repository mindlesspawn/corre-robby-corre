export const PARTY_POP_START = 3.2;
export const PARTY_POP_END = 9;
const LIFE = 3.2;

// A short bonus frenzy: six big bubbles drift away and keep replenishing.
// Each bubble counts once, only for this party. Pops are not saved or spent.
export class PartyBubbles {
  constructor() {
    this.nextId = 0;
    this.popped = 0;
    this.slots = Array.from({ length: 6 }, (_, slot) => this.bubble(PARTY_POP_START + slot * 0.2));
  }

  bubble(availableAt) {
    return { id: this.nextId++, availableAt, expiresAt: availableAt + LIFE };
  }

  update(time) {
    this.slots = this.slots.map(bubble => time >= PARTY_POP_END ? null
      : bubble && time >= bubble.expiresAt ? this.bubble(time + 0.06) : bubble);
  }

  pop(id, time) {
    if (!Number.isInteger(id) || id < 0 || !Number.isFinite(time) || time >= PARTY_POP_END) return -1;
    const slot = this.slots.findIndex(bubble => bubble?.id === id && time >= bubble.availableAt && time < bubble.expiresAt);
    if (slot < 0) return -1;
    this.slots[slot] = this.bubble(time + 0.22);
    this.popped++;
    return slot;
  }
}

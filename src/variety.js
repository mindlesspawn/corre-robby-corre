// Work through every option before repeating, without repeating at a bag boundary.
export function createVariety(random = Math.random) {
  let key = '', bag = [], last;
  return values => {
    const nextKey = JSON.stringify(values);
    if (nextKey !== key) { key = nextKey; bag = []; last = undefined; }
    if (!bag.length) {
      bag = [...values];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.length > 1 && bag.at(-1) === last) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];
    }
    return last = bag.pop();
  };
}

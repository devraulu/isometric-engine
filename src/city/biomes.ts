export const biomes = {
  Temperate: {
    region: "New York · Temperate",
    land: "#e7e2cc",
    edge: "#ced3bc",
    park: "#95bf75",
    sky: "#90cada",
    road: "#596976",
  },
  Desert: {
    region: "Morocco · Desert",
    land: "#f6d49d",
    edge: "#cf975e",
    park: "#edba7d",
    sky: "#f1af85",
    road: "#826961",
  },
  Alpine: {
    region: "Switzerland · Alpine",
    land: "#f8fcff",
    edge: "#c4d8eb",
    park: "#d6eaf6",
    sky: "#a6bbd6",
    road: "#637892",
  },
};
export type Biome = keyof typeof biomes;

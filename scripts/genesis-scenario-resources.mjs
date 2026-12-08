export const scenarios = {
  abundant: (_site, ore) => ore * 3,
  scarce: (_site, ore) => Math.floor(ore / 3),
  clustered: (site, ore) => site % 24 < 4 ? ore * 4 : Math.floor(ore / 8),
};

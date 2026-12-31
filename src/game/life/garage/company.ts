/** Everybody who may sit in the other seat, as they look through a window. */
export const SITTERS = {
  mother: { skin: '#b97f56', hair: '#211b1a', shirt: '#b0487c' },
  rohit: { skin: '#a87048', hair: '#241a18', shirt: '#7ea3c9' },
  gupta: { skin: '#c28a60', hair: '#c9c4bc', shirt: '#efe6cf' },
  mishra: { skin: '#cb9a72', hair: '#77726d', shirt: '#efe6cf' },
  sushma: { skin: '#7d4e33', hair: '#241a18', shirt: '#d2743c' },
  rao: { skin: '#96623e', hair: '#211b1a', shirt: '#26549a' },
  joseph: { skin: '#7d4e33', hair: '#1d1716', shirt: '#3c5054' },
  cyrus: { skin: '#dcb491', hair: '#8d8576', shirt: '#24232b' },
  bashir: { skin: '#96623e', hair: '#f4f1e8', shirt: '#f4f1e8', behind: true },
} as const;

export type SitterId = keyof typeof SITTERS;
export const SITTER_IDS = Object.keys(SITTERS) as [SitterId, ...SitterId[]];

export type Traits = Readonly<{ durability: number; exploration: number }>;

export const neutralTraits: Traits = Object.freeze({ durability: 0, exploration: 0 });

export function copyTraits(parent: Traits): Traits {
 return Object.freeze({ ...parent });
}

const traitLimit = 3;

function mix(value: number): number {
 value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
 value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
 return (value ^ (value >>> 16)) >>> 0;
}

export function mutateTraits(parent: Traits, seed: number, childId: number): Traits {
 const draw = mix(seed ^ Math.imul(childId, 0x9e3779b1));
 if(draw % 3 !== 0)return copyTraits(parent);
 const trait = (draw & 4) === 0 ? 'durability' : 'exploration';
 const change = (draw & 8) === 0 ? -1 : 1;
 return copyTraits({ ...parent, [trait]: Math.max(-traitLimit, Math.min(traitLimit, parent[trait] + change)) });
}

const id = 'aw:ochre_meadow';
export const ochreVariants = ['ochrebase', 'ochre', 'ochrebp', 'ochrereg', 'ochreold', 'ochrehalf', 'ochreearly', 'ochreres'];

export function ochreFiles(variant) {
  if (!ochreVariants.includes(variant)) throw Error('Unknown biome test');
  if (variant === 'ochrebase') return {};
  const entry = { dimension: 'minecraft:overworld', targets: ['minecraft:plains'], amount: variant === 'ochrehalf' ? 0.5 : 1, noise_frequency_scale: 25 };
  const builder = {
    type: 'minecraft:overworld', sea_floor_depth: 7, sea_floor_material: 'minecraft:gravel',
    foundation_material: 'minecraft:stone', mid_material: 'minecraft:yellow_terracotta',
    top_material: 'minecraft:orange_terracotta', sea_material: 'minecraft:water'
  };
  const bp = {
    format_version: variant === 'ochreearly' ? '1.21.100' : variant === 'ochreold' ? '1.21.110' : '1.26.30',
    'minecraft:biome': {
      description: { identifier: id },
      components: {
        'minecraft:climate': { downfall: 0.4, snow_accumulation: [0, 0.125], temperature: 0.8 },
        'minecraft:overworld_height': { noise_type: 'lowlands' },
        'minecraft:surface_builder': { builder },
        'minecraft:tags': { tags: ['overworld', 'aw_ochre'] },
        ...(variant === 'ochrereg' ? {} : { 'minecraft:replace_biomes': { replacements: [entry] } })
      }
    }
  };
  const rp = {
    format_version: '1.21.120',
    'minecraft:client_biome': {
      description: { identifier: id },
      components: {
        'minecraft:sky_color': { sky_color: '#DB93AD' },
        'minecraft:water_appearance': { surface_color: '#2CA8AF' }
      }
    }
  };
  if (variant === 'ochreres') return { rp };
  return variant === 'ochrebp' ? { bp } : { bp, rp };
}

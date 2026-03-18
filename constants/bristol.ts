import { BristolType } from '@/types';

export type BristolTier = 'gold' | 'acceptable' | 'problematic' | 'worst';

export interface BristolEntry {
  type: BristolType;
  label: string;
  description: string;
  hint: string;
  healthLevel: 'poor' | 'fair' | 'ideal' | 'caution';
  tier: BristolTier;
  tierLabel: string;
  fullDescription: string;
  advice: string;
}

export const BRISTOL_TIER_LABELS: Record<BristolTier, string> = {
  gold:        'Gold Standard',
  acceptable:  'Acceptable',
  problematic: 'Problematic',
  worst:       'Alert',
};

export const BRISTOL_SCALE: BristolEntry[] = [
  {
    type: 1,
    label: 'Type 1',
    description: 'Separate',
    hint: 'Hard separate lumps',
    healthLevel: 'poor',
    tier: 'problematic',
    tierLabel: 'Problematic',
    fullDescription: 'Small, hard, separate balls that look like nuts or pebbles. The stool has spent too long in the colon and has lost almost all its water content.',
    advice: 'Drink at least 2–2.5 L of water daily. Add soluble fibre (oats, flaxseed, prunes). Try a short walk after meals. If it persists beyond 3 days, speak to a doctor.',
  },
  {
    type: 2,
    label: 'Type 2',
    description: 'Lumpy',
    hint: 'Sausage-shaped, lumpy',
    healthLevel: 'fair',
    tier: 'acceptable',
    tierLabel: 'Acceptable',
    fullDescription: 'A lumpy, sausage-shaped stool that looks like a cluster of grapes stuck together. Indicates mild constipation — your transit is a bit slow.',
    advice: 'Increase your water intake first. Add fibre gradually (fruits, vegetables, legumes). Avoid holding the urge when you feel it.',
  },
  {
    type: 3,
    label: 'Type 3',
    description: 'Cracked',
    hint: 'Sausage with surface cracks',
    healthLevel: 'ideal',
    tier: 'gold',
    tierLabel: 'Gold Standard',
    fullDescription: 'A sausage-shaped stool with surface cracks or fissures. Very common with a balanced diet and excellent health indicator — practically ideal.',
    advice: 'Keep your current habits. Consistent meal times, 1.5–2 L of water per day and regular physical activity will maintain this.',
  },
  {
    type: 4,
    label: 'Type 4',
    description: 'Smooth',
    hint: 'Smooth and soft — ideal',
    healthLevel: 'ideal',
    tier: 'gold',
    tierLabel: 'Gold Standard',
    fullDescription: 'A smooth, soft sausage or snake shape with no cracks. The clinical gold standard. Your gut transit time, hydration and diet are perfectly balanced.',
    advice: "You're doing great — this is exactly what healthy digestion looks like. Keep your current diet, hydration and activity level.",
  },
  {
    type: 5,
    label: 'Type 5',
    description: 'Soft blobs',
    hint: 'Soft blobs with defined edges',
    healthLevel: 'caution',
    tier: 'acceptable',
    tierLabel: 'Acceptable',
    fullDescription: 'Soft, separate blobs with clear defined edges. Food is moving a little faster than ideal. Usually harmless but indicates you could use a bit more bulk-forming fibre.',
    advice: 'Add soluble fibre such as banana, oats or psyllium husk. Check for triggers like excess coffee, spicy food or artificial sweeteners.',
  },
  {
    type: 6,
    label: 'Type 6',
    description: 'Fluffy',
    hint: 'Fluffy pieces with ragged edges',
    healthLevel: 'fair',
    tier: 'problematic',
    tierLabel: 'Problematic',
    fullDescription: 'Fluffy, mushy pieces with ragged or irregular edges — the early stage of diarrhoea. Can be triggered by stress, a meal that did not agree with you, or a mild intolerance.',
    advice: 'Keep a food diary to spot triggers. Common culprits: dairy, gluten, high-fat meals. Try probiotic-rich foods like yogurt or kefir. Rest your gut if needed.',
  },
  {
    type: 7,
    label: 'Type 7',
    description: 'Liquid',
    hint: 'Entirely liquid, no solids',
    healthLevel: 'poor',
    tier: 'worst',
    tierLabel: 'Alert',
    fullDescription: 'Entirely watery, with no solid pieces at all. Acute diarrhoea — very rapid intestinal transit. The primary risk is dehydration.',
    advice: 'Hydrate urgently with water and electrolytes. Follow the BRAT diet (banana, rice, apple, toast). If it lasts more than 48 hours, includes blood or fever, see a doctor immediately.',
  },
];

export const EFFORT_LABELS = ['None', 'Very mild', 'Moderate', 'Considerable', 'Painful'];

export const QUANTITY_OPTIONS = [
  { value: 'small' as const,  label: 'Small',  icon: 'small' },
  { value: 'medium' as const, label: 'Normal', icon: 'medium' },
  { value: 'large' as const,  label: 'Large',  icon: 'large' },
];

export const COLOR_OPTIONS = [
  { value: 'brown' as const,       label: 'Brown',       hex: '#C4785A' },
  { value: 'dark-brown' as const,  label: 'Dark',        hex: '#7A4E35' },
  { value: 'light-brown' as const, label: 'Light',       hex: '#D4A07A' },
  { value: 'yellow' as const,      label: 'Yellow',      hex: '#D4B85A' },
  { value: 'green' as const,       label: 'Green',       hex: '#7A9E7E' },
  { value: 'red' as const,         label: 'Red',         hex: '#C45A5A' },
  { value: 'black' as const,       label: 'Black',       hex: '#3A3A3A' },
  { value: 'white' as const,       label: 'White',       hex: '#EDE8DF' },
];

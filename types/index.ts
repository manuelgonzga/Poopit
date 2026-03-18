export type BristolType = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type StoolColor =
  | 'brown'
  | 'dark-brown'
  | 'light-brown'
  | 'yellow'
  | 'green'
  | 'red'
  | 'black'
  | 'white';

export type StoolQuantity = 'small' | 'medium' | 'large';

export interface LogEntry {
  id: string;
  timestamp: number; // Unix ms
  bristolType: BristolType;
  color: StoolColor;
  quantity: StoolQuantity;
  effort: number; // 0–4
  notes?: string;
  tags?: string[];      // causes: 'dairy' | 'gluten' | 'fiber' | 'spicy' | 'caffeine' | 'low-water'
  symptoms?: string[];  // 'bloating' | 'gas' | 'cramps' | 'nausea' | 'urgency' | 'incomplete'
}


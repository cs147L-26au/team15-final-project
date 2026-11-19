export type Status = 'Available' | 'Reserved' | 'Sold';
export type Condition = 'New' | 'Like new' | 'Good' | 'Fair';

export const ITEM_TAGS = [
  'Moving sale', 'Furniture', 'Clothing', 'Electronics',
  'Books', 'Appliances', 'Services', 'Kitchenware', 'Decor', 'Free',
] as const;
export type ItemTag = typeof ITEM_TAGS[number];

export interface Item {
  id: string;
  name: string;
  price: number;
  status: Status;
  sellerId?: string;
  condition: Condition;
  tags: string[];
  description: string;
  cartCount: number;
  bookmarkCount: number;
}

export interface Seller {
  id: string;
  name: string;
  sellerName: string;
  pickupSpot: string;
  pickupInstructions: string;
  theme: string;
  description: string;
  movingOutDate: string;
  venmo?: string;
  zelle?: string;
  cashApp?: string;
}

export interface PickupResult {
  id: string;
  placeName: string;
  address: string;
  selected: boolean;
}

export const SELLERS: Seller[] = [
  {
    id: 'seller-1',
    name: 'Moving-out sale',
    sellerName: 'Alex Chen',
    pickupSpot: 'Huang lobby',
    pickupInstructions: 'Text me when you arrive',
    theme: '#E6DCCB',
    description: 'Graduating senior selling everything before moving out. Great deals on furniture, clothes, and books!',
    movingOutDate: 'Jun 15',
    venmo: '@alexchen',
    zelle: 'alex@stanford.edu',
  },
  {
    id: 'seller-2',
    name: 'Dorm essentials',
    sellerName: 'Jordan Park',
    pickupSpot: 'FloMo main entrance',
    pickupInstructions: 'Meet at the front desk',
    theme: '#D5E3DA',
    description: 'All the things you need for dorm life. Mini fridge, bedding, lamps and more.',
    movingOutDate: 'Jun 12',
    cashApp: '$jordanpark',
  },
];

export const ITEMS: Item[] = [
  { id: 'item-1', name: 'IKEA desk lamp', price: 15, status: 'Available', sellerId: 'seller-1', condition: 'Like new', tags: ['Furniture', 'Moving sale'], description: 'White IKEA desk lamp, used for one year. Works perfectly, no scratches.', cartCount: 4, bookmarkCount: 7 },
  { id: 'item-2', name: 'Stanford hoodie', price: 25, status: 'Available', sellerId: 'seller-1', condition: 'Good', tags: ['Clothing', 'Moving sale'], description: 'Size M Stanford cardinal hoodie. Worn a handful of times, good condition.', cartCount: 6, bookmarkCount: 9 },
  { id: 'item-3', name: 'Mini fridge', price: 80, status: 'Reserved', sellerId: 'seller-2', condition: 'Good', tags: ['Appliances', 'Moving sale'], description: 'Compact 1.7 cu ft mini fridge. Perfect for a dorm room, runs quietly.', cartCount: 3, bookmarkCount: 5 },
  { id: 'item-4', name: 'Ergonomic chair', price: 60, status: 'Available', sellerId: 'seller-1', condition: 'Like new', tags: ['Furniture', 'Moving sale'], description: 'Adjustable office chair with lumbar support. Very comfortable for long study sessions.', cartCount: 2, bookmarkCount: 4 },
  { id: 'item-5', name: 'Calculus textbook', price: 20, status: 'Sold', sellerId: 'seller-2', condition: 'Good', tags: ['Books'], description: 'Stewart Calculus 8th edition. Some highlighting in chapters 1–3, otherwise clean.', cartCount: 1, bookmarkCount: 3 },
  { id: 'item-6', name: 'Air purifier', price: 45, status: 'Available', sellerId: 'seller-2', condition: 'Like new', tags: ['Appliances'], description: 'LEVOIT air purifier, used for 6 months. Includes one extra filter.', cartCount: 5, bookmarkCount: 8 },
  { id: 'item-7', name: 'Python tutoring', price: 30, status: 'Available', condition: 'New', tags: ['Services'], description: '1-on-1 Python tutoring for CS106A/B. Flexible scheduling. Message to arrange a time.', cartCount: 2, bookmarkCount: 5 },
  { id: 'item-8', name: 'Dyson desk fan', price: 55, status: 'Available', condition: 'Like new', tags: ['Appliances', 'Moving sale'], description: 'Dyson AM07 tower fan, barely used. Quiet and energy-efficient. Pickup at Wilbur.', cartCount: 3, bookmarkCount: 6 },
];

export const CART_ITEM_IDS = ['item-1', 'item-4', 'item-6'];
export const BOOKMARKED_ITEM_IDS = ['item-2', 'item-3'];

export const PICKUP_RESULTS: PickupResult[] = [
  { id: 'loc-1', placeName: 'Huang Engineering Center', address: '475 Via Ortega, Stanford, CA', selected: true },
  { id: 'loc-2', placeName: 'Green Library Entrance', address: '557 Escondido Mall, Stanford, CA', selected: false },
  { id: 'loc-3', placeName: 'Coupa Café at Arrillaga', address: '295 Galvez St, Stanford, CA', selected: false },
  { id: 'loc-4', placeName: 'FloMo Main Entrance', address: 'Florence Moore Hall, Stanford, CA', selected: false },
];

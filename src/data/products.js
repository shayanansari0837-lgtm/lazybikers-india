// Product catalogue. Replace with API data when the backend is ready —
// every page reads products only through the helpers at the bottom.

const IMG = {
  road: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900',
  mtb: 'https://images.unsplash.com/photo-1511994298241-608e28f14fde?w=900',
  hybrid: 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=900',
  road2: 'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=900',
  road3: 'https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=900',
  mtb2: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=900',
}

// Placeholder accessory photos from Wikimedia Commons (free licences, mostly
// CC BY-SA, which require crediting the author). Swap for your own product photos.
const WM = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/'
const ACC = {
  helmetWhite: WM + 'f/fa/Bicycle_white_helmet_from_bikemate.jpg/960px-Bicycle_white_helmet_from_bikemate.jpg',
  helmetTop: WM + '5/50/Bicycle_white_helmet_from_ABUS.jpg/960px-Bicycle_white_helmet_from_ABUS.jpg',
  helmetBack: WM + '0/0d/Bicycle_white_helmet_from_ABUS_2.jpg/960px-Bicycle_white_helmet_from_ABUS_2.jpg',
  lightFront: WM + '6/6a/HeadlightHandlebar2.jpg/960px-HeadlightHandlebar2.jpg',
  lightRear: WM + '5/53/Home_built_LED_tail_light.jpg/960px-Home_built_LED_tail_light.jpg',
  lightClose: WM + 'a/a5/B%2BM_lumotec-10.jpg/960px-B%2BM_lumotec-10.jpg',
  pumpFrame: WM + '3/3e/Bicycle_pump_frame_mounted.jpg/960px-Bicycle_pump_frame_mounted.jpg',
  gloves: WM + 'e/ee/Cycling_Gloves.jpg/960px-Cycling_Gloves.jpg',
}

// Background-removed versions of the main photos (transparent WebP in
// /public/cutouts). Keyed by the product's first image. Products without an
// entry simply show their normal photo.
const CUTOUTS = {
  [IMG.road]: '/cutouts/road.webp',
  [IMG.mtb]: '/cutouts/mtb.webp',
  [IMG.hybrid]: '/cutouts/hybrid.webp',
  [IMG.road2]: '/cutouts/road2.webp',
  [IMG.road3]: '/cutouts/road3.webp',
  [IMG.mtb2]: '/cutouts/mtb2.webp',
  [ACC.helmetWhite]: '/cutouts/helmetWhite.webp',
  [ACC.lightFront]: '/cutouts/lightClose.webp',
  [ACC.pumpFrame]: '/cutouts/pumpFrame.webp',
  [ACC.gloves]: '/cutouts/gloves.webp',
}

export function cutoutForImage(url) {
  return CUTOUTS[url] || null
}

export function cutoutFor(product) {
  return cutoutForImage(product.images[0])
}

export const CATEGORIES = [
  { slug: 'bicycles', name: 'Bicycles', image: IMG.road, blurb: 'Road, mountain & hybrid' },
  { slug: 'cycle-parts', name: 'Cycle Parts', image: IMG.mtb, blurb: 'Wheels, drivetrain & brakes' },
  { slug: 'accessories', name: 'Accessories', image: ACC.lightFront, blurb: 'Helmets, lights & more' },
  { slug: 'apparel', name: 'Apparel', image: IMG.road3, blurb: 'Jerseys, shorts & gloves' },
]

// Logos live in /public/brands. `name` must match the `brand` field on products.
export const BRANDS = [
  { name: 'Trek', logo: '/brands/trek.png' },
  { name: 'Giant', logo: '/brands/giant.png' },
  { name: 'Specialized', logo: '/brands/specialized.png' },
  { name: 'Shimano', logo: '/brands/shimano.png' },
  { name: 'SRAM', logo: '/brands/sram.png' },
  { name: 'Cannondale', logo: '/brands/cannondale.svg' },
]

export const products = [
  {
    id: 1,
    slug: 'premium-road-bicycle',
    name: 'Premium Road Bicycle',
    brand: 'Trek',
    category: 'bicycles',
    type: 'Road Bike',
    price: 45999,
    mrp: 52999,
    tags: ['bestseller'],
    images: [IMG.road, IMG.road2, IMG.road3],
    variant: { label: 'Frame Size', options: ['S (50cm)', 'M (54cm)', 'L (58cm)'] },
    description:
      'A lightweight aluminium road bike built for fast weekend rides and long-distance training. Carbon fork, 2x11 drivetrain and hydraulic disc brakes give you speed and control in any weather.',
    features: ['Alpha aluminium frame', 'Full carbon fork', 'Shimano 105 2x11 groupset', 'Hydraulic disc brakes'],
    specs: { Frame: 'Alpha 200 Aluminium', Fork: 'Carbon', Groupset: 'Shimano 105, 22-speed', Brakes: 'Hydraulic disc', Wheels: '700c alloy, tubeless ready', Weight: '9.2 kg' },
    reviews: [
      { name: 'Arjun M.', rating: 5, date: '2026-10-12', title: 'Fast and smooth', text: 'Upgraded from a hybrid and the difference is huge. Shifting is crisp and the disc brakes inspire confidence in the rain.', verified: true },
      { name: 'Sneha R.', rating: 4, date: '2026-09-03', title: 'Great value', text: 'Comfortable geometry for long rides. Saddle took a few rides to get used to.', verified: true },
      { name: 'Karan P.', rating: 5, date: '2026-08-21', title: 'Did my first century on it', text: 'Did 100 km on the second weekend. Team helped with sizing over the phone.', verified: false },
    ],
  },
  {
    id: 2,
    slug: 'mountain-explorer',
    name: 'Mountain Explorer 29er',
    brand: 'Giant',
    category: 'bicycles',
    type: 'Mountain Bike',
    price: 32999,
    mrp: 36999,
    tags: ['bestseller'],
    images: [IMG.mtb, IMG.mtb2, IMG.road],
    variant: { label: 'Frame Size', options: ['S', 'M', 'L', 'XL'] },
    description:
      'A hardtail trail bike with 29" wheels that roll over roots and rocks with ease. 100mm suspension fork and 1x12 drivetrain keep things simple on the trail.',
    features: ['29" wheels', '100mm air suspension fork', '1x12 drivetrain', 'Dropper-post ready'],
    specs: { Frame: 'ALUXX Aluminium', Fork: '100mm air, lockout', Drivetrain: '1x12 speed', Brakes: 'Hydraulic disc', Tyres: '29 x 2.25"', Weight: '13.1 kg' },
    reviews: [
      { name: 'Rohit S.', rating: 5, date: '2026-11-02', title: 'Trail monster', text: 'Took it to Lonavala trails and it handled everything. Fork lockout is handy on the road back.', verified: true },
      { name: 'Meera J.', rating: 4, date: '2026-07-15', title: 'Solid bike', text: 'Well built and fun. A little heavy for climbing but very stable descending.', verified: true },
    ],
  },
  {
    id: 3,
    slug: 'urban-hybrid-bicycle',
    name: 'Urban Hybrid Bicycle',
    brand: 'Specialized',
    category: 'bicycles',
    type: 'Hybrid Bike',
    price: 25999,
    mrp: 28999,
    tags: ['new'],
    images: [IMG.hybrid, IMG.road2, IMG.mtb2],
    variant: { label: 'Frame Size', options: ['S', 'M', 'L'] },
    description:
      'The perfect city companion. Upright riding position, puncture-resistant tyres and mounts for racks and fenders make it ideal for commuting and fitness rides.',
    features: ['Upright comfort geometry', 'Puncture-resistant tyres', 'Rack & fender mounts', '3x8 gearing'],
    specs: { Frame: 'A1 Aluminium', Fork: 'Steel', Gears: '3x8, 24-speed', Brakes: 'Mechanical disc', Tyres: '700 x 38c', Weight: '12.0 kg' },
    reviews: [
      { name: 'Priya K.', rating: 5, date: '2026-10-30', title: 'Perfect for my commute', text: '12 km each way to office, no complaints. Very comfortable.', verified: true },
    ],
  },
  {
    id: 4,
    slug: 'gravel-adventure-bike',
    name: 'Gravel Adventure Bike',
    brand: 'Cannondale',
    category: 'bicycles',
    type: 'Gravel Bike',
    price: 58999,
    mrp: 64999,
    tags: ['new'],
    images: [IMG.road3, IMG.road, IMG.mtb],
    variant: { label: 'Frame Size', options: ['S', 'M', 'L'] },
    description:
      'Go anywhere. Wide tyre clearance, relaxed geometry and plenty of mounts for bikepacking bags make this the bike for roads, gravel and everything in between.',
    features: ['45mm tyre clearance', 'Bikepacking mounts', 'Flared drop bars', '1x11 gravel drivetrain'],
    specs: { Frame: 'SmartForm C2 Aluminium', Fork: 'Carbon, with cargo mounts', Drivetrain: '1x11', Brakes: 'Hydraulic disc', Tyres: '700 x 40c', Weight: '10.4 kg' },
    reviews: [],
  },
  {
    id: 5,
    slug: 'alloy-wheel-set',
    name: 'Alloy Road Wheel Set',
    brand: 'Shimano',
    category: 'cycle-parts',
    type: 'Wheels',
    price: 5999,
    mrp: 7499,
    tags: ['bestseller'],
    images: [IMG.road2, IMG.road],
    variant: { label: 'Size', options: ['700c', '650b'] },
    description: 'A durable, lightweight wheel set for training and everyday riding. Tubeless ready and compatible with 11 and 12 speed cassettes.',
    features: ['Tubeless ready', 'Sealed bearing hubs', '11/12-speed compatible'],
    specs: { Rim: 'Alloy, 21mm internal', Hubs: 'Sealed bearing', Spokes: '24F / 28R', Weight: '1,690 g' },
    reviews: [
      { name: 'Vikram T.', rating: 4, date: '2026-09-18', title: 'Noticeable upgrade', text: 'Lighter than my stock wheels and they spin up faster. Went tubeless easily.', verified: true },
    ],
  },
  {
    id: 6,
    slug: 'twelve-speed-groupset',
    name: '12-Speed Drivetrain Kit',
    brand: 'SRAM',
    category: 'cycle-parts',
    type: 'Drivetrain',
    price: 18499,
    mrp: 21999,
    tags: ['new'],
    images: [IMG.mtb, IMG.mtb2],
    variant: { label: 'Cassette', options: ['10-50T', '10-52T'] },
    description: 'Shifter, derailleur, chain and cassette in one box. A simple 1x12 upgrade for your mountain bike.',
    features: ['1x12 speed', 'Includes shifter, derailleur, chain, cassette', 'Wide 520% range'],
    specs: { Speeds: '12', Range: '10-50T / 10-52T', Weight: '1,480 g' },
    reviews: [],
  },
  {
    id: 7,
    slug: 'hydraulic-disc-brake-set',
    name: 'Hydraulic Disc Brake Set',
    brand: 'Shimano',
    category: 'cycle-parts',
    type: 'Brakes',
    price: 3499,
    mrp: 3999,
    tags: [],
    images: [IMG.mtb2, IMG.mtb],
    variant: null,
    description: 'Pre-bled front and rear hydraulic brakes for powerful, consistent stopping with one-finger control.',
    features: ['Pre-bled, easy install', 'Resin pads included', 'Front + rear set'],
    specs: { Type: 'Hydraulic, 2-piston', Fluid: 'Mineral oil', Includes: 'Levers, calipers, hoses' },
    reviews: [
      { name: 'Anil D.', rating: 5, date: '2026-06-11', title: 'Massive improvement', text: 'Replaced mechanical discs with these. Night and day difference.', verified: true },
    ],
  },
  {
    id: 8,
    slug: 'cycling-helmet',
    name: 'Aero Cycling Helmet',
    brand: 'Giant',
    category: 'accessories',
    type: 'Helmets',
    price: 2499,
    mrp: 2999,
    tags: ['bestseller'],
    images: [ACC.helmetWhite, ACC.helmetTop, ACC.helmetBack],
    variant: { label: 'Size', options: ['S/M', 'M/L'] },
    description: 'Lightweight, well-ventilated helmet with a dial-fit system for a secure fit on every ride.',
    features: ['18 vents', 'Dial-fit retention', 'Removable washable pads'],
    specs: { Weight: '260 g', Certification: 'CE EN1078', Vents: '18' },
    reviews: [
      { name: 'Neha G.', rating: 5, date: '2026-10-05', title: 'Light and cool', text: 'Barely notice it on rides. Fits really well.', verified: true },
      { name: 'Sameer A.', rating: 4, date: '2026-08-02', title: 'Good helmet', text: 'Good ventilation. Wish it came in more colours.', verified: true },
    ],
  },
  {
    id: 9,
    slug: 'usb-bike-light-set',
    name: 'USB Rechargeable Light Set',
    brand: 'Specialized',
    category: 'accessories',
    type: 'Lights',
    price: 1499,
    mrp: 1999,
    tags: ['new'],
    images: [ACC.lightFront, ACC.lightRear, ACC.lightClose],
    variant: null,
    description: 'Bright 800-lumen front and rear lights that charge over USB-C. Be seen day and night.',
    features: ['800 lm front / 50 lm rear', 'USB-C charging', 'IPX5 water resistant'],
    specs: { Battery: 'Up to 6 hrs', Charging: 'USB-C', Rating: 'IPX5' },
    reviews: [],
  },
  {
    id: 10,
    slug: 'mini-floor-pump',
    name: 'Portable Mini Pump',
    brand: 'Trek',
    category: 'accessories',
    type: 'Pumps',
    price: 899,
    mrp: 1199,
    tags: [],
    images: [ACC.pumpFrame],
    variant: null,
    description: 'Compact pump that fits in a jersey pocket. Works with Presta and Schrader valves.',
    features: ['Presta & Schrader', 'Up to 100 psi', 'Frame mount included'],
    specs: { 'Max pressure': '100 psi', Length: '21 cm', Weight: '110 g' },
    reviews: [
      { name: 'Ishaan B.', rating: 4, date: '2026-05-27', title: 'Does the job', text: 'Small and works fine for roadside fixes.', verified: true },
    ],
  },
  {
    id: 11,
    slug: 'cycling-gloves',
    name: 'Gel Cycling Gloves',
    brand: 'Specialized',
    category: 'apparel',
    type: 'Gloves',
    price: 999,
    mrp: 1299,
    tags: ['bestseller'],
    images: [ACC.gloves],
    variant: { label: 'Size', options: ['S', 'M', 'L', 'XL'] },
    description: 'Half-finger gloves with gel padding to reduce hand numbness on long rides.',
    features: ['Gel palm padding', 'Breathable mesh back', 'Easy-off finger tabs'],
    specs: { Material: 'Synthetic leather / mesh', Padding: 'Gel' },
    reviews: [
      { name: 'Divya N.', rating: 5, date: '2026-09-09', title: 'No more numb hands', text: 'Great padding, fits true to size.', verified: true },
    ],
  },
  {
    id: 12,
    slug: 'pro-cycling-jersey',
    name: 'Pro Fit Cycling Jersey',
    brand: 'Trek',
    category: 'apparel',
    type: 'Jerseys',
    price: 2799,
    mrp: 3499,
    tags: ['new'],
    images: [IMG.road3, IMG.road],
    variant: { label: 'Size', options: ['S', 'M', 'L', 'XL', 'XXL'] },
    description: 'Lightweight, quick-dry jersey made for Indian summers. Three rear pockets and a full-length zip.',
    features: ['Quick-dry fabric', '3 rear pockets', 'Full-length zip', 'UPF 30'],
    specs: { Fabric: '100% Polyester', Fit: 'Race fit' },
    reviews: [],
  },
]

// ---------- helpers ----------

export function getProduct(slug) {
  return products.find((p) => p.slug === slug)
}

export function getCategory(slug) {
  return CATEGORIES.find((c) => c.slug === slug)
}

export function averageRating(reviews) {
  if (!reviews.length) return 0
  return reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
}

export function byTag(tag) {
  return products.filter((p) => p.tags.includes(tag))
}

export function byCategory(slug) {
  return products.filter((p) => p.category === slug)
}

// "More like this": same type first, then same category, then same brand.
export function similarProducts(product, limit = 4) {
  const score = (p) =>
    (p.type === product.type ? 3 : 0) +
    (p.category === product.category ? 2 : 0) +
    (p.brand === product.brand ? 1 : 0)

  return products
    .filter((p) => p.id !== product.id && score(p) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit)
}

export const formatPrice = (n) => '₹' + n.toLocaleString('en-IN')

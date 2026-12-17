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
  helmetCommuter: WM + '8/81/Bicycle_Helmet_0085_Transparent.png/960px-Bicycle_Helmet_0085_Transparent.png',
  helmetSide: WM + '7/7f/Bicycle_white_helmet_from_bikemate_2.jpg/960px-Bicycle_white_helmet_from_bikemate_2.jpg',
  bottle: WM + '3/37/Bottle_cage.jpg/960px-Bottle_cage.jpg',
  bottleRed: WM + '8/88/Flickr_-_cyclonebill_-_Vand_%285%29.jpg/960px-Flickr_-_cyclonebill_-_Vand_%285%29.jpg',
  cage: WM + '0/0c/Shimano_PRO_Bottle_Cage_Glass_Fiber_Black.JPG/960px-Shimano_PRO_Bottle_Cage_Glass_Fiber_Black.JPG',
  lock: WM + 'e/e8/Folding_bike_lock.jpg/960px-Folding_bike_lock.jpg',
  lock2: WM + '9/9c/Faltschloss.jpg/960px-Faltschloss.jpg',
  saddleBag: 'https://upload.wikimedia.org/wikipedia/commons/4/48/Spare_Seat_Bag_on_Cane_Creek_eeSilk_01.jpg',
  saddleBag2: WM + '8/8a/Spare_Seat_Bag_on_Cane_Creek_eeSilk_03.jpg/960px-Spare_Seat_Bag_on_Cane_Creek_eeSilk_03.jpg',
  bell2: WM + '6/68/Silver_Bicycle_bell_on_bicycle.jpg/960px-Silver_Bicycle_bell_on_bicycle.jpg',
  bell: WM + 'e/ec/D%C3%BClmen%2C_Marktplatz%2C_Fahrradklingel_--_2018_--_0040.jpg/960px-D%C3%BClmen%2C_Marktplatz%2C_Fahrradklingel_--_2018_--_0040.jpg',
  bibFront: WM + '6/60/Cycling_bib_shorts_front.jpg/960px-Cycling_bib_shorts_front.jpg',
  bibRear: WM + 'e/ee/Cycling_bib_shorts_rear.jpg/960px-Cycling_bib_shorts_rear.jpg',
  shorts: WM + '2/2f/Bike_Shorts.jpg/960px-Bike_Shorts.jpg',
  socks: WM + '3/34/POC_cycling_socks_%2835153657166%29.jpg/960px-POC_cycling_socks_%2835153657166%29.jpg',
}

// More bicycle photos (Wikimedia Commons, same licence note as above).
const BIKE = {
  endurance: WM + '2/2c/Fyxation_Carbon_Adventure.jpg/960px-Fyxation_Carbon_Adventure.jpg',
  fullSus: WM + '1/19/Cube%2C_Cyclingworld_Europe_2024%2C_Meerbusch_%28P1180003%29.jpg/960px-Cube%2C_Cyclingworld_Europe_2024%2C_Meerbusch_%28P1180003%29.jpg',
  fullSus2: WM + 'f/f8/Full_suspension_mountain_bike.jpg/960px-Full_suspension_mountain_bike.jpg',
  touring: WM + '0/0b/Light_Touring_Bicycle.JPG/960px-Light_Touring_Bicycle.JPG',
  folding: WM + 'f/f5/Brompton1.jpeg/960px-Brompton1.jpeg',
  folding2: WM + '2/25/Lulu_Bike_Sport_folding_bicycle_bikepacking.jpg/960px-Lulu_Bike_Sport_folding_bicycle_bikepacking.jpg',
  kids: WM + 'f/f7/Kids_Bicycle_for_Girls.jpg/960px-Kids_Bicycle_for_Girls.jpg',
  // Sports cycles
  aero: WM + 'e/e1/Road_bike_Orbea_Orca_Aero_2020.jpg/960px-Road_bike_Orbea_Orca_Aero_2020.jpg',
  race: WM + '2/29/Rennrad_Racing_Bicycle_noBG.jpg/960px-Rennrad_Racing_Bicycle_noBG.jpg',
  tri: WM + 'f/fb/Stevens_triathlon_bicycle.JPG/960px-Stevens_triathlon_bicycle.JPG',
  bmx: WM + 'a/ac/BMX_School%2C_Velo_24%2C_Berlin_%28VB243682%29.jpg/960px-BMX_School%2C_Velo_24%2C_Berlin_%28VB243682%29.jpg',
  fat: WM + 'e/ed/Fat_Bike_Lioran.JPG/960px-Fat_Bike_Lioran.JPG',
  cross: WM + 'c/c7/Focus_Cyclocross.jpg/960px-Focus_Cyclocross.jpg',
  fixie: WM + '2/24/Blue_fixed-gear_%28track%29_bicycle_locked_up.JPG/960px-Blue_fixed-gear_%28track%29_bicycle_locked_up.JPG',
}

// Banner photo for the Sports Cycles collection page.
export const SPORTS_BANNER = WM + 'e/e1/Road_bike_Orbea_Orca_Aero_2020.jpg/1920px-Road_bike_Orbea_Orca_Aero_2020.jpg'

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

// Background-free photo for a product card: the one saved in the admin
// (product.cutout), else a built-in one for the first photo.
export function cutoutFor(product) {
  return product.cutout || cutoutForImage(product.images?.[0])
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

  // ---------- More bicycles ----------
  {
    id: 13,
    slug: 'endurance-disc-road-bike',
    name: 'Endurance Disc Road Bike',
    brand: 'Specialized',
    category: 'bicycles',
    type: 'Road Bike',
    price: 68999,
    mrp: 76999,
    tags: ['bestseller'],
    images: [BIKE.endurance, IMG.road2, IMG.road],
    variant: { label: 'Frame Size', options: ['S (52cm)', 'M (54cm)', 'L (56cm)', 'XL (58cm)'] },
    description:
      'A carbon road bike tuned for comfort over long distances. Relaxed geometry, room for 32mm tyres and hydraulic disc brakes make it just as happy on broken city roads as on smooth highway tarmac.',
    features: ['FACT carbon frame and fork', 'Endurance geometry', 'Clearance for 32mm tyres', 'Shimano 105 Di2-ready routing'],
    specs: { Frame: 'FACT 9r Carbon', Fork: 'Full carbon, thru-axle', Groupset: 'Shimano 105, 2x12', Brakes: 'Hydraulic disc, 160mm', Tyres: '700 x 30c', Weight: '8.6 kg' },
    reviews: [
      { name: 'Aditya V.', rating: 5, date: '2026-11-08', title: 'Comfortable and quick', text: 'Rode 140 km to Mahabaleshwar and back without any back pain. The wider tyres really help on rough patches.', verified: true },
      { name: 'Pooja S.', rating: 5, date: '2026-10-19', title: 'Worth every rupee', text: 'Light, stiff and the disc brakes are excellent in the monsoon. Fitting session over video call was a big help.', verified: true },
    ],
  },
  {
    id: 14,
    slug: 'full-suspension-trail-bike',
    name: 'Full-Suspension Trail Bike',
    brand: 'Trek',
    category: 'bicycles',
    type: 'Mountain Bike',
    price: 84999,
    mrp: 94999,
    tags: ['new'],
    images: [BIKE.fullSus, BIKE.fullSus2, IMG.mtb2],
    variant: { label: 'Frame Size', options: ['S', 'M', 'L', 'XL'] },
    description:
      'Built for proper trail riding. 130mm of rear travel and a 140mm fork soak up rocks and roots, while the 1x12 drivetrain and dropper post keep you in control on steep climbs and descents.',
    features: ['130mm rear / 140mm front travel', 'Dropper seatpost included', '1x12 wide-range drivetrain', 'Tubeless-ready 29" wheels'],
    specs: { Frame: 'Alpha Platinum Aluminium', Fork: '140mm air, 3-position', Shock: '130mm air, lockout', Drivetrain: '1x12 speed', Brakes: '4-piston hydraulic disc', Weight: '14.8 kg' },
    reviews: [
      { name: 'Rahul D.', rating: 5, date: '2026-11-14', title: 'Confidence on descents', text: 'Took it down the Sinhagad trails and it felt planted the whole way. Dropper post is a game changer.', verified: true },
    ],
  },
  {
    id: 15,
    slug: 'steel-touring-bicycle',
    name: 'Steel Touring Bicycle',
    brand: 'Cannondale',
    category: 'bicycles',
    type: 'Touring Bike',
    price: 42999,
    mrp: 46999,
    tags: [],
    images: [BIKE.touring, IMG.road3],
    variant: { label: 'Frame Size', options: ['S', 'M', 'L'] },
    description:
      'A tough chromoly touring bike for long, loaded journeys. Front and rear rack mounts, three bottle cages and a wide gear range get you and your luggage over any pass.',
    features: ['Chromoly steel frame', 'Front and rear rack mounts', '3 bottle cage mounts', '3x9 wide-range gearing'],
    specs: { Frame: 'Double-butted Chromoly', Fork: 'Steel, low-rider mounts', Gears: '3x9, 27-speed', Brakes: 'Mechanical disc', Tyres: '700 x 38c', Weight: '12.6 kg' },
    reviews: [
      { name: 'Farhan Q.', rating: 4, date: '2026-09-25', title: 'Built like a tank', text: 'Did Manali to Leh with full panniers. Not the lightest bike but nothing broke and it rode beautifully.', verified: true },
    ],
  },
  {
    id: 16,
    slug: 'compact-folding-bike',
    name: 'Compact Folding Bike',
    brand: 'Giant',
    category: 'bicycles',
    type: 'Folding Bike',
    price: 21999,
    mrp: 25999,
    tags: ['bestseller'],
    images: [BIKE.folding, BIKE.folding2],
    variant: { label: 'Colour', options: ['Black', 'Red'] },
    description:
      'Folds in under 20 seconds to fit in a car boot, under your desk or on the metro. 16" wheels and a light aluminium frame make it the easiest way to add cycling to your commute.',
    features: ['Folds in under 20 seconds', '16" wheels', '6-speed gearing', 'Front luggage block'],
    specs: { Frame: 'Aluminium, hinged', 'Folded size': '58 x 56 x 27 cm', Gears: '6-speed', Brakes: 'Dual-pivot caliper', Weight: '11.5 kg' },
    reviews: [
      { name: 'Ananya R.', rating: 5, date: '2026-10-02', title: 'Perfect for metro + bike', text: 'I ride to the metro, fold it and carry it on. Takes less space than my laptop bag almost!', verified: true },
      { name: 'Siddharth L.', rating: 4, date: '2026-08-17', title: 'Great little bike', text: 'Fun to ride and really compact. Takes a few tries to learn the fold.', verified: true },
    ],
  },
  {
    id: 17,
    slug: 'kids-16-inch-bicycle',
    name: "Kids' 16\" Bicycle with Stabilisers",
    brand: 'Giant',
    category: 'bicycles',
    type: 'Kids Bike',
    price: 7499,
    mrp: 8999,
    tags: ['new'],
    images: [BIKE.kids],
    variant: { label: 'Colour', options: ['Blue', 'Pink'] },
    description:
      'A sturdy first bike for ages 4 to 7. Removable stabilisers, a chain guard and an easy-reach brake lever help little riders build confidence safely.',
    features: ['Removable stabilisers', 'Full chain guard', 'Front basket and bottle', 'Easy-reach brake levers'],
    specs: { Frame: 'Steel', Wheels: '16"', 'Rider age': '4 to 7 years', 'Rider height': '100 to 120 cm', Weight: '9.8 kg' },
    reviews: [
      { name: 'Kavita P.', rating: 5, date: '2026-11-20', title: 'My son loves it', text: 'Very sturdy and easy to assemble. He was riding within an hour.', verified: true },
    ],
  },

  // ---------- More accessories ----------
  {
    id: 18,
    slug: 'commuter-helmet-with-visor',
    name: 'Commuter Helmet with Visor',
    brand: 'Specialized',
    category: 'accessories',
    type: 'Helmets',
    price: 3299,
    mrp: 3999,
    tags: ['new'],
    images: [ACC.helmetCommuter, ACC.helmetSide],
    variant: { label: 'Size', options: ['S (51-56cm)', 'M (55-59cm)', 'L (58-63cm)'] },
    description:
      'An everyday helmet with a removable visor to keep sun and rain out of your eyes. MIPS protection, 16 vents and a rear dial for a snug fit.',
    features: ['MIPS rotational protection', 'Removable visor', '16 vents', 'Rear dial fit system'],
    specs: { Weight: '310 g', Certification: 'CE EN1078', Vents: '16', Protection: 'MIPS' },
    reviews: [
      { name: 'Tanvi M.', rating: 5, date: '2026-10-28', title: 'Comfortable all day', text: 'The visor is really useful on my morning commute. Fits perfectly with the dial.', verified: true },
    ],
  },
  {
    id: 19,
    slug: 'sports-water-bottle',
    name: 'Sports Water Bottle 750 ml',
    brand: 'Specialized',
    category: 'accessories',
    type: 'Bottles',
    price: 499,
    mrp: 649,
    tags: ['bestseller'],
    images: [ACC.bottleRed, ACC.bottle],
    variant: { label: 'Colour', options: ['Red', 'Yellow', 'Black'] },
    description:
      'A soft, squeezable bottle with a high-flow valve so you can drink without slowing down. BPA-free and fits all standard bottle cages.',
    features: ['750 ml capacity', 'High-flow self-sealing valve', 'BPA-free', 'Dishwasher safe'],
    specs: { Capacity: '750 ml', Material: 'BPA-free LDPE', Weight: '78 g' },
    reviews: [
      { name: 'Manish K.', rating: 5, date: '2026-09-30', title: 'No leaks', text: 'Easy to squeeze and the valve does not leak in my bag.', verified: true },
      { name: 'Ritu B.', rating: 4, date: '2026-08-11', title: 'Good bottle', text: 'Does the job. Wish there was a 1 litre version.', verified: true },
    ],
  },
  {
    id: 20,
    slug: 'lightweight-bottle-cage',
    name: 'Lightweight Bottle Cage',
    brand: 'Shimano',
    category: 'accessories',
    type: 'Bottle Cages',
    price: 799,
    mrp: 999,
    tags: [],
    images: [ACC.cage, ACC.bottle],
    variant: null,
    description:
      'A glass-fibre reinforced bottle cage that holds your bottle securely on rough roads and lets you grab it easily with one hand.',
    features: ['Glass-fibre reinforced', 'Secure grip on rough roads', 'Mounting bolts included'],
    specs: { Material: 'Glass-fibre nylon', Weight: '32 g', Fits: 'Standard 74mm bottles' },
    reviews: [],
  },
  {
    id: 21,
    slug: 'folding-bike-lock',
    name: 'Folding Bike Lock',
    brand: 'Trek',
    category: 'accessories',
    type: 'Locks',
    price: 2999,
    mrp: 3499,
    tags: [],
    images: [ACC.lock, ACC.lock2],
    variant: null,
    description:
      'Hardened steel links fold down to a compact block that mounts on your frame. Long enough to lock your bike to most poles and stands.',
    features: ['Hardened steel links', 'Frame mount holster included', '85 cm locking length', '2 keys included'],
    specs: { Length: '85 cm', Material: 'Hardened steel', Weight: '1.1 kg', 'Security level': '7 / 15' },
    reviews: [
      { name: 'Nikhil J.', rating: 4, date: '2026-07-22', title: 'Solid and compact', text: 'Feels very secure and the holster keeps it rattle-free on the frame.', verified: true },
    ],
  },
  {
    id: 22,
    slug: 'saddle-bag',
    name: 'Seat Pack Saddle Bag',
    brand: 'Giant',
    category: 'accessories',
    type: 'Bags',
    price: 1199,
    mrp: 1499,
    tags: ['new'],
    images: [ACC.saddleBag, ACC.saddleBag2],
    variant: { label: 'Size', options: ['0.5 L', '1 L'] },
    description:
      'A small, water-resistant bag that straps under your saddle to carry a spare tube, tyre levers and a multi-tool.',
    features: ['Water-resistant fabric', 'Velcro strap, no tools needed', 'Reflective logo'],
    specs: { Capacity: '0.5 L / 1 L', Material: 'Ripstop nylon', Weight: '65 g' },
    reviews: [],
  },
  {
    id: 23,
    slug: 'classic-bike-bell',
    name: 'Classic Bike Bell',
    brand: 'Giant',
    category: 'accessories',
    type: 'Bells',
    price: 349,
    mrp: 449,
    tags: [],
    images: [ACC.bell, ACC.bell2],
    variant: { label: 'Colour', options: ['Yellow', 'Black', 'Silver'] },
    description:
      'A loud, clear ding-dong bell that clamps to any handlebar. A simple way to stay safe on busy roads and shared paths.',
    features: ['Loud, long ring', 'Fits 22-31.8mm bars', 'Rust-resistant'],
    specs: { Diameter: '60 mm', Material: 'Steel / alloy', Weight: '55 g' },
    reviews: [
      { name: 'Sana F.', rating: 5, date: '2026-10-09', title: 'Loud and cute', text: 'Rickshaws actually hear it now!', verified: true },
    ],
  },

  // ---------- More apparel ----------
  {
    id: 24,
    slug: 'padded-bib-shorts',
    name: 'Pro Padded Bib Shorts',
    brand: 'Specialized',
    category: 'apparel',
    type: 'Shorts',
    price: 4499,
    mrp: 5499,
    tags: ['bestseller'],
    images: [ACC.bibFront, ACC.bibRear],
    variant: { label: 'Size', options: ['S', 'M', 'L', 'XL', 'XXL'] },
    description:
      'Our most comfortable shorts for long rides. A multi-density chamois, mesh bib straps and silicone leg grippers keep everything in place for hours in the saddle.',
    features: ['Multi-density chamois pad', 'Breathable mesh bib straps', 'Silicone leg grippers', 'Flatlock seams'],
    specs: { Fabric: '78% Nylon, 22% Elastane', Chamois: 'Multi-density foam', Fit: 'Race fit' },
    reviews: [
      { name: 'Varun N.', rating: 5, date: '2026-11-05', title: 'Best shorts I have owned', text: '5 hours in the saddle with zero discomfort. Size chart was accurate.', verified: true },
    ],
  },
  {
    id: 25,
    slug: 'padded-cycling-shorts',
    name: 'Padded Cycling Shorts',
    brand: 'Giant',
    category: 'apparel',
    type: 'Shorts',
    price: 1999,
    mrp: 2499,
    tags: [],
    images: [ACC.shorts],
    variant: { label: 'Size', options: ['S', 'M', 'L', 'XL'] },
    description:
      'Comfortable padded shorts for fitness rides and commutes. No straps, just a soft waistband and a gel chamois.',
    features: ['Gel chamois', 'Soft elastic waistband', 'Reflective details'],
    specs: { Fabric: '82% Polyester, 18% Elastane', Chamois: 'Gel', Fit: 'Regular' },
    reviews: [],
  },
  {
    id: 26,
    slug: 'performance-cycling-socks',
    name: 'Performance Cycling Socks',
    brand: 'Trek',
    category: 'apparel',
    type: 'Socks',
    price: 599,
    mrp: 799,
    tags: ['new'],
    images: [ACC.socks],
    variant: { label: 'Size', options: ['S/M (UK 4-7)', 'L/XL (UK 8-11)'] },
    description:
      'Thin, breathable socks with arch support that keep your feet cool and dry in cycling shoes.',
    features: ['Moisture-wicking yarn', 'Arch support band', 'Seamless toe'],
    specs: { Fabric: 'Coolmax polyester blend', Height: '12 cm cuff' },
    reviews: [
      { name: 'Deepak R.', rating: 4, date: '2026-09-14', title: 'Comfy', text: 'Keeps my feet dry even on hot afternoon rides.', verified: true },
    ],
  },

  // ---------- Sports cycles (tag: 'sport') ----------
  {
    id: 27,
    slug: 'aero-race-bike',
    name: 'Aero Carbon Race Bike',
    brand: 'Specialized',
    category: 'bicycles',
    type: 'Race Bike',
    price: 124999,
    mrp: 139999,
    tags: ['sport', 'new'],
    images: [BIKE.aero, BIKE.race],
    variant: { label: 'Frame Size', options: ['49cm', '52cm', '54cm', '56cm', '58cm'] },
    description:
      'Built to go fast. Wind-tunnel shaped carbon tubes, deep-section wheels and integrated cockpit cables cut drag so you can hold higher speeds for longer, whether it is a group ride or a race.',
    features: ['Aero-profiled FACT carbon frame', '50mm deep carbon wheels', 'Fully internal cable routing', 'Shimano Ultegra 2x12'],
    specs: { Frame: 'FACT 10r Carbon, aero', Fork: 'Full carbon, aero', Groupset: 'Shimano Ultegra, 2x12', Wheels: '50mm carbon, tubeless', Brakes: 'Hydraulic disc', Weight: '7.6 kg' },
    reviews: [
      { name: 'Harsh V.', rating: 5, date: '2026-11-22', title: 'Seriously fast', text: 'My average speed on the usual loop went up by almost 2 km/h. Handles beautifully at speed.', verified: true },
    ],
  },
  {
    id: 28,
    slug: 'pro-carbon-race-bike',
    name: 'Pro Carbon Race Bike',
    brand: 'Trek',
    category: 'bicycles',
    type: 'Race Bike',
    price: 98999,
    mrp: 109999,
    tags: ['sport', 'bestseller'],
    images: [BIKE.race, BIKE.aero],
    variant: { label: 'Frame Size', options: ['50cm', '52cm', '54cm', '56cm', '58cm'] },
    description:
      'A lightweight, stiff carbon race bike that climbs like a goat and sprints without flex. Race geometry and a 2x12 groupset make it ready for crits, sportives and hill climbs.',
    features: ['Lightweight OCLV carbon frame', 'Race geometry', 'Carbon deep-rim wheels', 'Clip-on aero bars ready'],
    specs: { Frame: 'OCLV 500 Carbon', Fork: 'Full carbon', Groupset: 'Shimano 105 Di2, 2x12', Wheels: '45mm carbon', Brakes: 'Hydraulic disc', Weight: '7.9 kg' },
    reviews: [
      { name: 'Ayesha K.', rating: 5, date: '2026-10-15', title: 'Light and stiff', text: 'Climbs so much better than my aluminium bike. Worth the upgrade.', verified: true },
      { name: 'Rohan M.', rating: 4, date: '2026-09-02', title: 'Race ready', text: 'Great bike. The saddle was not for me, swapped it out.', verified: true },
    ],
  },
  {
    id: 29,
    slug: 'triathlon-time-trial-bike',
    name: 'Triathlon Time-Trial Bike',
    brand: 'Cannondale',
    category: 'bicycles',
    type: 'Triathlon Bike',
    price: 115999,
    mrp: 129999,
    tags: ['sport'],
    images: [BIKE.tri, BIKE.aero],
    variant: { label: 'Frame Size', options: ['S', 'M', 'L'] },
    description:
      'Made for racing against the clock. Integrated aero bars put you in a low, efficient position and the steep seat angle saves your legs for the run.',
    features: ['Integrated aero extensions', 'Steep 78° seat angle', 'Aero carbon frame', 'Storage for nutrition and tools'],
    specs: { Frame: 'BallisTec Carbon, aero', Cockpit: 'Base bar + adjustable extensions', Groupset: 'Shimano Ultegra, 2x11', Wheels: '60mm carbon', Weight: '8.9 kg' },
    reviews: [],
  },
  {
    id: 30,
    slug: 'freestyle-bmx-bike',
    name: 'Freestyle BMX Bike',
    brand: 'Giant',
    category: 'bicycles',
    type: 'BMX',
    price: 18999,
    mrp: 21999,
    tags: ['sport', 'new'],
    images: [BIKE.bmx],
    variant: { label: 'Colour', options: ['Black', 'Blue'] },
    description:
      'A tough 20" BMX for the skatepark, dirt jumps and street riding. Chromoly tubes, sealed bearings and a 360° gyro rotor let you spin the bars without tangling the brake cable.',
    features: ['Chromoly frame and fork', 'Gyro detangler', 'Sealed bearing hubs', '4 steel pegs included'],
    specs: { Frame: '100% Chromoly', Wheels: '20" double-wall', Gearing: '25/9T', Brakes: 'U-brake with gyro', Weight: '11.2 kg' },
    reviews: [
      { name: 'Kabir S.', rating: 5, date: '2026-11-11', title: 'Takes a beating', text: 'Been hitting the park every weekend and it still feels solid.', verified: true },
    ],
  },
  {
    id: 31,
    slug: 'fat-tyre-bike',
    name: 'Fat Tyre Adventure Bike',
    brand: 'Trek',
    category: 'bicycles',
    type: 'Fat Bike',
    price: 39999,
    mrp: 44999,
    tags: ['sport'],
    images: [BIKE.fat],
    variant: { label: 'Frame Size', options: ['M', 'L'] },
    description:
      'Huge 4.6" tyres float over sand, snow and loose trails. Run them at low pressure for grip and comfort anywhere — from beaches in Goa to snow in Spiti.',
    features: ['26 x 4.6" tyres', 'Tubeless-ready rims', '1x11 drivetrain', 'Rack and bottle mounts'],
    specs: { Frame: 'Alpha Aluminium', Fork: 'Rigid aluminium', Drivetrain: '1x11', Brakes: 'Hydraulic disc', Tyres: '26 x 4.6"', Weight: '15.4 kg' },
    reviews: [
      { name: 'Tenzin D.', rating: 5, date: '2026-10-20', title: 'Goes anywhere', text: 'Rode it through snow near Kaza. Nothing else would have managed.', verified: true },
    ],
  },
  {
    id: 32,
    slug: 'cyclocross-race-bike',
    name: 'Cyclocross Race Bike',
    brand: 'Cannondale',
    category: 'bicycles',
    type: 'Cyclocross Bike',
    price: 54999,
    mrp: 59999,
    tags: ['sport'],
    images: [BIKE.cross, IMG.road3],
    variant: { label: 'Frame Size', options: ['S', 'M', 'L'] },
    description:
      'A light, nimble drop-bar bike for muddy cyclocross races and fast gravel. High bottom bracket, wide clearance and easy shouldering for run-ups.',
    features: ['Mud-friendly tyre clearance', 'Flat top tube for shouldering', '1x11 cross drivetrain', 'Thru-axles front and rear'],
    specs: { Frame: 'SmartForm C1 Aluminium', Fork: 'Carbon', Drivetrain: '1x11', Brakes: 'Hydraulic disc', Tyres: '700 x 33c', Weight: '9.4 kg' },
    reviews: [],
  },
  {
    id: 33,
    slug: 'single-speed-track-bike',
    name: 'Single-Speed Track Bike',
    brand: 'Giant',
    category: 'bicycles',
    type: 'Track Bike',
    price: 16999,
    mrp: 19999,
    tags: ['sport', 'bestseller'],
    images: [BIKE.fixie],
    variant: { label: 'Frame Size', options: ['52cm', '55cm', '58cm'] },
    description:
      'Simple, light and fast. Ride it fixed-gear on the velodrome or flip the hub to single-speed freewheel for the city. Almost no maintenance needed.',
    features: ['Flip-flop hub: fixed or freewheel', 'Track geometry', 'Bullhorn bars', 'Front brake included'],
    specs: { Frame: 'Aluminium, track ends', Fork: 'Steel', Gearing: '46/16T', Brakes: 'Front caliper', Weight: '9.1 kg' },
    reviews: [
      { name: 'Ishita G.', rating: 4, date: '2026-08-29', title: 'Fun city bike', text: 'Riding fixed took a week to learn but now I love it. Very low maintenance.', verified: true },
    ],
  },
]

// ---------- helpers ----------

// The helpers below take the product list as their first argument, because the
// live list comes from Supabase (see context/ProductsContext.jsx).
export function getProduct(list, slug) {
  return list.find((p) => p.slug === slug)
}

export function getCategory(slug) {
  return CATEGORIES.find((c) => c.slug === slug)
}

export function averageRating(reviews) {
  if (!reviews?.length) return 0
  return reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
}

export function byTag(list, tag) {
  return list.filter((p) => p.tags.includes(tag))
}

export function byCategory(list, slug) {
  return list.filter((p) => p.category === slug)
}

// Condition: a product is brand new when it carries the 'brand-new' tag.
// Every other product is pre-owned (used), which is what most of the shop sells.
// (Not the same as the 'new' tag, which means "new arrival": recently added.)
export const BRAND_NEW_TAG = 'brand-new'
// Photos for the two condition tiles on the home page.
export const CONDITION_IMAGES = { brandNew: IMG.hybrid, preOwned: IMG.road2 }
export const isBrandNew = (p) => p.tags.includes(BRAND_NEW_TAG)
export const conditionLabel = (p) => (isBrandNew(p) ? 'Brand New' : 'Pre-Owned')
export const brandNew = (list) => list.filter(isBrandNew)
export const preOwned = (list) => list.filter((p) => !isBrandNew(p))

// "You may also like": every other product, most similar first —
// same type, then same category, then same brand, then everything else.
export function similarProducts(list, product, limit = Infinity) {
  const score = (p) =>
    (p.type === product.type ? 3 : 0) +
    (p.category === product.category ? 2 : 0) +
    (p.brand === product.brand ? 1 : 0)

  return list
    .filter((p) => p.id !== product.id)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit)
}

// Makes a product row from the database safe to render (no missing arrays etc.).
export function normalizeProduct(p) {
  const price = Number(p.price) || 0
  return {
    ...p,
    price,
    mrp: Number(p.mrp) || price,
    stock: p.stock == null ? null : Number(p.stock),
    cutout: typeof p.cutout === 'string' && p.cutout.trim() ? p.cutout.trim() : null,
    offer: typeof p.offer === 'string' && p.offer.trim() ? p.offer.trim() : null,
    tags: Array.isArray(p.tags) ? p.tags : [],
    images: Array.isArray(p.images) ? p.images.filter(Boolean) : [],
    reviews: Array.isArray(p.reviews) ? p.reviews : [],
    features: Array.isArray(p.features) ? p.features : [],
    specs: p.specs && typeof p.specs === 'object' ? p.specs : {},
    variant: p.variant?.options?.length ? p.variant : null,
    description: p.description || '',
  }
}

// Most photos one product can have (admin form and Excel import: Image 1 … Image 10).
export const MAX_PHOTOS = 10

// Stock: null = not counted (always available), 0 = sold out (e.g. a pre-owned bike after its order).
export const isSoldOut = (p) => p?.stock != null && p.stock <= 0
// Sold-out products move to the end of a list (order otherwise kept).
export const soldOutLast = (list) => [...list.filter((p) => !isSoldOut(p)), ...list.filter(isSoldOut)]

// Cart lines whose product doesn't have enough stock left: { [line key]: 'Sold out' | 'Only N left' }.
// Quantities of the same product in different sizes are added together.
export function cartStockIssues(items, products) {
  const byId = new Map(products.map((p) => [p.id, p]))
  const total = {}
  for (const i of items) total[i.id] = (total[i.id] || 0) + i.qty
  const out = {}
  for (const i of items) {
    const p = byId.get(i.id)
    if (p?.stock == null || total[i.id] <= p.stock) continue
    out[i.key] = p.stock <= 0 ? 'Sold out' : `Only ${p.stock} left`
  }
  return out
}

export const formatPrice = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

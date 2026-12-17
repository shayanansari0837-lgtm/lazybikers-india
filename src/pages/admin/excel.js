// Excel bulk import: the template definition, template download and file parsing.
import readXlsxFile from 'read-excel-file/browser'
import writeXlsxFile from 'write-excel-file/browser'
import { BRAND_NEW_TAG, CATEGORIES, MAX_PHOTOS } from '../../data/products'

const IMAGE_COLS = MAX_PHOTOS

// Column order in the template. `key` is what the importer reads; `title` is the header in Excel.
export const COLUMNS = [
  { key: 'name', title: 'Name *', width: 30, help: 'Product name, e.g. Premium Road Bicycle' },
  { key: 'brand', title: 'Brand *', width: 16, help: 'e.g. Trek, Giant, Shimano' },
  { key: 'category', title: 'Category *', width: 16, help: 'One of: ' + CATEGORIES.map((c) => c.name).join(', ') },
  { key: 'condition', title: 'Condition', width: 14, help: 'Optional: New or Used. Leave empty and the import you chose (Brand New or Pre-Owned) decides' },
  { key: 'type', title: 'Type *', width: 18, help: 'e.g. Road Bike, Helmet, Water Bottle' },
  { key: 'price', title: 'Price *', width: 11, help: 'Selling price in rupees, numbers only, e.g. 45999' },
  { key: 'mrp', title: 'MRP', width: 11, help: 'Original price before discount. Leave empty if there is no discount' },
  { key: 'stock', title: 'Stock', width: 9, help: 'How many you have. Optional' },
  { key: 'offer', title: 'Offer', width: 26, help: 'Optional offer text, e.g. Free helmet with this bike' },
  { key: 'tags', title: 'Tags', width: 22, help: 'Optional. Any of: bestseller, new, sport — separated by commas' },
  ...Array.from({ length: IMAGE_COLS }, (_, i) => ({
    key: 'image' + (i + 1),
    title: `Image ${i + 1}${i === 0 ? ' *' : ''}`,
    width: 34,
    help: i === 0 ? 'Link of the main photo (starts with https://)' : i === 1 ? 'Link of the hover photo (different angle)' : 'Optional extra photo link',
  })),
  { key: 'cutout', title: 'Background-free image', width: 34, help: 'Optional link of a transparent PNG shown on product cards (normal photo shows on hover)' },
  { key: 'optionName', title: 'Option name', width: 14, help: 'Optional, e.g. Frame Size, Size, Colour' },
  { key: 'options', title: 'Options', width: 28, help: 'Choices separated by commas, e.g. S (50cm), M (54cm), L (58cm)' },
  { key: 'description', title: 'Description', width: 40, help: 'A short paragraph about the product' },
  { key: 'features', title: 'Features', width: 40, help: 'Separate features with | e.g. Aluminium frame | Carbon fork' },
  { key: 'specs', title: 'Specifications', width: 40, help: 'Name: value pairs separated by | e.g. Frame: Aluminium | Weight: 9.5 kg' },
]

const EXAMPLES = [
  {
    name: 'Urban Commuter Bicycle', brand: 'Giant', category: 'Bicycles', condition: '', type: 'Hybrid Bike', price: 32999, mrp: 36999,
    stock: 8, offer: 'Free bell & lock with this bike', tags: 'new',
    image1: 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=900', image2: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900',
    optionName: 'Frame Size', options: 'S (48cm), M (52cm), L (56cm)',
    description: 'A comfortable everyday hybrid for city rides and weekend fitness loops.',
    features: 'Lightweight aluminium frame | Shimano 3x8 gearing | Mechanical disc brakes',
    specs: 'Frame: Aluminium | Gears: 24-speed | Brakes: Mechanical disc | Weight: 12.4 kg',
  },
  {
    name: 'Alloy Bottle Cage', brand: 'Specialized', category: 'Accessories', condition: '', type: 'Bottle Cage', price: 599, mrp: '',
    stock: 25, offer: '', tags: 'bestseller',
    image1: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Bottle_cage.jpg/960px-Bottle_cage.jpg', image2: '',
    optionName: '', options: '',
    description: 'A light, strong cage that holds your bottle securely on rough roads.',
    features: 'Lightweight aluminium | Secure grip | Fits standard bottles',
    specs: 'Material: Aluminium | Weight: 45 g',
  },
]

const header = (title) => ({ value: title, fontWeight: 'bold', backgroundColor: '#14171C', textColor: '#FFFFFF' })
const sheetColumns = COLUMNS.map((c) => ({ width: c.width }))

export async function downloadTemplate() {
  const productsSheet = [COLUMNS.map((c) => header(c.title))]
  const exampleSheet = [COLUMNS.map((c) => header(c.title)), ...EXAMPLES.map((e) => COLUMNS.map((c) => e[c.key] ?? ''))]
  const helpSheet = [
    [header('Column'), header('What to write')],
    ...COLUMNS.map((c) => [c.title, c.help]),
    ['', ''],
    ['Tip', 'Columns with * are required. Fill one product per row in the "Products" sheet.'],
    ['Tip', 'Photos must be links. You can also upload photos later: Admin → Edit product → Upload photos.'],
    ['Tip', 'See the "Example" sheet for two filled-in rows.'],
  ]
  await writeXlsxFile(
    [
      { sheet: 'Products', data: productsSheet, columns: sheetColumns, stickyRowsCount: 1 },
      { sheet: 'Example', data: exampleSheet, columns: sheetColumns, stickyRowsCount: 1 },
      { sheet: 'Help', data: helpSheet, columns: [{ width: 18 }, { width: 90 }], stickyRowsCount: 1 },
    ],
  ).toFile('lazy-bikers-products-template.xlsx')
}

/* ---------------- Parsing ---------------- */

const clean = (v) => (v == null ? '' : String(v).trim())
const normHeader = (h) => clean(h).toLowerCase().replace(/\*/g, '').replace(/\s+/g, ' ').trim()
const HEADER_TO_KEY = Object.fromEntries(COLUMNS.map((c) => [normHeader(c.title), c.key]))
// A few friendly alternatives people might type
Object.assign(HEADER_TO_KEY, {
  'product name': 'name', title: 'name', 'selling price': 'price', 'sale price': 'price', 'original price': 'mrp',
  image: 'image1', 'main image': 'image1', 'hover image': 'image2', option: 'optionName', variant: 'optionName',
  'frame size': 'options', condition: 'condition', 'new or used': 'condition', specs: 'specs', specification: 'specs', 'offer text': 'offer', quantity: 'stock',
})

const toNumber = (v) => {
  if (typeof v === 'number') return v
  const s = clean(v).replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '')
  return s === '' ? null : Number(s)
}
const splitList = (v, sep) => clean(v).split(sep).map((s) => s.trim()).filter(Boolean)

function findCategory(v) {
  const s = clean(v).toLowerCase().replace(/[^a-z]/g, '')
  if (!s) return null
  const alias = { bike: 'bicycles', bikes: 'bicycles', cycle: 'bicycles', cycles: 'bicycles', bicycle: 'bicycles',
    parts: 'cycle-parts', part: 'cycle-parts', spares: 'cycle-parts', accessory: 'accessories', clothing: 'apparel', clothes: 'apparel' }
  if (alias[s]) return alias[s]
  return CATEGORIES.find((c) => c.slug.replace(/-/g, '') === s || c.name.toLowerCase().replace(/[^a-z]/g, '') === s ||
    c.slug.replace(/-/g, '').replace(/s$/, '') === s.replace(/s$/, ''))?.slug || null
}

// Condition column: true = brand new, false = pre-owned (also when empty), null = not understood.
function findCondition(v) {
  const s = clean(v).toLowerCase().replace(/[^a-z]/g, '')
  if (!s || ['used', 'preowned', 'secondhand', 'old', 'refurbished'].includes(s)) return false
  if (['new', 'brandnew', 'fresh', 'unused'].includes(s)) return true
  return null
}

function findTag(t) {
  const s = t.toLowerCase().replace(/[^a-z]/g, '')
  if (s.startsWith('best')) return 'bestseller'
  if (s.startsWith('new')) return 'new'
  if (s.startsWith('sport')) return 'sport'
  return null
}

// Reads the uploaded .xlsx file and returns one entry per filled row:
// { line, product, errors[] }. `existing` is the current product list (to catch duplicates).
// `condition` ('new' | 'used') is the import the admin chose: rows with an empty
// Condition cell get it, rows that say the opposite are flagged.
export async function parseExcel(file, existing, condition = 'used') {
  const sheets = await readXlsxFile(file)
  const sheet = sheets.find((s) => s.sheet.toLowerCase() === 'products') || sheets[0]
  const rows = sheet?.data || []
  if (!rows.length) throw new Error('The file is empty.')

  const keys = rows[0].map((h) => HEADER_TO_KEY[normHeader(h)] || null)
  if (!keys.includes('name') || !keys.includes('price')) {
    throw new Error('Could not find the "Name" and "Price" columns in the first row. Please use the template.')
  }

  const existingNames = new Set(existing.map((p) => p.name.trim().toLowerCase()))
  const seen = new Set()
  const result = []

  rows.slice(1).forEach((cells, i) => {
    const r = {}
    keys.forEach((k, j) => { if (k) r[k] = cells[j] })
    if (Object.values(r).every((v) => clean(v) === '')) return // skip blank rows

    const errors = []
    const name = clean(r.name)
    const category = findCategory(r.category)
    const price = toNumber(r.price)
    const mrpRaw = toNumber(r.mrp)
    const stockRaw = toNumber(r.stock)
    const images = Array.from({ length: IMAGE_COLS }, (_, n) => clean(r['image' + (n + 1)])).filter(Boolean)
    const tagWords = splitList(r.tags, /[,;|]/)
    const written = clean(r.condition)
    const rowNew = findCondition(r.condition) // null = not understood
    const brandNew = written ? rowNew : condition === 'new'
    const tags = [...new Set(tagWords.map(findTag).filter(Boolean))]
    if (brandNew) tags.push(BRAND_NEW_TAG)
    const options = splitList(r.options, /[,;|]/)
    const specs = {}
    for (const part of splitList(r.specs, /[|\n]/)) {
      const idx = part.indexOf(':')
      if (idx > 0) specs[part.slice(0, idx).trim()] = part.slice(idx + 1).trim()
      else errors.push(`Specification "${part}" needs a colon, e.g. Frame: Aluminium`)
    }

    if (!name) errors.push('Name is missing')
    else if (existingNames.has(name.toLowerCase())) errors.push('A product with this name already exists')
    else if (seen.has(name.toLowerCase())) errors.push('This name appears twice in the file')
    if (!clean(r.brand)) errors.push('Brand is missing')
    if (!category) errors.push(clean(r.category) ? `Unknown category "${clean(r.category)}"` : 'Category is missing')
    if (written && rowNew == null) errors.push(`Unknown condition "${written}" (write New or Used, or leave it empty)`)
    else if (written && rowNew !== (condition === 'new')) {
      errors.push(`Condition says "${written}", but this is a ${condition === 'new' ? 'Brand New' : 'Pre-Owned'} import. Clear the Condition cell, or use the other import.`)
    }
    if (!clean(r.type)) errors.push('Type is missing')
    if (price == null || !(price > 0)) errors.push('Price must be a number greater than 0')
    if (mrpRaw != null && !(mrpRaw >= 0)) errors.push('MRP must be a number')
    else if (mrpRaw != null && price > 0 && mrpRaw > 0 && mrpRaw < price) errors.push('MRP is lower than the price')
    if (stockRaw != null && !(stockRaw >= 0)) errors.push('Stock must be a number')
    if (!images.length) errors.push('Image 1 (photo link) is missing')
    const cutout = clean(r.cutout)
    if (cutout && !/^https?:\/\//i.test(cutout)) errors.push('Background-free image link must start with https://')
    images.forEach((u) => { if (!/^https?:\/\//i.test(u)) errors.push(`Image link "${u.slice(0, 40)}" must start with https://`) })
    tagWords.forEach((t) => { if (!findTag(t)) errors.push(`Unknown tag "${t}" (use bestseller, new or sport)`) })
    if (clean(r.optionName) && !options.length) errors.push('Option name is filled but Options are empty')

    if (name) seen.add(name.toLowerCase())

    result.push({
      line: i + 2, // Excel row number (row 1 is the header)
      errors,
      product: {
        name,
        brand: clean(r.brand),
        category: category || '',
        type: clean(r.type),
        price: price || 0,
        mrp: mrpRaw > 0 ? mrpRaw : price || 0,
        // An empty stock on a pre-owned bicycle means one piece (so it shows Sold out after its order).
        stock: stockRaw == null || Number.isNaN(stockRaw) ? (!brandNew && category === 'bicycles' ? 1 : null) : Math.floor(stockRaw),
        offer: clean(r.offer) || null,
        tags,
        images,
        cutout: cutout || null,
        variant: options.length ? { label: clean(r.optionName) || 'Size', options } : null,
        description: clean(r.description),
        features: splitList(r.features, /[|\n]/),
        specs,
      },
    })
  })

  return result
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import ProductCard from '../../components/ProductCard'
import { BRAND_NEW_TAG, BRANDS, CATEGORIES, formatPrice, normalizeProduct } from '../../data/products'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PlusIcon, UploadIcon } from '../../components/Icons'
import { MAX_PHOTOS } from '../../data/products'
import { DEFAULT_SETTINGS, lineTax } from './gstMath'
import { fileMB, isHeic, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, shrinkImage } from '../../lib/shrinkImage'

const BUCKET = 'product-images'

// Why a chosen file can't be used as a product photo (null = fine).
function photoProblem(file) {
  if (isHeic(file)) return `"${file.name}" is an iPhone HEIC photo, which most browsers can't show. On the iPhone set Settings → Camera → Formats → Most Compatible, or share the photo to your computer as JPG.`
  if (!file.type.startsWith('image/')) return `"${file.name}" is not a photo.`
  if (file.size > MAX_UPLOAD_BYTES) return `"${file.name}" is ${fileMB(file.size)}. Please choose a photo up to ${MAX_UPLOAD_MB} MB.`
  return null
}
const TAGS = [
  { value: 'bestseller', label: 'Best seller', hint: 'Shows in "Best sellers" + badge' },
  { value: 'new', label: 'New arrival', hint: 'Shows in "New arrivals" + badge' },
  { value: 'sport', label: 'Sports cycle', hint: 'Shows in "Sports cycles"' },
]
const CONDITION_OPTIONS = [
  { value: 'new', label: 'Brand New', hint: 'Never used. Shows in "Brand New" on the website.' },
  { value: 'used', label: 'Pre-Owned', hint: 'Second-hand. Shows in "Pre-Owned" on the website.' },
]
const VARIANT_LABELS = ['Frame Size', 'Wheel Size', 'Size', 'Colour', 'Capacity']

const slugify = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

function toForm(p, condition) {
  return {
    condition: p ? (p.tags?.includes(BRAND_NEW_TAG) ? 'new' : 'used') : condition || '',
    name: p?.name || '',
    brand: p?.brand || '',
    category: p?.category || 'bicycles',
    type: p?.type || '',
    price: p ? String(p.price) : '',
    mrp: p ? String(p.mrp) : '',
    // A new pre-owned product is one piece: stock 1, so it shows "Sold out" after its order.
    stock: p?.stock == null ? (!p && condition === 'used' ? '1' : '') : String(p.stock),
    offer: p?.offer || '',
    tags: (p?.tags || []).filter((t) => t !== BRAND_NEW_TAG), // condition is kept separately
    images: p?.images || [],
    cutout: p?.cutout || '',
    hasVariant: Boolean(p?.variant),
    variantLabel: p?.variant?.label || 'Frame Size',
    variantOptions: p?.variant?.options || [],
    description: p?.description || '',
    features: (p?.features || []).join('\n'),
    specs: Object.entries(p?.specs || {}).map(([key, value]) => ({ key, value: String(value) })),
  }
}

// Add / edit form. `product` is null when adding a new one.
// `condition` ('new' | 'used') pre-selects Brand New / Pre-Owned when adding.
export default function ProductForm({ product, products, condition, onCancel, onSaved }) {
  const isNew = !product
  const [f, setF] = useState(() => toForm(product, condition))
  const [optionInput, setOptionInput] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const cutRef = useRef(null)

  // GST (owner only, saved in product_costs; see supabase/gst.sql). Empty = use the category's.
  const [gst, setGst] = useState({ hsn: '', rate: '', purchase: '' })
  const [gstCats, setGstCats] = useState(DEFAULT_SETTINGS.categories)
  const [gstSettings, setGstSettings] = useState(DEFAULT_SETTINGS)
  const [gstState, setGstState] = useState('loading') // loading | ok | off (gst.sql not run / no access)
  const gstLoaded = useRef(null) // the saved row, to know if anything changed
  useEffect(() => {
    let alive = true
    ;(async () => {
      const [s, c] = await Promise.all([
        supabase.from('gst_settings').select('*').eq('id', 1).maybeSingle(),
        product ? supabase.from('product_costs').select('*').eq('product_id', product.id).maybeSingle() : Promise.resolve({ data: null }),
      ])
      if (!alive) return
      if (s.error || c.error) { setGstState('off'); return }
      if (s.data) { setGstSettings({ ...DEFAULT_SETTINGS, ...s.data }); setGstCats({ ...DEFAULT_SETTINGS.categories, ...(s.data.categories || {}) }) }
      const row = c.data
      gstLoaded.current = row
      setGst({ hsn: row?.hsn || '', rate: row?.gst_rate ?? '', purchase: row?.purchase_price ?? '' })
      setGstState('ok')
    })()
    return () => { alive = false }
  }, [product])
  const setG = (key, value) => setGst((prev) => ({ ...prev, [key]: value }))

  const set = (key, value) => setF((prev) => ({ ...prev, [key]: value }))

  const brandList = useMemo(() => [...new Set([...BRANDS.map((b) => b.name), ...products.map((p) => p.brand)])].filter(Boolean).sort(), [products])
  const typeList = useMemo(() => [...new Set(products.filter((p) => p.category === f.category).map((p) => p.type))].filter(Boolean).sort(), [products, f.category])

  const price = Number(f.price) || 0
  const mrp = Number(f.mrp) || price
  const off = mrp > price && price > 0 ? Math.round((1 - price / mrp) * 100) : 0

  /* ----- tags ----- */
  const toggleTag = (t) => set('tags', f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t])

  /* ----- variant options ----- */
  function addOption() {
    const parts = optionInput.split(',').map((s) => s.trim()).filter(Boolean)
    if (!parts.length) return
    set('variantOptions', [...f.variantOptions, ...parts.filter((p) => !f.variantOptions.includes(p))])
    setOptionInput('')
  }

  /* ----- images ----- */
  function moveImage(i, dir) {
    const imgs = [...f.images]
    const j = i + dir
    if (j < 0 || j >= imgs.length) return
    ;[imgs[i], imgs[j]] = [imgs[j], imgs[i]]
    set('images', imgs)
  }

  function addImageUrl() {
    const url = imageUrl.trim()
    if (!/^https?:\/\//i.test(url)) return setError('Image link must start with http:// or https://')
    if (f.images.length >= MAX_PHOTOS) return setError(`A product can have up to ${MAX_PHOTOS} photos. Remove one to add another.`)
    setError('')
    set('images', [...f.images, url])
    setImageUrl('')
  }

  async function uploadFiles(fileList) {
    const all = [...fileList]
    if (!all.length) return
    setError('')
    const problems = []
    const room = MAX_PHOTOS - f.images.length
    const files = all.slice(0, Math.max(room, 0))
    if (files.length < all.length) {
      problems.push(room > 0
        ? `A product can have up to ${MAX_PHOTOS} photos, so only the first ${room} of the ${all.length} chosen were added.`
        : `A product can have up to ${MAX_PHOTOS} photos. Remove one to add another.`)
    }
    const added = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const problem = photoProblem(file)
      if (problem) { problems.push(problem); continue }
      setUploading(`Uploading photo ${i + 1} of ${files.length}…`)
      const { blob, type, ext } = await shrinkImage(file)
      const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { cacheControl: '31536000', contentType: type })
      if (error) { problems.push(`Upload failed for "${file.name}": ${error.message}`); continue }
      added.push(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl)
    }
    setUploading('')
    if (problems.length) setError(problems.join(' '))
    if (added.length) setF((prev) => ({ ...prev, images: [...prev.images, ...added] }))
    if (fileRef.current) fileRef.current.value = ''
  }

  async function uploadCutout(file) {
    if (cutRef.current) cutRef.current.value = ''
    if (!file) return
    if (!/^image\/(png|webp)$/.test(file.type)) return setError('The background-free photo must be a PNG or WebP file (JPG files cannot be transparent).')
    if (file.size > MAX_UPLOAD_BYTES) return setError(`The background-free photo is ${fileMB(file.size)}. Please use a file up to ${MAX_UPLOAD_MB} MB.`)
    setError('')
    setUploading('Uploading background-free photo…')
    const { blob, type, ext } = await shrinkImage(file, { keepAlpha: true })
    const path = `cutouts/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { cacheControl: '31536000', contentType: type })
    setUploading('')
    if (error) return setError('Upload failed: ' + error.message)
    set('cutout', supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl)
  }

  /* ----- specs ----- */
  const setSpec = (i, key, value) => set('specs', f.specs.map((s, j) => (j === i ? { ...s, [key]: value } : s)))

  /* ----- build + save ----- */
  function buildRow() {
    const specs = {}
    for (const s of f.specs) if (s.key.trim() && s.value.trim()) specs[s.key.trim()] = s.value.trim()
    return {
      name: f.name.trim(),
      brand: f.brand.trim(),
      category: f.category,
      type: f.type.trim(),
      price,
      mrp,
      stock: f.stock === '' ? null : Math.max(0, Math.floor(Number(f.stock))),
      offer: f.offer.trim() || null,
      tags: f.condition === 'new' ? [...f.tags, BRAND_NEW_TAG] : f.tags, // condition is stored as the 'brand-new' tag
      images: f.images,
      cutout: f.cutout || null,
      variant: f.hasVariant && f.variantOptions.length ? { label: f.variantLabel.trim() || 'Size', options: f.variantOptions } : null,
      description: f.description.trim(),
      features: f.features.split('\n').map((s) => s.trim()).filter(Boolean),
      specs,
    }
  }

  function validate(row) {
    if (!row.name) return 'Please enter the product name.'
    if (!f.condition) return 'Please choose Brand New or Pre-Owned (at the top of the form).'
    if (!row.brand) return 'Please enter the brand.'
    if (!row.type) return 'Please enter the product type (e.g. Road Bike, Helmet).'
    if (!(row.price > 0)) return 'Please enter a selling price greater than 0.'
    if (row.mrp < row.price) return 'MRP cannot be lower than the selling price.'
    if (!row.images.length) return 'Please add at least one photo.'
    if (f.hasVariant && !f.variantOptions.length) return `Add at least one ${f.variantLabel || 'option'}, or untick "This product has options".`
    if (f.stock !== '' && !(Number(f.stock) >= 0)) return 'Stock must be a number (0 or more).'
    return ''
  }

  async function save(e) {
    e.preventDefault()
    const row = buildRow()
    const gstRate = String(gst.rate).trim()
    const gstBad = (gstRate !== '' && !(Number(gstRate) >= 0 && Number(gstRate) <= 40)) ||
      (String(gst.purchase).trim() !== '' && !(Number(gst.purchase) >= 0))
    const problem = validate(row) || (gstBad ? 'GST: the rate must be between 0 and 40, and "Bought for" must be a number.' : '')
    if (problem) { setError(problem); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    setSaving(true)
    setError('')

    let result
    if (isNew) {
      const taken = new Set(products.map((p) => p.slug))
      let slug = slugify(row.name) || 'product'
      for (let n = 2; taken.has(slug); n++) slug = `${slugify(row.name)}-${n}`
      const id = Math.max(0, ...products.map((p) => Number(p.id) || 0)) + 1
      result = await supabase.from('products').insert({ ...row, id, slug, reviews: [] }).select('id')
    } else {
      result = await supabase.from('products').update(row).eq('id', product.id).select('id')
    }

    if (result.error) { setSaving(false); setError('Could not save: ' + result.error.message); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    if (!result.data?.length) { setSaving(false); setError('Could not save: no permission. Please log out and log in again.'); return }
    const gstNote = await saveGst(result.data[0].id)
    setSaving(false)
    onSaved((isNew ? `"${row.name}" added to the website.` : `"${row.name}" updated.`) + gstNote)
  }

  // Saves HSN / GST rate / purchase price for the product (only if something was entered or changed).
  async function saveGst(id) {
    if (gstState !== 'ok') return ''
    const num = (v) => (String(v).trim() === '' ? null : Number(v))
    const next = { hsn: gst.hsn.trim() || null, gst_rate: num(gst.rate), purchase_price: f.condition === 'used' ? num(gst.purchase) : null }
    const old = gstLoaded.current
    const same = old
      ? (old.hsn || null) === next.hsn && num(old.gst_rate ?? '') === next.gst_rate && num(old.purchase_price ?? '') === next.purchase_price
      : next.hsn == null && next.gst_rate == null && next.purchase_price == null
    if (same) return ''
    const { error } = await supabase.from('product_costs').upsert({ product_id: id, ...next, updated_at: new Date().toISOString() })
    return error ? ` GST details were not saved: ${error.message}` : ''
  }

  // Live preview card
  const preview = normalizeProduct({ ...buildRow(), id: product?.id || 0, slug: product?.slug || 'preview', reviews: product?.reviews || [], name: f.name || 'Product name' })

  return (
    <form
      className="adm-form"
      onSubmit={save}
      // Pressing Enter in a text box shouldn't save the whole form by accident.
      onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') e.preventDefault() }}
    >
      <div className="adm-head">
        <div>
          <button type="button" className="adm-link" onClick={onCancel}>← Back to products</button>
          <h1>{isNew ? 'Add a new product' : 'Edit product'}</h1>
        </div>
      </div>

      {error && <p className="adm-error">{error}</p>}

      <div className="adm-form-grid">
        <div className="adm-form-main">
          {/* Condition */}
          <section className="adm-card adm-section">
            <h2>Condition *</h2>
            <div className="adm-cond" role="radiogroup" aria-label="Condition">
              {CONDITION_OPTIONS.map((o) => (
                <label key={o.value} className={'adm-cond-opt' + (f.condition === o.value ? ' active' : '')}>
                  <input type="radio" name="condition" value={o.value} checked={f.condition === o.value} onChange={() => setF((prev) => ({ ...prev, condition: o.value, stock: isNew && o.value === 'used' && prev.stock === '' ? '1' : prev.stock }))} />
                  <strong>{o.label}</strong>
                  <small>{o.hint}</small>
                </label>
              ))}
            </div>
          </section>

          {/* Basic info */}
          <section className="adm-card adm-section">
            <h2>Basic details</h2>
            <label className="adm-field">
              <span>Product name *</span>
              <input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Premium Road Bicycle" />
            </label>
            <div className="adm-row">
              <label className="adm-field">
                <span>Category *</span>
                <select value={f.category} onChange={(e) => set('category', e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </label>
              <label className="adm-field">
                <span>Type *</span>
                <input list="adm-types" value={f.type} onChange={(e) => set('type', e.target.value)} placeholder="e.g. Road Bike, Helmet" />
                <datalist id="adm-types">{typeList.map((t) => <option key={t} value={t} />)}</datalist>
              </label>
            </div>
            <label className="adm-field">
              <span>Brand *</span>
              <input list="adm-brands" value={f.brand} onChange={(e) => set('brand', e.target.value)} placeholder="e.g. Trek" />
              <datalist id="adm-brands">{brandList.map((b) => <option key={b} value={b} />)}</datalist>
            </label>
          </section>

          {/* Price */}
          <section className="adm-card adm-section">
            <h2>Price, offer &amp; stock</h2>
            <div className="adm-row">
              <label className="adm-field">
                <span>Selling price (₹) *</span>
                <input type="number" min="0" inputMode="numeric" value={f.price} onChange={(e) => set('price', e.target.value)} placeholder="45999" />
              </label>
              <label className="adm-field">
                <span>MRP (₹) <small>original price, before discount</small></span>
                <input type="number" min="0" inputMode="numeric" value={f.mrp} onChange={(e) => set('mrp', e.target.value)} placeholder="52999" />
              </label>
            </div>
            <p className="adm-hint">
              {off > 0
                ? <>Customers will see <strong>{off}% off</strong> — save {formatPrice(mrp - price)}. This product will also appear on the Sale page.</>
                : 'To show a discount, enter an MRP higher than the selling price.'}
            </p>
            <div className="adm-row">
              <label className="adm-field">
                <span>Offer text <small>optional</small></span>
                <input value={f.offer} onChange={(e) => set('offer', e.target.value)} placeholder="e.g. Free helmet with this bike" />
              </label>
              <label className="adm-field">
                <span>Stock <small>optional</small></span>
                <input type="number" min="0" inputMode="numeric" value={f.stock} onChange={(e) => set('stock', e.target.value)} placeholder="e.g. 10" />
              </label>
            </div>
            <p className="adm-hint">Each order takes items out of stock; cancelling the order puts them back. At 0 the website shows “Sold out”. Between 1 and 5 it shows “Only N left in stock”. Leave empty to not count stock. Pre-owned pieces: keep 1.</p>
          </section>

          {/* GST */}
          <GstSection f={f} gst={gst} setG={setG} cat={gstCats[f.category] || {}} settings={gstSettings} state={gstState} />

          {/* Photos */}
          <section className="adm-card adm-section">
            <h2>Photos *</h2>
            <p className="adm-hint">The <strong>1st photo</strong> is the main photo. The <strong>2nd photo</strong> shows when a customer hovers over the product — use a different angle. Up to {MAX_PHOTOS} photos ({f.images.length} added), each up to {MAX_UPLOAD_MB} MB; big photos are made lighter automatically.</p>
            {f.images.length > 0 && (
              <div className="adm-images">
                {f.images.map((src, i) => (
                  <div className="adm-image" key={src + i}>
                    <img src={src} alt={`Photo ${i + 1}`} />
                    <span className="adm-image-no">{i === 0 ? 'Main' : i === 1 ? 'Hover' : i + 1}</span>
                    <div className="adm-image-actions">
                      <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} aria-label="Move left"><ChevronLeftIcon size={15} /></button>
                      <button type="button" onClick={() => set('images', f.images.filter((_, j) => j !== i))} aria-label="Remove"><CloseIcon size={15} /></button>
                      <button type="button" onClick={() => moveImage(i, 1)} disabled={i === f.images.length - 1} aria-label="Move right"><ChevronRightIcon size={15} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="adm-upload-row">
              <button type="button" className="adm-btn adm-btn-dark" onClick={() => fileRef.current?.click()} disabled={Boolean(uploading) || f.images.length >= MAX_PHOTOS}>
                <UploadIcon size={16} /> {uploading || 'Upload photos'}
              </button>
              <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => uploadFiles(e.target.files)} />
              <span className="adm-muted">or</span>
              <div className="adm-inline">
                <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Paste an image link (https://…)"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addImageUrl() } }} />
                <button type="button" className="adm-btn adm-btn-ghost" onClick={addImageUrl}>Add</button>
              </div>
            </div>
          </section>

          {/* Background-free photo */}
          <section className="adm-card adm-section">
            <h2>Background-free photo <small className="adm-muted">optional</small></h2>
            <p className="adm-hint">
              Shown on product cards across the website. When a customer hovers, the normal photo appears.
              Upload a <strong>PNG</strong> with a transparent background — you can make one free with remove.bg, Canva or the Photoroom app.
            </p>
            <div className="adm-cutout-row">
              {f.cutout ? (
                <div className="adm-cutout">
                  <img src={f.cutout} alt="Background-free photo" />
                  <button type="button" onClick={() => set('cutout', '')} aria-label="Remove background-free photo"><CloseIcon size={15} /></button>
                </div>
              ) : (
                <div className="adm-cutout adm-cutout-empty">No background-free photo — the normal photo is used.</div>
              )}
              <button type="button" className="adm-btn adm-btn-ghost" onClick={() => cutRef.current?.click()} disabled={Boolean(uploading)}>
                <UploadIcon size={16} /> {f.cutout ? 'Replace' : 'Upload PNG'}
              </button>
              <input ref={cutRef} type="file" accept="image/png,image/webp" hidden onChange={(e) => uploadCutout(e.target.files[0])} />
            </div>
          </section>

          {/* Variant */}
          <section className="adm-card adm-section">
            <h2>Options (frame size, size, colour…)</h2>
            <label className="adm-check">
              <input type="checkbox" checked={f.hasVariant} onChange={(e) => set('hasVariant', e.target.checked)} />
              This product has options the customer must choose
            </label>
            {f.hasVariant && (
              <>
                <label className="adm-field">
                  <span>Option name</span>
                  <input list="adm-variant-labels" value={f.variantLabel} onChange={(e) => set('variantLabel', e.target.value)} />
                  <datalist id="adm-variant-labels">{VARIANT_LABELS.map((l) => <option key={l} value={l} />)}</datalist>
                </label>
                <div className="adm-field">
                  <span>Choices <small>type one and press Enter — or several separated by commas</small></span>
                  <div className="adm-inline">
                    <input value={optionInput} onChange={(e) => setOptionInput(e.target.value)} placeholder='e.g. S (50cm), M (54cm), L (58cm)'
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addOption() } }} />
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={addOption}><PlusIcon size={15} /> Add</button>
                  </div>
                </div>
                {f.variantOptions.length > 0 && (
                  <div className="adm-chips">
                    {f.variantOptions.map((o) => (
                      <span key={o} className="adm-chip">
                        {o}
                        <button type="button" onClick={() => set('variantOptions', f.variantOptions.filter((x) => x !== o))} aria-label={`Remove ${o}`}><CloseIcon size={13} /></button>
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          {/* Description */}
          <section className="adm-card adm-section">
            <h2>Description &amp; features</h2>
            <label className="adm-field">
              <span>Description</span>
              <textarea rows={5} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="A short paragraph about the product." />
            </label>
            <label className="adm-field">
              <span>Key features <small>one per line</small></span>
              <textarea rows={5} value={f.features} onChange={(e) => set('features', e.target.value)} placeholder={'Alpha aluminium frame\nFull carbon fork\nShimano 105 groupset'} />
            </label>
          </section>

          {/* Specs */}
          <section className="adm-card adm-section">
            <h2>Specifications</h2>
            <p className="adm-hint">Shown in the “Specifications” tab — e.g. Frame → Aluminium, Weight → 9.5 kg.</p>
            {f.specs.map((s, i) => (
              <div className="adm-spec" key={i}>
                <input value={s.key} onChange={(e) => setSpec(i, 'key', e.target.value)} placeholder="Name (e.g. Frame)" />
                <input value={s.value} onChange={(e) => setSpec(i, 'value', e.target.value)} placeholder="Value (e.g. Aluminium)" />
                <button type="button" className="adm-icon-btn" onClick={() => set('specs', f.specs.filter((_, j) => j !== i))} aria-label="Remove row"><CloseIcon size={15} /></button>
              </div>
            ))}
            <button type="button" className="adm-btn adm-btn-ghost" onClick={() => set('specs', [...f.specs, { key: '', value: '' }])}><PlusIcon size={15} /> Add specification</button>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="adm-form-side">
          <section className="adm-card adm-section">
            <h2>Show in sections</h2>
            {TAGS.map((t) => (
              <label key={t.value} className="adm-check">
                <input type="checkbox" checked={f.tags.includes(t.value)} onChange={() => toggleTag(t.value)} />
                <span>{t.label}<small>{t.hint}</small></span>
              </label>
            ))}
          </section>

          <section className="adm-card adm-section adm-preview">
            <h2>Preview</h2>
            {preview.images.length ? (
              <div className="adm-preview-card"><ProductCard product={preview} /></div>
            ) : (
              <p className="adm-hint">Add a photo to see how the product card will look.</p>
            )}
          </section>

          <div className="adm-save">
            <button className="adm-btn adm-btn-accent adm-full" disabled={saving || Boolean(uploading)}>
              {saving ? 'Saving…' : isNew ? 'Add product' : 'Save changes'}
            </button>
            <button type="button" className="adm-btn adm-btn-ghost adm-full" onClick={onCancel}>Cancel</button>
          </div>
        </aside>
      </div>
    </form>
  )
}

const GST_RATES = [0, 5, 12, 18, 28, 40]
const rs = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// "GST" box in the product form: HSN, rate % (empty = category's) and, for pre-owned, the purchase price.
function GstSection({ f, gst, setG, cat, settings, state }) {
  const n = (v) => (String(v).trim() === '' || Number.isNaN(Number(v)) ? null : Number(v))
  const used = f.condition === 'used'
  const rate = n(gst.rate) ?? n(cat.rate)
  const price = n(f.price)
  const badRate = n(gst.rate) != null && (n(gst.rate) < 0 || n(gst.rate) > 40)
  const t = price != null && rate != null && !badRate
    ? lineTax({ value: price, qty: 1, rate, used, purchase: used ? n(gst.purchase) : null, settings: { ...settings, scheme: 'regular' } })
    : null
  const catName = CATEGORIES.find((c) => c.slug === f.category)?.name || 'category'
  if (state === 'off') {
    return (
      <section className="adm-card adm-section">
        <h2>GST</h2>
        <p className="adm-hint">To set the GST rate here, run <code>supabase/gst.sql</code> in Supabase → SQL Editor once (owner only).</p>
      </section>
    )
  }
  return (
    <section className="adm-card adm-section">
      <h2>GST <small className="adm-muted">only you see this</small></h2>
      <div className="adm-row">
        <label className="adm-field">
          <span>GST rate % <small>empty = {catName} rate{cat.rate != null ? ` (${cat.rate}%)` : ''}</small></span>
          <input list="gst-rates" inputMode="decimal" value={gst.rate} onChange={(e) => setG('rate', e.target.value)}
            placeholder={cat.rate != null ? `${cat.rate}` : 'e.g. 5'} disabled={state === 'loading'} />
          <datalist id="gst-rates">{GST_RATES.map((r) => <option key={r} value={r}>{r}%</option>)}</datalist>
        </label>
        <label className="adm-field">
          <span>HSN code <small>empty = {catName}{cat.hsn ? ` (${cat.hsn})` : ''}</small></span>
          <input value={gst.hsn} onChange={(e) => setG('hsn', e.target.value)} maxLength={8} placeholder={cat.hsn || 'e.g. 8712'} disabled={state === 'loading'} />
        </label>
        {used && (
          <label className="adm-field">
            <span>Bought for (₹) <small>for GST on profit</small></span>
            <input type="number" min="0" inputMode="numeric" value={gst.purchase} onChange={(e) => setG('purchase', e.target.value)} placeholder="e.g. 18000" disabled={state === 'loading'} />
          </label>
        )}
      </div>
      <div className="adm-rate-chips" role="group" aria-label="Quick GST rate">
        {GST_RATES.map((r) => (
          <button key={r} type="button" className={n(gst.rate) === r ? 'active' : ''} onClick={() => setG('rate', n(gst.rate) === r ? '' : String(r))}>{r}%</button>
        ))}
      </div>
      <p className="adm-hint">
        {badRate ? <span className="gst-bad">GST rate must be between 0 and 40.</span>
          : t ? (
            <>
              Price {formatPrice(price)} includes <strong>GST {rs(t.tax)}</strong> (CGST {rs(t.tax / 2)} + SGST {rs(t.tax / 2)}) at {rate}%
              {t.basis === 'margin' ? <> on the profit of {formatPrice(t.margin)} (margin scheme)</> : t.basis === 'nocost' ? <> — enter “Bought for” to pay GST only on the profit</> : null}.
            </>
          ) : 'Enter the selling price to see the GST inside it.'}
        {' '}Customers never see the purchase price. The GST page uses these numbers.
      </p>
    </section>
  )
}

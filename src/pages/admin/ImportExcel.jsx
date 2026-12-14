import { useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { CATEGORIES, conditionLabel, formatPrice } from '../../data/products'
import { UploadIcon } from '../../components/Icons'
import { downloadTemplate, parseExcel } from './excel'

const slugify = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

const CONDITIONS = [
  { value: 'new', label: 'Brand New', hint: 'Every product in the file is added as Brand New.' },
  { value: 'used', label: 'Pre-Owned', hint: 'Every product in the file is added as Pre-Owned.' },
]

// Bulk-add products from an Excel (.xlsx) file.
// `condition` ('new' | 'used') is the import chosen from the products list.
export default function ImportExcel({ products, condition: initialCondition = 'used', onCancel, onDone }) {
  const [condition, setCondition] = useState(initialCondition)
  const lastFile = useRef(null) // re-read when the condition is changed after uploading
  const [rows, setRows] = useState(null) // parsed rows, null = no file yet
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [skipped, setSkipped] = useState(() => new Set()) // Excel row numbers the admin unticked
  const fileRef = useRef(null)

  const ready = rows?.filter((r) => !r.errors.length) || []
  const toAdd = ready.filter((r) => !skipped.has(r.line))
  const allTicked = ready.length > 0 && toAdd.length === ready.length

  function toggleRow(line) {
    setSkipped((prev) => {
      const next = new Set(prev)
      if (next.has(line)) next.delete(line)
      else next.add(line)
      return next
    })
  }

  const toggleAll = () => setSkipped(allTicked ? new Set(ready.map((r) => r.line)) : new Set())
  const bad = rows?.filter((r) => r.errors.length) || []

  async function onTemplate() {
    setBusy('Preparing template…')
    try {
      await downloadTemplate()
    } catch (e) {
      setError('Could not create the template: ' + e.message)
    }
    setBusy('')
  }

  async function onFile(file, cond = condition) {
    if (!file) return
    lastFile.current = file
    setError('')
    setRows(null)
    setSkipped(new Set())
    if (!/\.xlsx$/i.test(file.name)) {
      setError('Please choose an Excel file ending in .xlsx (in Excel: File → Save As → Excel Workbook).')
      return
    }
    setBusy('Reading file…')
    try {
      const parsed = await parseExcel(file, products, cond)
      if (!parsed.length) setError('No products found in the file. Fill your products in the "Products" sheet, one per row.')
      setRows(parsed)
      setFileName(file.name)
    } catch (e) {
      setError('Could not read the file: ' + e.message)
    }
    setBusy('')
    if (fileRef.current) fileRef.current.value = ''
  }

  async function runImport() {
    if (!toAdd.length) return
    setBusy(`Adding ${toAdd.length} products…`)
    setError('')

    let nextId = Math.max(0, ...products.map((p) => Number(p.id) || 0)) + 1
    const taken = new Set(products.map((p) => p.slug))
    const records = toAdd.map(({ product }) => {
      const base = slugify(product.name) || 'product'
      let slug = base
      for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
      taken.add(slug)
      return { ...product, id: nextId++, slug, reviews: [] }
    })

    let added = 0
    for (let i = 0; i < records.length; i += 50) {
      const chunk = records.slice(i, i + 50)
      const { data, error } = await supabase.from('products').insert(chunk).select('id')
      if (error) {
        setBusy('')
        setError(`Stopped after ${added} products: ${error.message}`)
        if (added) onDone(`${added} products added, but some failed: ${error.message}`)
        return
      }
      added += data?.length || 0
    }
    setBusy('')
    onDone(`${added} product${added === 1 ? '' : 's'} added from Excel.`)
  }

  return (
    <div className="adm-form">
      <div className="adm-head">
        <div>
          <button type="button" className="adm-link" onClick={onCancel}>← Back to products</button>
          <h1>Import {condition === 'new' ? 'Brand New' : 'Pre-Owned'} products from Excel</h1>
        </div>
      </div>

      {error && <p className="adm-error">{error}</p>}

      <section className="adm-card adm-section adm-import-cond">
        <h2>These products are</h2>
        <div className="adm-cond" role="radiogroup" aria-label="Condition">
          {CONDITIONS.map((o) => (
            <label key={o.value} className={'adm-cond-opt' + (condition === o.value ? ' active' : '')}>
              <input type="radio" name="import-condition" value={o.value} checked={condition === o.value} disabled={Boolean(busy)}
                onChange={() => { setCondition(o.value); if (lastFile.current) onFile(lastFile.current, o.value) }} />
              <strong>{o.label}</strong>
              <small>{o.hint}</small>
            </label>
          ))}
        </div>
      </section>

      <div className="adm-steps">
        <section className="adm-card adm-section adm-step">
          <span className="adm-step-no">1</span>
          <div>
            <h2>Download the template</h2>
            <p className="adm-hint">An Excel file with the right columns. The <strong>Example</strong> sheet shows two filled rows and the <strong>Help</strong> sheet explains every column.</p>
            <button type="button" className="adm-btn adm-btn-ghost" onClick={onTemplate} disabled={Boolean(busy)}>Download template (.xlsx)</button>
          </div>
        </section>

        <section className="adm-card adm-section adm-step">
          <span className="adm-step-no">2</span>
          <div>
            <h2>Fill it in Excel</h2>
            <p className="adm-hint">One product per row in the <strong>Products</strong> sheet. Photos must be links (https://…). Save the file.</p>
          </div>
        </section>

        <section className="adm-card adm-section adm-step">
          <span className="adm-step-no">3</span>
          <div>
            <h2>Upload the file</h2>
            <p className="adm-hint">Nothing is added yet — you will see a preview first. All products will be added as <strong>{condition === 'new' ? 'Brand New' : 'Pre-Owned'}</strong>.</p>
            <button type="button" className="adm-btn adm-btn-dark" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)}>
              <UploadIcon size={16} /> {busy && !rows ? busy : 'Choose Excel file'}
            </button>
            <input ref={fileRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={(e) => onFile(e.target.files[0])} />
          </div>
        </section>
      </div>

      {rows && rows.length > 0 && (
        <section className="adm-card adm-table-card adm-import-preview">
          <div className="adm-import-summary">
            <div>
              <strong>{fileName}</strong>
              <p className="adm-muted">
                <span className="adm-ok">{toAdd.length} of {ready.length} ready selected</span>
                {bad.length > 0 && <> · <span className="adm-bad">{bad.length} with problems (will be skipped)</span></>}
              </p>
            </div>
            <button type="button" className="adm-btn adm-btn-accent" onClick={runImport} disabled={!toAdd.length || Boolean(busy)}>
              {busy && rows ? busy : `Add ${toAdd.length} product${toAdd.length === 1 ? '' : 's'}`}
            </button>
          </div>
          <p className="adm-hint adm-import-tip">Untick any product you don't want to add — only ticked products will be added.</p>
          {bad.length > 0 && (
            <p className="adm-hint adm-import-tip">Fix the rows marked in red in Excel, save, and upload the file again. Rows already added will show “already exists”.</p>
          )}

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th className="adm-col-check">
                    <input type="checkbox" checked={allTicked} onChange={toggleAll} disabled={!ready.length}
                      aria-label="Select all ready products" title="Select all ready products" />
                  </th>
                  <th>Row</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Condition</th>
                  <th>Price</th>
                  <th>Photos</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ line, product: p, errors }) => (
                  <tr key={line} className={errors.length ? 'adm-row-bad' : skipped.has(line) ? 'adm-row-skipped' : ''}>
                    <td className="adm-col-check">
                      <input type="checkbox" checked={!errors.length && !skipped.has(line)} disabled={errors.length > 0}
                        onChange={() => toggleRow(line)} aria-label={`Add ${p.name || 'row ' + line}`} />
                    </td>
                    <td className="adm-muted">{line}</td>
                    <td>
                      <div className="adm-prod">
                        {p.images[0] ? <img src={p.images[0]} alt="" /> : <span className="adm-noimg" />}
                        <div>
                          <strong>{p.name || '—'}</strong>
                          <span className="adm-muted">{[p.brand, p.type].filter(Boolean).join(' · ')}</span>
                        </div>
                      </div>
                    </td>
                    <td>{CATEGORIES.find((c) => c.slug === p.category)?.name || '—'}</td>
                    <td>{conditionLabel(p)}</td>
                    <td>
                      {p.price > 0 ? formatPrice(p.price) : '—'}
                      {p.mrp > p.price && <s className="adm-muted"> {formatPrice(p.mrp)}</s>}
                    </td>
                    <td>{p.images.length}</td>
                    <td className="adm-status">
                      {errors.length ? (
                        <ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
                      ) : (
                        skipped.has(line) ? <span className="adm-muted">Will not be added</span> : <span className="adm-ok">✓ Ready</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

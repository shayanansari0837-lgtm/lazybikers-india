import { useEffect } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import NotFound from '../components/NotFound'
import { ChatIcon, MailIcon, PhoneIcon, PinIcon, ReturnIcon, ShieldIcon, ToolIcon, TruckIcon } from '../components/Icons'
import { CATEGORIES, formatPrice } from '../data/products'
import { BUSINESS as B, POLICY as P } from '../data/business'
import './InfoPages.css'

function useTitle(title) {
  useEffect(() => {
    document.title = `${title} | Lazy Bikers India`
  }, [title])
}

const phoneLink = (n) => `tel:+91${n}`
const waLink = (n) => `https://wa.me/91${n}`
const pretty = (n) => `+91 ${n.slice(0, 5)} ${n.slice(5)}`

// Ways to reach us, used on several pages. Only filled-in details are shown.
function ContactLine() {
  return (
    <>
      {B.phone && <>call <a href={phoneLink(B.phone)}>{pretty(B.phone)}</a>, </>}
      {B.whatsapp && <>WhatsApp <a href={waLink(B.whatsapp)} target="_blank" rel="noreferrer">{pretty(B.whatsapp)}</a>, </>}
      {(B.phone || B.whatsapp) ? 'or ' : ''}email <a href={`mailto:${B.email}`}>{B.email}</a>
    </>
  )
}

/* ---------------- About ---------------- */

export function About() {
  useTitle('About Us')
  return (
    <div className="info">
      <nav className="breadcrumb"><Link to="/">Home</Link> / <span>About Us</span></nav>

      <section className="info-hero">
        <p className="eyebrow-dark">About us</p>
        <h1>Made for people who love to ride.</h1>
        <p className="info-lead">
          {B.name} brings together bicycles, components and cycling accessories in one place, so whether you are buying
          your first cycle or upgrading your race setup, you can find the right gear and get honest advice before you buy.
        </p>
      </section>

      <section className="info-cards">
        <div><ToolIcon size={26} /><h3>Help choosing</h3><p>Not sure about frame size or which part fits your bike? Ask us before you order and we will guide you.</p></div>
        <div><ShieldIcon size={26} /><h3>Every order confirmed</h3><p>Our team personally confirms each order with you by phone before it is packed.</p></div>
        <div><TruckIcon size={26} /><h3>Delivered across India</h3><p>Free shipping on orders above {formatPrice(P.freeShipAbove)}. Most orders arrive in {P.deliveryDays}.</p></div>
        <div><ReturnIcon size={26} /><h3>{P.returnDays}-day returns</h3><p>Changed your mind or got the wrong size? Return or exchange within {P.returnDays} days of delivery.</p></div>
      </section>

      <section className="info-split">
        <div>
          <h2>What we sell</h2>
          <p>From complete bicycles to the smallest spare part, our range covers:</p>
          <ul className="info-links">
            {CATEGORIES.map((c) => <li key={c.slug}><Link to={`/collections/${c.slug}`}>{c.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2>Talk to us</h2>
          <p>Questions about a product, sizing or an order? We are happy to help: <ContactLine />.</p>
          <Link to="/contact" className="btn-dark">Contact us</Link>
        </div>
      </section>
    </div>
  )
}

/* ---------------- Contact ---------------- */

export function Contact() {
  useTitle('Contact Us')
  return (
    <div className="info">
      <nav className="breadcrumb"><Link to="/">Home</Link> / <span>Contact Us</span></nav>

      <section className="info-hero">
        <p className="eyebrow-dark">Contact us</p>
        <h1>We're here to help.</h1>
        <p className="info-lead">Questions about a product, sizing, delivery or an order you placed? Reach us any of these ways.</p>
      </section>

      <section className="info-contact">
        {B.whatsapp && (
          <a className="info-contact-card" href={waLink(B.whatsapp)} target="_blank" rel="noreferrer">
            <ChatIcon size={26} /><h3>WhatsApp</h3><p>{pretty(B.whatsapp)}</p><span>Chat with us →</span>
          </a>
        )}
        {B.phone && (
          <a className="info-contact-card" href={phoneLink(B.phone)}>
            <PhoneIcon size={26} /><h3>Call us</h3><p>{pretty(B.phone)}</p>{B.hours && <span>{B.hours}</span>}
          </a>
        )}
        <div className="info-contact-card">
          <MailIcon size={26} /><h3>Email</h3>
          <p><a href={`mailto:${B.email}`}>{B.email}</a></p>
          {B.email2 && <p><a href={`mailto:${B.email2}`}>{B.email2}</a></p>}
          <span>We reply within 1 business day</span>
        </div>
        {B.address && (
          <a className="info-contact-card" href={B.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(B.address)}`} target="_blank" rel="noreferrer">
            <PinIcon size={26} /><h3>Visit / address</h3><p>{B.address}</p><span>Open in Google Maps →</span>
          </a>
        )}
      </section>

      <section className="info-split">
        <div>
          <h2>About an order?</h2>
          <p>Please keep your <strong>order number</strong> (it starts with <strong>LB-</strong>) ready, and use the phone number you ordered with. It helps us find your order quickly.</p>
        </div>
        <div>
          <h2>Quick answers</h2>
          <ul className="info-links">
            <li><Link to="/track-order">Track your order</Link></li>
            <li><Link to="/policies/shipping">Delivery times and charges</Link></li>
            <li><Link to="/policies/returns">Returns, refunds and cancellation</Link></li>
            <li><Link to="/policies/privacy">How we use your details</Link></li>
            <li><Link to="/policies/terms">Terms &amp; conditions</Link></li>
          </ul>
        </div>
      </section>

      <p className="info-business">
        {B.name}{B.address ? ` · ${B.address}` : ` · ${B.city}`}{B.gstin && ` · GSTIN ${B.gstin}`}
      </p>
    </div>
  )
}

/* ---------------- Policies ---------------- */

const POLICIES = {
  shipping: { title: 'Shipping Policy', Body: Shipping },
  returns: { title: 'Returns, Refunds & Cancellation', Body: Returns },
  privacy: { title: 'Privacy Policy', Body: Privacy },
  terms: { title: 'Terms & Conditions', Body: Terms },
}

export function Policy() {
  const { slug } = useParams()
  const page = POLICIES[slug]
  useTitle(page ? page.title : 'Page not found')
  if (!page) return <NotFound />
  const { title, Body } = page

  return (
    <div className="info">
      <nav className="breadcrumb"><Link to="/">Home</Link> / <span>{title}</span></nav>
      <div className="policy">
        <aside className="policy-nav">
          <p>Policies</p>
          {Object.entries(POLICIES).map(([s, p]) => <NavLink key={s} to={`/policies/${s}`}>{p.title}</NavLink>)}
          <NavLink to="/contact">Contact us</NavLink>
        </aside>
        <article className="policy-body">
          <h1>{title}</h1>
          <p className="policy-updated">Last updated: {P.updated}</p>
          <Body />
          <h2>Questions?</h2>
          <p>If anything here is unclear, <ContactLine />. We are happy to help.</p>
        </article>
      </div>
    </div>
  )
}

function Shipping() {
  return (
    <>
      <p>We deliver across India. This page explains how long delivery takes and what it costs.</p>
      <h2>Delivery charges</h2>
      <ul>
        <li><strong>Free delivery</strong> on orders of {formatPrice(P.freeShipAbove)} or more.</li>
        <li>Orders below {formatPrice(P.freeShipAbove)} have a delivery charge of <strong>{formatPrice(P.shippingFee)}</strong>, shown at checkout before you place the order.</li>
      </ul>
      <h2>How long it takes</h2>
      <ul>
        <li>After you place an order, our team calls you to confirm it.</li>
        <li>Confirmed orders are packed and dispatched within <strong>{P.dispatchDays}</strong>.</li>
        <li>Most orders are delivered within <strong>{P.deliveryDays}</strong> of dispatch. Remote areas and the North-East may take a few days more.</li>
        <li>Delays can happen during holidays, bad weather or courier disruptions. We will keep you informed.</li>
      </ul>
      <h2>Tracking</h2>
      <p>Once your order is dispatched we share the courier name and tracking number with you by phone, SMS or WhatsApp.</p>
      <h2>Bicycles</h2>
      <p>Bicycles are shipped about 85% assembled, with the tools and instructions needed to finish the setup. If you need help, contact us and we will guide you.</p>
      <h2>When your parcel arrives</h2>
      <ul>
        <li>Please check that the package is sealed and undamaged before accepting it.</li>
        <li>If the box looks damaged, or something is missing or broken inside, tell us within <strong>{P.reportDamageHours} hours</strong> of delivery with photos (an unboxing video helps). See our <Link to="/policies/returns">Returns policy</Link>.</li>
      </ul>
      <h2>Wrong or incomplete address</h2>
      <p>Please enter your full address, pincode and phone number at checkout. If a parcel is returned because the address was wrong or nobody was available, we may charge the cost of shipping it again.</p>
    </>
  )
}

function Returns() {
  return (
    <>
      <p>We want you to be happy with your purchase. If something isn't right, you can return or exchange it within <strong>{P.returnDays} days of delivery</strong>.</p>
      <h2>What can be returned</h2>
      <ul>
        <li>Items that are <strong>unused</strong>, in their <strong>original condition and packaging</strong>, with all tags, accessories, manuals and the invoice.</li>
        <li>Items that arrived <strong>damaged, faulty or different from what you ordered</strong>.</li>
      </ul>
      <h2>What cannot be returned</h2>
      <ul>
        <li>Bicycles that have been ridden, or parts that have been installed or fitted.</li>
        <li>Items damaged through use, accidents or incorrect installation.</li>
        <li>Items without their original packaging, or returned after {P.returnDays} days of delivery.</li>
      </ul>
      <h2>How to return or exchange</h2>
      <ol>
        <li>Contact us within {P.returnDays} days of delivery with your <strong>order number</strong> and the reason. For damaged or wrong items, please send photos within {P.reportDamageHours} hours of delivery.</li>
        <li>We will confirm the return and tell you how to send the item back (or arrange a pickup where available).</li>
        <li>Pack the item securely in its original packaging.</li>
        <li>Once we receive and check the item, we will send the exchange or process your refund.</li>
      </ol>
      <h2>Return shipping cost</h2>
      <ul>
        <li><strong>Damaged, faulty or wrong item:</strong> we pay for the return and for sending you the replacement.</li>
        <li><strong>Change of mind or wrong size ordered:</strong> the customer pays the cost of sending the item back. For an exchange, we send the new item free of charge.</li>
      </ul>
      <h2>Refunds</h2>
      <ul>
        <li>Refunds are processed within <strong>{P.refundDays}</strong> after we receive and check the returned item.</li>
        <li>The money goes back the same way you paid. If you paid by cash or UPI, we will refund to your bank account or UPI ID.</li>
        <li>Original delivery charges are refundable only if the item was damaged, faulty or wrong.</li>
      </ul>
      <h2>Cancelling an order</h2>
      <ul>
        <li>You can cancel free of charge any time <strong>before your order is dispatched</strong>. Just contact us with your order number.</li>
        <li>After dispatch an order can't be cancelled, but you can return it under this policy once it arrives.</li>
        <li>We may cancel an order if an item is out of stock, the price was shown incorrectly, or we cannot reach you to confirm it. If you have already paid, you get a full refund.</li>
      </ul>
    </>
  )
}

function Privacy() {
  return (
    <>
      <p>This policy explains what information {B.name} collects when you use this website, why, and how we protect it. We do not sell your personal information.</p>
      <h2>What we collect</h2>
      <ul>
        <li><strong>When you place an order:</strong> your name, phone number, email (optional), delivery address, and GST details if you add them. We use these to confirm, deliver and support your order.</li>
        <li><strong>Your cart:</strong> the products in your cart are saved with a random visitor ID (not your name), so we can understand which products people are interested in.</li>
        <li><strong>At checkout:</strong> once you type a valid phone number, it is saved with your cart so we can call or WhatsApp you if you need help completing your order.</li>
        <li><strong>On your device:</strong> your browser stores your cart and any reviews you write, so they are still there when you come back.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To confirm, pack, deliver and support your orders, including returns and refunds.</li>
        <li>To contact you about your order or a cart you left, by phone, SMS or WhatsApp.</li>
        <li>To keep records required by law, such as invoices and tax records.</li>
      </ul>
      <h2>Who we share it with</h2>
      <ul>
        <li><strong>Courier partners</strong>: your name, phone and address, only to deliver your order.</li>
        <li><strong>Service providers</strong> who run this website for us: Supabase (secure database) and Vercel (website hosting). They store data on our behalf and may not use it for anything else.</li>
        <li>When you type a pincode at checkout, it is sent to India Post's public pincode service to fill in your city and state.</li>
        <li>Government authorities, only when required by law.</li>
      </ul>
      <h2>How we protect it</h2>
      <p>Order and customer details can only be seen by our own team after logging in. The website uses a secure (HTTPS) connection.</p>
      <h2>How long we keep it</h2>
      <p>Saved carts are deleted automatically after 30 days. Order details are kept as long as needed for support, accounting and legal requirements.</p>
      <h2>Your choices</h2>
      <ul>
        <li>You can ask us to show, correct or delete the personal details we hold about you (except records we must keep by law).</li>
        <li>You can clear your cart and saved data on your device at any time by clearing your browser's site data.</li>
      </ul>
    </>
  )
}

function Terms() {
  return (
    <>
      <p>These terms apply when you use this website and buy from {B.name}. By placing an order you agree to them.</p>
      <h2>Products and prices</h2>
      <ul>
        <li>Prices are in Indian Rupees (₹). Delivery charges, if any, are shown at checkout before you place the order.</li>
        <li>We try to show products accurately. Colours may look slightly different on screens, and product photos are for illustration.</li>
        <li>Prices, offers and stock can change without notice. The price that applies is the one shown when you place your order.</li>
      </ul>
      <h2>Orders and payment</h2>
      <ul>
        <li>Placing an order is an offer to buy. An order is accepted only after our team confirms it with you.</li>
        <li>Our team will explain the payment options when confirming your order.</li>
        <li>We may decline or cancel an order, for example if an item is out of stock, a price was shown incorrectly, or we cannot reach you. Any amount you paid will be refunded in full.</li>
      </ul>
      <h2>Delivery, returns and cancellation</h2>
      <p>Delivery is covered by our <Link to="/policies/shipping">Shipping Policy</Link>; returns, refunds and cancellation by our <Link to="/policies/returns">Returns Policy</Link>.</p>
      <h2>Warranty</h2>
      <p>Where a product carries a manufacturer's warranty, the warranty is provided by the manufacturer on their terms. We will help you contact the brand and make a claim.</p>
      <h2>Using products safely</h2>
      <p>Cycling carries risk. Please wear a helmet, follow traffic rules, and have bicycles and parts assembled and checked properly. If you are unsure, ask us or a qualified mechanic before riding.</p>
      <h2>Using this website</h2>
      <ul>
        <li>Please give correct details when ordering, and don't misuse the website or try to access areas that aren't meant for customers.</li>
        <li>Reviews you post must be honest and must not be offensive. We may remove reviews that break these rules.</li>
      </ul>
      <h2>Our liability</h2>
      <p>To the extent the law allows, our responsibility for any order is limited to the amount you paid for it. Nothing here limits your rights as a consumer under Indian law.</p>
      <h2>Law</h2>
      <p>These terms are governed by the laws of India. We may update them from time to time; the version on this page applies to orders placed after the date shown above.</p>
    </>
  )
}

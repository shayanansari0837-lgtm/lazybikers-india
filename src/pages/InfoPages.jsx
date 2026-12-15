import { useEffect } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import NotFound from '../components/NotFound'
import { ChatIcon, MailIcon, PhoneIcon, PinIcon, ReturnIcon, ShieldIcon, ToolIcon, TruckIcon } from '../components/Icons'
import { CATEGORIES } from '../data/products'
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
        <h1>Pre-owned. Performance. Possibilities.</h1>
        <p className="info-lead">
          {B.name} is a workshop-first bicycle store in Grant Road, Mumbai. We bring well-kept international bikes to
          Indian riders: every bike is inspected and set up in our workshop and thoughtfully priced, along with the
          parts and accessories you need to keep riding.
        </p>
      </section>

      <section className="info-cards">
        <div><ToolIcon size={26} /><h3>{P.inspectionPoints}-point inspection</h3><p>Every bike is checked and set up in our workshop before it is sold. Your first service after purchase is free.</p></div>
        <div><ShieldIcon size={26} /><h3>{P.assuranceDays}-day assurance</h3><p>Every bike carries a {P.assuranceDays}-day mechanical assurance on the drivetrain and brakes.</p></div>
        <div><TruckIcon size={26} /><h3>Free delivery in Mumbai</h3><p>Doorstep delivery across Mumbai, assembled and adjusted. Outside Mumbai we arrange transport at actual cost.</p></div>
        <div><ReturnIcon size={26} /><h3>{P.exchangeDays}-day exchange</h3><p>If the fit or feel of your bike is wrong, exchange it within {P.exchangeDays} days for another bike of similar value.</p></div>
      </section>

      <section className="info-split">
        <div>
          <h2>What we offer</h2>
          <p>Test rides at our store, bikes sourced on request (usually within {P.sourcingTime}), and we buy or part-exchange your old bike. Shop our range:</p>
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
            <li><Link to="/policies/shipping">Delivery in and outside Mumbai</Link></li>
            <li><Link to="/policies/returns">Exchange, returns and cancellation</Link></li>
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
  shipping: { title: 'Delivery Policy', Body: Shipping },
  returns: { title: 'Exchange, Returns & Cancellation', Body: Returns },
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
      <p>We are based in Grant Road, Mumbai. This page explains how your order reaches you and what it costs.</p>
      <h2>Delivery in Mumbai: free</h2>
      <ul>
        <li><strong>Free doorstep delivery</strong> anywhere in Mumbai, on every order.</li>
        <li>Bikes are delivered <strong>assembled and adjusted</strong>, ready to ride.</li>
        <li>After you place an order, our team calls you to confirm it and agree a delivery date and time that suits you.</li>
      </ul>
      <h2>Delivery outside Mumbai</h2>
      <ul>
        <li>We can send your order anywhere in India by transport or courier, <strong>charged at actual cost</strong>.</li>
        <li>The website does not add this charge. We tell you the exact cost on the confirmation call, before you pay, and you can decide then.</li>
        <li>Delivery time depends on the city and transport partner; we tell you the expected date on the call.</li>
        <li>Bikes sent outside Mumbai may be partly packed down for safe transport. We will guide you through the final setup, or your local mechanic can do it.</li>
      </ul>
      <h2>Collect from our store</h2>
      <p>You are welcome to collect your order from our store in Grant Road, Mumbai, and take a test ride. See our <Link to="/contact">address and contact details</Link>.</p>
      <h2>Tracking</h2>
      <p>Once your order is on its way we share the details with you by phone or WhatsApp. You can also check its status any time on the <Link to="/track-order">Track Order</Link> page.</p>
      <h2>When your order arrives</h2>
      <ul>
        <li>Please check the bike or package before accepting it.</li>
        <li>If anything is damaged, missing or wrong, tell us within <strong>{P.reportDamageHours} hours</strong> of delivery with photos. See our <Link to="/policies/returns">Exchange &amp; Returns policy</Link>.</li>
      </ul>
    </>
  )
}

function Returns() {
  return (
    <>
      <p>We want you to be happy with your purchase. The rules are different for <strong>bikes</strong> and for <strong>parts &amp; accessories</strong>.</p>

      <h2>Bikes: {P.exchangeDays}-day exchange</h2>
      <ul>
        <li>If the fit or feel of your bike is wrong, you can <strong>exchange it within {P.exchangeDays} days</strong> of delivery for another bike of similar value.</li>
        <li>The bike must come back in the same condition it left in: no new damage, crashes, missing parts or changed components.</li>
        <li>Bikes are <strong>exchange only</strong>: we do not give refunds on bikes for a change of mind.</li>
        <li>If you choose a more expensive bike, you pay the difference. If you choose a cheaper one, we will discuss the balance with you.</li>
      </ul>

      <h2>Parts &amp; accessories: {P.returnDays}-day returns</h2>
      <ul>
        <li>Parts and accessories (for example helmets, tyres, tubes, locks and lights) can be <strong>returned for a refund within {P.returnDays} days</strong> of delivery.</li>
        <li>They must be <strong>unused</strong>, in their <strong>original packaging</strong>, with all tags, accessories and the invoice.</li>
        <li>Items that have been fitted, installed or used cannot be returned.</li>
      </ul>

      <h2>Damaged, faulty or wrong item</h2>
      <ul>
        <li>Tell us within <strong>{P.reportDamageHours} hours</strong> of delivery, with photos.</li>
        <li>Once we confirm the problem, <strong>you choose</strong>: a replacement, or a full refund.</li>
        <li>We pay any cost of collecting the item and sending the replacement.</li>
      </ul>

      <h2>{P.assuranceDays}-day mechanical assurance (bikes)</h2>
      <ul>
        <li>Every bike carries a <strong>{P.assuranceDays}-day mechanical assurance</strong> on the drivetrain and brakes. If something goes wrong with them in normal use, we will fix it.</li>
        <li>Not covered: consumables (tyres, tubes, brake pads, cables) and damage from crashes, accidents or misuse.</li>
        <li>Your <strong>first service after purchase is free</strong>.</li>
      </ul>

      <h2>How to exchange or return</h2>
      <ol>
        <li>Contact us with your <strong>order number</strong> and the reason, within the time limits above.</li>
        <li>We will confirm and tell you how to bring or send the item back. In Mumbai we can arrange a pickup.</li>
        <li>Once we receive and check it, we will hand over the exchange or process your refund.</li>
      </ol>

      <h2>Refunds</h2>
      <ul>
        <li>Where a refund applies, it is processed within <strong>{P.refundDays}</strong> after we receive and check the item.</li>
        <li>The money goes back the way you paid. For cash payments we refund to your bank account or UPI ID.</li>
      </ul>

      <h2>Cancelling an order</h2>
      <ul>
        <li>You can cancel free of charge any time <strong>before your order is delivered or dispatched</strong>. Just contact us with your order number.</li>
        <li>We may cancel an order if the item is no longer available (each pre-owned bike is one of a kind), the price was shown incorrectly, or we cannot reach you to confirm it. Anything you have paid is refunded in full.</li>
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
        <li><strong>Pages you visit:</strong> we record which pages of this website are opened, the type of device (mobile, tablet or computer), the browser, and the website or app you came from (for example Google or Instagram), using the same random visitor ID. We do not record your IP address or location. We also record a few actions in the same way: adding a product to your cart, typing a valid phone number at checkout (only that it happened, not the number), the words you search for in the shop (long numbers are hidden) and tapping our WhatsApp or Call links. If you place an order, it is linked to the pages you viewed before ordering. These records are deleted after 90 days and help us improve the shop.</li>
        <li><strong>Google Analytics:</strong> we also use Google Analytics to understand how visitors find and use this website (for example pages viewed, products added to cart and completed purchases, with the order number and amount). Google Analytics uses cookies and receives your approximate location from your internet connection. We never send your name, phone number, email or address to Google. You can block it with your browser's privacy settings or Google's opt-out add-on (tools.google.com/dlpage/gaoptout).</li>
        <li><strong>At checkout:</strong> once you type a valid phone number, it is saved with your cart so we can call or WhatsApp you if you need help completing your order.</li>
        <li><strong>On your device:</strong> your browser stores your cart, any reviews you write, and the order number and phone number of orders placed on it (so Track Order opens them without typing), so they are still there when you come back.</li>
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
        <li><strong>Service providers</strong> who run this website for us: Supabase (secure database), Vercel (website hosting) and Google Analytics (website statistics). They store data on our behalf and may not use it for anything else.</li>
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
        <li>Prices are in Indian Rupees (₹). Delivery in Mumbai is free; for delivery outside Mumbai, transport at actual cost is confirmed on the call before you pay.</li>
        <li>We try to show products accurately. Colours may look slightly different on screens, and product photos are for illustration.</li>
        <li>Prices, offers and stock can change without notice. The price that applies is the one shown when you place your order.</li>
      </ul>
      <h2>Orders and payment</h2>
      <ul>
        <li>Placing an order is an offer to buy. An order is accepted only after our team confirms it with you.</li>
        <li>We accept cash, UPI, debit and credit cards, and bank transfer. Our team confirms the amount and payment method on the call.</li>
        <li>We may decline or cancel an order, for example if an item is out of stock, a price was shown incorrectly, or we cannot reach you. Any amount you paid will be refunded in full.</li>
      </ul>
      <h2>Delivery, returns and cancellation</h2>
      <p>Delivery is covered by our <Link to="/policies/shipping">Delivery Policy</Link>; exchanges, returns, refunds and cancellation by our <Link to="/policies/returns">Exchange &amp; Returns Policy</Link>.</p>
      <h2>Pre-owned bikes and assurance</h2>
      <p>Our bikes are pre-owned. Each one is inspected and set up in our workshop, and its condition is described as accurately as we can; small signs of use are normal. Bikes carry our {P.assuranceDays}-day mechanical assurance on the drivetrain and brakes, as explained in our <Link to="/policies/returns">Exchange &amp; Returns policy</Link>. New parts and accessories may also carry the manufacturer's warranty, and we will help you make a claim.</p>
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

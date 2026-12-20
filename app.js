
// ═══════════════════════════════════════
// CURRENCY DATA
// ═══════════════════════════════════════
const RATES = {
  USD:1,EUR:.89,GBP:.75,CAD:1.40,AUD:1.42,JPY:157.4,CNY:6.68,INR:95.3,
  BRL:5.43,KRW:1325,MXN:18.59,CHF:.83,SEK:9.95,SGD:1.28,NZD:1.76,
  ZAR:16.64,NGN:1360,AED:3.67,SAR:3.75,PLN:3.94,THB:33.8,IDR:18149,
  PHP:64,TWD:32.6,HKD:7.84,ILS:3.08,COP:3155,CLP:996,EGP:56.3,NOK:9.32,DKK:6.68
};
const SYMBOLS = {
  USD:'$',EUR:'€',GBP:'£',CAD:'CA$',AUD:'A$',JPY:'¥',CNY:'¥',INR:'₹',
  BRL:'R$',KRW:'₩',MXN:'MX$',CHF:'CHF ',SEK:'kr ',SGD:'S$',NZD:'NZ$',
  ZAR:'R ',NGN:'₦',AED:'د.إ ',SAR:'﷼ ',PLN:'zł ',THB:'฿',IDR:'Rp ',
  PHP:'₱',TWD:'NT$',HKD:'HK$',ILS:'₪',COP:'COL$',CLP:'CLP$',EGP:'E£',NOK:'kr ',DKK:'kr '
};
const NO_DECIMALS = ['JPY','KRW','CLP','IDR','COP','NGN'];

function formatPrice(cur, usd, whole) {
  const amount = (usd || 49) * RATES[cur];
  const sym = SYMBOLS[cur] || cur + ' ';
  // whole: round to whole units (the pricing-card buttons, 27 Oct 2026)
  const dec = (whole || NO_DECIMALS.includes(cur)) ? 0 : 2;
  return sym + amount.toLocaleString('en-US', {minimumFractionDigits:dec, maximumFractionDigits:dec});
}
function updateCurrency(opts) {
  const cur = document.getElementById('currency-select').value;
  // (27 Oct 2026) GA4 currency_select, with the code picked, only when the
  // visitor changes the dropdown (the select's onchange calls this with no
  // argument); the sign-in re-apply below passes {reapply:true} and sends
  // nothing, and nothing calls this on page load.
  if (!(opts && opts.reapply)) { try { if (typeof gtag === 'function') gtag('event', 'currency_select', { currency: cur }); } catch (e) {} }
  const display = document.getElementById('price-display');
  const note = document.getElementById('price-note');
  // The Stripe Payment Link behind "Proceed to Secure Checkout" always
  // charges in USD — there's no multi-currency checkout wired up. So a
  // converted figure here is an FX *estimate* for the visitor's orientation
  // only, never the actual amount that will be charged. Showing it as a
  // bare "€45" would read as a price quote and surprise people at checkout
  // when Stripe charges $49 USD instead.
  //
  // The "≈ … " prefix marks it as an approximation, and the small note
  // beneath spells out the real USD charge in full — split into two
  // differently-sized lines (rather than one long string jammed into the
  // giant .price headline) so it stays legible and doesn't wrap awkwardly
  // on narrow/mobile viewports.
  //
  // (This also used to write into #modal-price and #pay-btn-price, two
  // elements that no longer exist in the page — that threw a TypeError on
  // every currency change. Both references are gone now.)
  if (display && note) {
    if (cur === 'USD') {
      display.textContent = '$49.00';
      note.style.display = 'none';
    } else {
      display.textContent = '≈ ' + formatPrice(cur);
      note.textContent = 'Amounts in other currencies are estimates. The exact amount is shown at checkout.';
      note.style.display = 'block';
    }
  }
  // B3 launch pricing cards: every element carrying data-usd converts the same
  // way, and one shared note names the USD charge. No-op before the launch
  // commit adds the markup.
  document.querySelectorAll('[data-usd]').forEach(function (el) {
    const usd = Number(el.getAttribute('data-usd'));
    if (!usd) return;
    el.textContent = cur === 'USD' ? '$' + usd : '≈ ' + formatPrice(cur, usd);
  });
  const multiNote = document.getElementById('price-note-multi');
  if (multiNote) {
    multiNote.textContent = cur === 'USD' ? '' : 'Amounts in other currencies are estimates. The exact amount is shown at checkout.';
    multiNote.style.display = cur === 'USD' ? 'none' : 'block';
  }
  // (27 Oct 2026) The three launch pricing-card buttons follow the same
  // ownership states updateProductPricingCards() uses (Get, Add at the
  // upgrade price, Enrolled) and show the converted estimate, rounded to
  // whole units, for a non-USD currency. Enrolled labels and every handler
  // stay as they are; only the text of a buy label changes.
  const money = function (usd) { return cur === 'USD' ? '$' + usd : '≈ ' + formatPrice(cur, usd, true); };
  const setLabel = function (id, text) { const b = document.getElementById(id); if (b && !b.classList.contains('btn-enrolled')) b.textContent = text; };
  const ownCcar = owns('ccar'), ownCcdv = owns('ccdv');
  if (!ownCcar) setLabel('buy-ccar-btn', (ownCcdv ? 'Add CCAR-F: ' : 'Get CCAR-F: ') + money(ownCcdv ? 30 : 49));
  if (!ownCcdv) setLabel('buy-ccdv-btn', (ownCcar ? 'Add CCDV-F: ' : 'Get CCDV-F: ') + money(ownCcar ? 30 : 49));
  if (!ownCcar && !ownCcdv) setLabel('buy-bundle-btn', 'Get both: ' + money(79));
}

// ═══════════════════════════════════════
// FIREBASE CONFIG
// ═══════════════════════════════════════
// ┌───────────────────────────────────────────────────────────────┐
// │  HOW TO SET UP:                                               │
// │                                                               │
// │  FIREBASE (free tier handles thousands of users):             │
// │  1. Go to https://console.firebase.google.com                 │
// │  2. Create a new project                                      │
// │  3. Enable Authentication → Email/Password sign-in method     │
// │  4. Create a Firestore Database (start in production mode)    │
// │  5. Add this Firestore security rule:                         │
// │     rules_version = '2';                                      │
// │     service cloud.firestore {                                 │
// │       match /databases/{database}/documents {                 │
// │         match /users/{userId} {                               │
// │           allow read, write: if request.auth.uid == userId;   │
// │         }                                                     │
// │       }                                                       │
// │     }                                                         │
// │  6. Go to Project Settings → Your Apps → Add Web App          │
// │  7. Copy the firebaseConfig object below                      │
// │                                                               │
// │  STRIPE:                                                      │
// │  1. Go to https://dashboard.stripe.com/payment-links          │
// │  2. Create a payment link for $49.00 USD                      │
// │  3. Under "After payment" set redirect to:                    │
// │     https://YOUR-DOMAIN.com/claude-certified-architect.html?paid=true │
// │  4. Enable "Collect email" so you can match to Firebase user  │
// │  5. Replace STRIPE_PAYMENT_LINK below with your link          │
// └───────────────────────────────────────────────────────────────┘

const firebaseConfig = {
  apiKey: "AIzaSyD33Y4s1X1XtDvjBGu3XyEpukZ07zeCpLE",
  authDomain: "claude-certification-testing.firebaseapp.com",
  projectId: "claude-certification-testing",
  storageBucket: "claude-certification-testing.firebasestorage.app",
  messagingSenderId: "1068142706417",
  appId: "1:1068142706417:web:19e94aebd76901d3813350"
};

const STRIPE_PAYMENT_LINK = 'https://buy.stripe.com/cNi28k2GE7LngeRcc03ks00';

// ═══════════════════════════════════════
// B3: SECOND PRODUCT (CCDV-F)
// ═══════════════════════════════════════
// The product a checkout intent was stored with (?checkout=ccdv|bundle);
// read once, then cleared. Anything else is the CCAR-F checkout.
function pendingCheckoutProduct() {
  let p = null;
  try { p = sessionStorage.getItem('cca_checkout_product'); sessionStorage.removeItem('cca_checkout_product'); } catch (e) {}
  return checkoutKeyOf(p);
}
// Shown when a checkout cannot open: a product whose Payment Link is not set
// yet, or an upgrade session the server could not create. Uses the auth modal
// body the other blocks use, with the Dismiss control the modal already has.
function showCheckoutNotOpen() {
  const host = paymentBlockHost();
  if (host) {
    host.innerHTML = '<p style="margin:0 0 10px">This checkout could not be opened just now. Please try again in a minute, or write to <a href="mailto:support@claudecertifiedarchitects.com">support@claudecertifiedarchitects.com</a> and we will send you a payment link.</p>';
    showPaymentBlock(host, 'Checkout not available');
  } else {
    closeAuthModal();
    alert('This checkout could not be opened just now. Please try again in a minute.');
  }
}
// (B3) The launch pricing section: three product cards whose buttons and
// headings follow ownership. Every element is optional, so this is a no-op on
// the pre-launch page and on /diagnostic/.
function updateProductPricingCards() {
  const section = document.getElementById('product-pricing');
  if (!section) return;
  const goDash = (p) => { if (ccdvLive()) activeProduct = p; if (document.getElementById('dashboard-section')) showSection('dashboard'); else window.location.href = '/?product=' + p; };
  const setBtn = (id, text, handler, cls) => { const b = document.getElementById(id); if (!b) return; b.textContent = text; b.onclick = handler; b.classList.toggle('btn-enrolled', !!cls); };
  const show = (id, on) => { const el = document.getElementById(id); if (el) el.style.display = on ? '' : 'none'; };
  const ccar = owns('ccar'), ccdv = owns('ccdv');
  // CCAR-F card
  if (ccar) setBtn('buy-ccar-btn', 'Enrolled ✓ Go to dashboard', () => goDash('ccar'), true);
  else if (ccdv) setBtn('buy-ccar-btn', 'Add CCAR-F: $30', () => openPaymentModal('ccar'), false);
  else setBtn('buy-ccar-btn', 'Get CCAR-F: $49', () => openPaymentModal('ccar'), false);
  show('price-ccar-full', !(ccdv && !ccar)); show('price-ccar-upgrade', ccdv && !ccar); show('price-ccar-note', !ccar && !ccdv); show('price-ccar-enrolled', ccar);
  // CCDV-F card
  if (ccdv) setBtn('buy-ccdv-btn', 'Enrolled ✓ Go to dashboard', () => goDash('ccdv'), true);
  else if (ccar) setBtn('buy-ccdv-btn', 'Add CCDV-F: $30', () => openPaymentModal('ccdv'), false);
  else setBtn('buy-ccdv-btn', 'Get CCDV-F: $49', () => openPaymentModal('ccdv'), false);
  show('price-ccdv-full', !(ccar && !ccdv)); show('price-ccdv-upgrade', ccar && !ccdv); show('price-ccdv-note', !ccar && !ccdv); show('price-ccdv-enrolled', ccdv);
  // Bundle card: only for a visitor who owns neither
  show('price-card-bundle', !ccar && !ccdv);
  setBtn('buy-bundle-btn', 'Get both: $79', () => openPaymentModal('bundle'), false);
  // Heading
  const h = document.getElementById('product-pricing-title'), sub = document.getElementById('product-pricing-sub');
  if (h && sub) {
    if (ccar && ccdv) { h.textContent = 'You\'re enrolled in both banks'; sub.textContent = 'CCAR-F and CCDV-F are both unlocked on your dashboard.'; }
    else if (ccar) { h.textContent = 'You\'re enrolled in CCAR-F'; sub.textContent = 'Add the developer exam bank at your enrolled price. Both banks together come to $79, the same as the bundle.'; }
    else if (ccdv) { h.textContent = 'You\'re enrolled in CCDV-F'; sub.textContent = 'Add the architect exam bank at your enrolled price. Both banks together come to $79, the same as the bundle.'; }
    else { h.textContent = 'Pick the exam you are preparing for'; sub.textContent = 'One-time payment, lifetime access, and a 10-day money-back guarantee on every option.'; }
  }
  // (27 Oct 2026) The labels above are dollar labels; re-apply a currency the
  // visitor picked before signing in, so the sign-in does not reset them.
  try { const sel = document.getElementById('currency-select'); if (sel && sel.value !== 'USD') updateCurrency({ reapply: true }); } catch (e) {}
}
// CCDV_LAUNCHED gates every CCDV-F surface in this file: the dashboard tabs,
// the Developer cards, the second free pool, the upgrade checkout and the
// product-aware labels. While it is false the site behaves exactly as the
// single-product site did; the launch commit flips it to true. Ownership is
// never gated by it: owns('ccdv') reads the products claim whatever the flag.
const CCDV_LAUNCHED = true;
function ccdvLive() { return CCDV_LAUNCHED === true; }
// Payment Links for the two other prices (owner-created in Stripe, mapped on
// Render through PAYMENT_LINK_CCDV and PAYMENT_LINK_BUNDLE). The links stay
// deactivated in Stripe until the launch day; an empty link must never fall
// back to the CCAR-F link, so openPaymentModal() shows "not open yet" instead
// of sending the buyer to the wrong product.
const STRIPE_PAYMENT_LINK_CCDV   = 'https://buy.stripe.com/8x26oA80Y1mZd2Ffoc3ks04';
const STRIPE_PAYMENT_LINK_BUNDLE = 'https://buy.stripe.com/bJe6oA6WUfdP6Eh2Bq3ks05';
function paymentLinkFor(product) {
  if (product === 'ccdv')   return STRIPE_PAYMENT_LINK_CCDV;
  if (product === 'bundle') return STRIPE_PAYMENT_LINK_BUNDLE;
  return STRIPE_PAYMENT_LINK;
}
// What the visitor owns, from the ID token's products claim. CCAR-F also
// follows the legacy enrolled claim (ownsCcar = enrolled OR products.ccar, the
// same rule as firestore.rules); enrolled is never removed from anyone.
let ownedProducts = { ccar: false, ccdv: false };
function owns(product) {
  if (product === 'ccar') return enrolled || ownedProducts.ccar === true;
  if (product === 'ccdv') return ownedProducts.ccdv === true;
  if (product === 'bundle') return owns('ccar') && owns('ccdv');
  return false;
}
function ownsAny() { return owns('ccar') || owns('ccdv'); }
function applyProductClaims(claims) {
  const p = (claims && claims.products) || {};
  ownedProducts = { ccar: p.ccar === true || !!(claims && claims.enrolled), ccdv: p.ccdv === true };
  // Guest-return fix: an account with access has signed in, so the 24-hour
  // repeat-purchase record of this browser has done its job.
  if (ownsAny()) clearPaidFlag();
  try { if (ownsAny()) localStorage.setItem('cca_products', owns('ccar') && owns('ccdv') ? 'both' : owns('ccdv') ? 'ccdv' : 'ccar'); else localStorage.removeItem('cca_products'); } catch (e) {}
}
function resetOwnership() { ownedProducts = { ccar: false, ccdv: false }; activeProduct = 'ccar'; try { seenForgetAll(); } catch (e) {} try { qlForget(); } catch (e) {} try { renderSeenLine(null); } catch (e) {} try { syncUpgradeLabels(); } catch (e) {} }
// The dashboard and the progress view show one product at a time.
let activeProduct = 'ccar';
function productOf(x) { return (ccdvLive() && x === 'ccdv') ? 'ccdv' : 'ccar'; }
function checkoutKeyOf(x) { return (ccdvLive() && (x === 'ccdv' || x === 'bundle')) ? x : 'ccar'; }
function productShort(product) { return product === 'ccdv' ? 'CCDV-F' : 'CCAR-F'; }
// The button label on a locked card or a product card for a product the
// visitor does not own. An owner of the other product sees the upgrade price.
function unlockLabel(product) {
  if (!ccdvLive()) return 'Unlock for $49';
  if (product === 'ccdv') return owns('ccar') ? 'Add CCDV-F: $30' : 'Unlock for $49';
  return owns('ccdv') ? 'Add CCAR-F: $30' : 'Unlock for $49';
}
// (9 Dec 2026) Labels for an owner of the other product. A CCDV-F owner who
// does not own CCAR-F and uses a CCAR-F buy control is sent to the upgrade
// checkout (openPaymentModal, isUpgrade), but the controls listed in
// syncUpgradeLabels() kept the label of the markup ("... $49"). They now carry
// the label the product cards and the locked dashboard cards already show in
// that case (unlockLabel: "Add CCAR-F: $30"). No price, link or handler is
// changed. The markup's own label is kept on the element (data-full-label) and
// put back as soon as the visitor is no longer in that case (sign-out, another
// account, CCAR-F bought). Without that kept label nothing is touched, so a
// signed-out visitor and an account that owns nothing get the page as served.
function upgradeToCcar() { return ccdvLive() && !!currentUser && owns('ccdv') && !owns('ccar'); }
function setUpgradeLabel(el, on, label) {
  if (!el) return;
  // A control another routine has turned into the owner's "Enrolled" control is left alone.
  if (el.classList.contains('btn-enrolled')) { el.removeAttribute('data-full-label'); return; }
  if (on) {
    if (!el.hasAttribute('data-full-label')) el.setAttribute('data-full-label', el.textContent);
    if (el.textContent !== label) el.textContent = label;
  } else if (el.hasAttribute('data-full-label')) {
    el.textContent = el.getAttribute('data-full-label');
    el.removeAttribute('data-full-label');
  }
}
function syncUpgradeLabels() {
  try {
    const on = upgradeToCcar();
    const label = on ? unlockLabel('ccar') : '';
    const price = label.slice(label.lastIndexOf('$'));   // the upgrade price as the label states it
    const els = [];
    const add = function (e) { if (e && els.indexOf(e) === -1) els.push(e); };
    try { syncHeroCcdvOwner(); } catch (e) {}                                  // homepage hero: its own routine (18 Dec 2026), see below
    const welcome = document.getElementById('auth-welcome');
    if (welcome) add(welcome.querySelector('.btn-primary'));                   // sign-up welcome box (homepage and /diagnostic/)
    document.querySelectorAll('button[onclick*="buyNow()"]').forEach(add);     // /diagnostic/
    const paywallBtns = document.querySelectorAll('.q-paywall button[onclick="openPaymentModal()"]');   // CCAR-F preview paywall
    paywallBtns.forEach(add);
    els.forEach(function (e) { setUpgradeLabel(e, on, label); });
    paywallBtns.forEach(function (b) {
      const box = b.closest('.q-paywall'), h = box && box.querySelector('h2');
      if (h) setUpgradeLabel(h, on, (h.getAttribute('data-full-label') || h.textContent).replace(/\$49\s*$/, price));
    });
    // (Dec 2026) /diagnostic/ result screen: the sentence above the buy button
    // names a price ("... so $49 now is cheap insurance ..."). For an owner of
    // CCDV-F alone that button reads "Add CCAR-F: $30", so the sentence states
    // the same price. The page writes the sentence when a result is drawn and
    // then calls this function; an empty sentence is left alone.
    const anchor = document.getElementById('cta-anchor-line');
    if (anchor) {
      const full = anchor.getAttribute('data-full-label') || anchor.textContent;
      if (full) setUpgradeLabel(anchor, on, full.replace('$49 now', function () { return price + ' now'; }));
    }
  } catch (e) {}
}
// (18 Dec 2026) CCDV-F-ONLY OWNER, HOMEPAGE. A signed-in owner of CCDV-F alone
// read "Add CCAR-F: $30" on the homepage's main button and had no button to
// the questions they had paid for. For that owner, and for nobody else, the
// main button (#hero-buy-btn) reads "Go to my CCDV-F questions" and opens the
// dashboard on the Developer tab, and one line under the button row says where
// the questions are. The test is the one the upgrade labels use
// (upgradeToCcar(): signed in, and the products claim of the ID token says
// ccdv and not ccar). The browser notes (cca_products, cca_enrolled,
// cca_logged_in) are never read for it, so a note left behind by an earlier
// sign-in changes nothing here. The markup's label (data-full-label, as for
// the upgrade labels) and its click handler are kept and put back as soon as
// the visitor is no longer in that case (sign-out, another account, CCAR-F
// bought). The lower "Add CCAR-F: $30" button and the pricing cards are not
// touched, and no HTML file is changed: the line is created here.
const HERO_CCDV_LABEL = 'Go to my CCDV-F questions';
function ccdvOnlyOwner() { return upgradeToCcar(); }
function goToCcdvQuestions() { if (ccdvLive()) activeProduct = 'ccdv'; showSection('dashboard'); }
function syncHeroCcdvOwner() {
  const btn = document.getElementById('hero-buy-btn');
  if (!btn) return;
  const on = ccdvOnlyOwner();
  setUpgradeLabel(btn, on, HERO_CCDV_LABEL);
  let line = document.getElementById('hero-ccdv-line');
  if (on) {
    if (!btn.__ccdvOwner) { btn.__buyClick = btn.onclick; btn.__ccdvOwner = true; }
    btn.onclick = goToCcdvQuestions;
    if (!line) {
      line = document.createElement('div');
      line.id = 'hero-ccdv-line';
      line.style.cssText = "margin:14px 0 0;text-align:center;font-family:-apple-system,system-ui,'Segoe UI',sans-serif;font-size:.95rem;font-weight:600;color:var(--text)";
      const row = btn.closest('.hero-btns') || btn;
      row.parentNode.insertBefore(line, row.nextSibling);
    }
    let n = 500;
    try { n = productDef('ccdv').items || 500; } catch (e) {}
    const text = 'Your ' + n + ' CCDV-F questions are on the Developer tab.';
    if (line.textContent !== text) line.textContent = text;
  } else {
    if (btn.__ccdvOwner) { btn.onclick = btn.__buyClick || function () { openPaymentModal(); }; btn.__buyClick = null; btn.__ccdvOwner = false; }
    if (line) line.remove();
  }
}
// (9 Dec 2026) One line for the owner of the product on the open dashboard
// tab, placed just above the practice modes: where the questions of the bank
// are, that unseen questions come first (UNSEEN FIRST) and where the count is
// shown (the Progress line). A bundle owner reads it once on each tab. Nobody
// else gets it: signed out, a free account, and an owner looking at the tab of
// the product they do not own keep the markup as before. The number is the
// bank size the Progress line uses (productDef().items).
function dashOwnerLineHtml(product) {
  try {
    if (!currentUser || !owns(product) || !SEEN_ENABLED) return '';
    const def = productDef(product), n = def.items || 500;
    return '<p id="dash-owner-line" style="max-width:720px;margin:0 auto 22px;text-align:center;font-size:.92rem;line-height:1.55;color:var(--text2);text-wrap:balance">Your ' + n + ' ' + def.short + ' questions are shuffled into the practice modes below, with ones you haven\'t seen coming first. To see them all by domain, use the "Browse all ' + n + '" button. Your Progress page shows how many you\'ve seen.</p>';
  } catch (e) { return ''; }
}
function badgeState() {
  const ccar = owns('ccar'), ccdv = owns('ccdv');
  return { text: ccar && ccdv ? 'ENROLLED \u00B7 BOTH' : ccdv ? 'ENROLLED \u00B7 CCDV-F' : ccar ? 'ENROLLED \u00B7 CCAR-F' : 'FREE', cls: (ccar || ccdv) ? 'user-badge enrolled' : 'user-badge free' };
}

// Without a continue URL, Firebase's verification-email link routes to its
// own generic hosted "Your email has been verified" page — a dead end with
// no way back to the site. A buyer who clicks through from their inbox would
// have to know to manually navigate back to claudecertifiedarchitects.com to
// finish unlocking their purchase. Passing this through `sendEmailVerification`
// puts a "Continue" link on that page back to the homepage, where
// onAuthStateChanged automatically re-checks (and claims) the pending
// enrollment with the now-verified token — no extra wiring needed.
const VERIFY_ACTION_CODE_SETTINGS = { url: 'https://www.claudecertifiedarchitects.com/', handleCodeInApp: false };
// Same as above but with ?claim=1 appended — used when submitAuth detects a
// likely pending purchase for this signup (see mayHavePendingPurchase there)
// and unconditionally by the "Resend verification email" button in
// showPendingVerificationBanner, which by definition only shows once a
// pending purchase is already confirmed server-side. Both want the
// verification link's landing page to auto-attempt claiming it.
const VERIFY_ACTION_CODE_SETTINGS_CLAIM = Object.assign({}, VERIFY_ACTION_CODE_SETTINGS, { url: VERIFY_ACTION_CODE_SETTINGS.url + '?claim=1' });

// Initialize Firebase
let firebaseReady = false;
let db = null;
let auth = null;
let firebaseApp = null;
let firestoreLoadPromise = null;
// Modular Auth function set (signInWithEmailAndPassword, onAuthStateChanged,
// getIdTokenResult, etc.) — populated alongside `auth` once the dynamically
// imported modular bundle loads. See the big comment at the Firebase init
// block for why `auth` must ALSO be modular now (not compat `firebase.auth()`).
let fbAuth = null;
// IMPORTANT — why `db` is a MODULAR Firestore instance, not a compat one:
// This project's Firestore data lives in a database whose literal database
// ID is the custom string "default" — a *named* database, distinct from the
// SDK's special reserved "(default)" database (which doesn't even exist for
// this project; confirmed via scripts/diagnose-firestore.js, which traced a
// blanket "5 NOT_FOUND" on every read/write through admin.firestore() back
// to exactly this mismatch — see scripts/migrate-firestore-default-db.js for
// the full investigation trail).
//
// The compat SDK (`firebase.firestore()`) can ONLY ever connect to
// "(default)" — verified by inspecting the shipped compat bundle: its
// internal factory calls getProvider("firestore").getImmediate() with no
// identifier, hard-wiring it to the default instance, with no public way to
// override it. Named databases are ONLY reachable via the modular (v9) API's
// getFirestore(app, databaseId).
//
// So `db` here is intentionally a MODULAR Firestore instance pointed at
// "default", loaded via dynamic import (works fine from a classic script).
// `window.__fs` exposes the modular function set (doc, getDoc, setDoc, etc.)
// for the rest of the app to call alongside it — see each call site for the
// v9-style usage (note: snapshot.exists is a METHOD in modular — exists() —
// not a property like in compat). Firestore (~92KB, almost entirely unused
// by an anonymous homepage visitor) is loaded lazily by ensureFirestore()
// below, separately from the app+auth bundle.
document.addEventListener('DOMContentLoaded', function() {
  // Capture gclid immediately on landing — before Firebase loads — and persist
  // to sessionStorage so openPaymentModal() can read it even if the user later
  // navigates to a different page before clicking checkout.
  (function () {
    try {
      var g = new URLSearchParams(window.location.search).get('gclid');
      if (g) sessionStorage.setItem('cca_gclid', g);
    } catch (e) {}
  })();

  // Capture ?checkout=true synchronously — before Firebase loads — so the
  // checkout intent is set before onAuthStateChanged fires. For logged-out
  // users the existing window.__pendingCheckout check (line ~549) fires
  // openPaymentModal() → openAuthModal('signup'). For logged-in users the
  // existing _hasIntent check (line ~447) fires openPaymentModal() → Stripe.
  // Clearing the URL here prevents the later URL-param handlers (lines ~534
  // and ~602) from double-calling openPaymentModal when the same param is
  // consumed by the early-intent path above.
  // ?checkout=resume is the same intent, arriving via the email-verification
  // continueUrl (see VERIFY_ACTION_CODE_SETTINGS / submitAuth) instead of a
  // marketing-page CTA — treated identically so it re-arms the same flags.
  (function() {
    try {
      const _checkoutParam = new URLSearchParams(window.location.search).get('checkout');
      // B3: ?checkout=ccdv and ?checkout=bundle are the same intent for the
      // other two prices (consumed through pendingCheckoutProduct()).
      if (_checkoutParam === 'true' || _checkoutParam === 'resume' || _checkoutParam === 'ccdv' || _checkoutParam === 'bundle') {
        window.__pendingCheckout = true;
        // (Back from Stripe) this page load is the hop from a static page's link;
        // trackCheckoutAndGo() then leaves no history entry for it.
        window.__checkoutHop = true;
        try { sessionStorage.setItem('cca_checkout_intent', '1'); } catch(e) {}
        try { if (_checkoutParam === 'ccdv' || _checkoutParam === 'bundle') sessionStorage.setItem('cca_checkout_product', _checkoutParam); else sessionStorage.removeItem('cca_checkout_product'); } catch(e) {}
        window.history.replaceState({}, '', window.location.pathname);
        if (typeof gtag !== 'undefined') { gtag('event', 'checkout_intent_landed', { checkout_param: _checkoutParam }); }
      }
      // A ?startTest= arrival from a static page (e.g. /register/) can also end at Stripe for a
      // non-owner; it is the same kind of hop.
      if (new URLSearchParams(window.location.search).get('startTest')) window.__checkoutHop = true;
    } catch(e) {}
  })();

  // Capture ?login=true and ?signup=true — same synchronous pattern as
  // ?checkout=true above. Consumed in onAuthStateChanged's else branch.
  // ?signup=true deliberately does NOT set cca_checkout_intent — it opens
  // the free signup modal with no purchase flow attached.
  (function() {
    try {
      if (new URLSearchParams(window.location.search).get('login') === 'true') {
        window.__pendingLogin = true;
        // Strip only login=true so a companion ?product= or ?hub= still reaches the dashboard routing in onAuthStateChanged
        // (the "log in to add CCDV-F" links use /?login=true&product=ccdv). Every existing link carries login=true alone.
        var _loginUrl = new URL(window.location.href); _loginUrl.searchParams.delete('login');
        window.history.replaceState({}, '', _loginUrl.pathname + (_loginUrl.searchParams.toString() ? '?' + _loginUrl.searchParams.toString() : ''));
      }
    } catch(e) {}
  })();
  (function() {
    try {
      if (new URLSearchParams(window.location.search).get('signup') === 'true') {
        window.__pendingSignup = true;
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch(e) {}
  })();

  // Capture ?claim=1 synchronously — same pattern as ?checkout=/?login=/
  // ?signup= above. Arrives via the email-verification continueUrl (see
  // VERIFY_ACTION_CODE_SETTINGS_CLAIM / submitAuth's mayHavePendingPurchase
  // check, and the resend button in showPendingVerificationBanner) — this
  // account may have a pending_enrollments record waiting on email
  // verification. Consumed once auth state resolves and a user is present
  // (onAuthStateChanged below). No sessionStorage mirror needed, unlike
  // __pendingCheckout — this is consumed on the same page load it lands on,
  // not across a later reload.
  (function() {
    try {
      if (new URLSearchParams(window.location.search).get('claim') === '1') {
        window.__pendingClaim = true;
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch(e) {}
  })();

  // Capture ?access=ready synchronously, same pattern as ?login=true above. It
  // is the button in the "your access is ready" email the server sends a guest
  // buyer once the purchase is stored (scripts/stripe-webhook.js,
  // sendGuestAccessEmail). Consumed in onAuthStateChanged's signed-out branch,
  // which shows the payment bar and opens the sign-up box. Nothing is written
  // to localStorage for it, so it can never hold back a buy button: the
  // 24-hour repeat-purchase record belongs to the ?paid=true return alone.
  // Only this parameter is stripped, so the link's utm_ parameters stay.
  (function() {
    try {
      if (new URLSearchParams(window.location.search).get('access') === 'ready') {
        window.__pendingAccessLink = true;
        var _accessUrl = new URL(window.location.href); _accessUrl.searchParams.delete('access');
        window.history.replaceState({}, '', _accessUrl.pathname + (_accessUrl.searchParams.toString() ? '?' + _accessUrl.searchParams.toString() : ''));
      }
    } catch(e) {}
  })();

  // Restore the "this browser's payment never got matched" warning across
  // reloads — see flagPaymentNeedsReview/PAYMENT_NEEDS_REVIEW_KEY. Runs
  // before Firebase loads; if enrollment turns out to already be confirmed,
  // markEnrolled() (called from initAuthListener below) clears this and
  // replaces the banner with the success message.
  try {
    if (localStorage.getItem(PAYMENT_NEEDS_REVIEW_KEY) === '1') {
      window.__paymentNeedsManualReview = true;
      const banner = document.getElementById('success-banner');
      if (banner) {
        banner.innerHTML = unmatchedPaymentMsg();
        banner.style.display = 'block';
      }
    }
  } catch(e) {}

  // Restore the guest "create a free account to unlock your purchase" banner
  // across reloads — see the anonymous-branch ?paid=true handling and
  // PENDING_PURCHASE_KEY. Runs before Firebase loads, same as the
  // manual-review restore above. Guarded explicitly against
  // PAYMENT_NEEDS_REVIEW_KEY so precedence holds regardless of block order: a
  // payment that failed to match must keep showing "don't pay again," never
  // "create an account."
  try {
    if (localStorage.getItem(PENDING_PURCHASE_KEY) === '1' && localStorage.getItem(PAYMENT_NEEDS_REVIEW_KEY) !== '1') {
      window.__pendingPurchaseShown = true;
      const banner = document.getElementById('success-banner');
      if (banner) {
        banner.innerHTML = pendingPurchaseMsg();
        banner.style.display = 'block';
      }
    }
  } catch(e) {}

  function loadFirebase() {
  (async function() {
  try {
    // IMPORTANT: app, auth, and (lazily, via ensureFirestore below) firestore
    // must ALL come from this same modular (v9) bundle family (NOT compat
    // firebase.app()/firebase.auth()). Two failed attempts proved this
    // empirically, live:
    //   1. Mixing compat app/auth with a separately-loaded modular Firestore
    //      bundle while firebase-firestore-compat.js was still on the page:
    //      that compat script had registered a 'firestore' component on the
    //      compat app using ITS OWN bundled Firestore classes, so
    //      getFirestore(app,'default') resolved through THAT factory and
    //      returned an instance of the wrong bundle's Firestore class --
    //      failing the modular bundle's `instanceof Firestore` checks in
    //      doc()/collection() with "Expected first argument to collection()
    //      to be a CollectionReference, a DocumentReference or
    //      FirebaseFirestore".
    //   2. Removing that compat script "fixed" #1 but broke it differently:
    //      "Service firestore is not available" -- because compat
    //      firebase-app-compat.js bundles its OWN internal copy of
    //      @firebase/app with its OWN component registry, entirely separate
    //      from the one the dynamically-imported modular Firestore bundle
    //      self-registers into. Two separate bundle graphs do not share
    //      component registrations -- there is no public bridge for it.
    // The fix: app, auth, and firestore are ALL the modular (v9) SDK from the
    // same gstatic firebasejs/10.12.0 family, sharing one registry and one
    // set of classes. `auth` is therefore a MODULAR Auth instance, and
    // `fbAuth` exposes the modular auth function set
    // (signInWithEmailAndPassword(auth,...), onAuthStateChanged(auth,...),
    // getIdTokenResult(user,...), sendEmailVerification(user), etc. -- see
    // each call site for v9-style usage). Compat firebase.initializeApp /
    // firebase.auth() are no longer used anywhere in this file.
    //
    // Loading firestore separately/later (ensureFirestore, reusing this same
    // `firebaseApp` instance) rather than in this initial Promise.all was
    // verified live to still share the registry correctly: an unauthenticated
    // getDoc() against the lazily-loaded `db` returns the backend's
    // "permission-denied" (proof the modular Firestore bundle found and
    // registered against this app), not the client-side registry-collision
    // errors from #1/#2 above.
    const [{ initializeApp }, authMod] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js')
    ]);

    firebaseApp = initializeApp(firebaseConfig);
    auth   = authMod.getAuth(firebaseApp);
    fbAuth = authMod;

    firebaseReady = true;
    initAuthListener();
    checkPaymentSuccess();
  } catch(e) {
    console.warn('Firebase not configured yet. Auth features disabled.', e);
    try { endDashPending(); } catch (e2) {}   // (18 Dec 2026) no answer will come: show the dashboard as before
  }
  })();
  }
  if ('requestIdleCallback' in window) {
    requestIdleCallback(loadFirebase, { timeout: 2000 });
  } else {
    setTimeout(loadFirebase, 1);
  }
});

// ── Bfcache / Stripe back-button handler ──────────────────────────────────────
// When the user navigates back from Stripe (browser back button OR Stripe's
// own in-page × / back arrow), the browser may restore this page from the
// back-forward cache (bfcache) with event.persisted === true.  If the auth
// modal was left open on the "Redirecting to secure checkout…" spinner, it
// would remain frozen in that state — the user looks logged in but broken.
//
// This handler fires before onAuthStateChanged can re-run, so:
//   1. It clears the checkout intent (prevents onAuthStateChanged resuming
//      checkout automatically — the user chose to leave Stripe).
//   2. It closes the modal so the page renders in a clean, logged-in state.
//
// The Stripe Payment Link has no configurable cancel_url (it's a hosted link,
// not a Checkout Session), so browser back is the only exit path — both the
// browser back button and Stripe's own navigation button go through bfcache.
window.addEventListener('pageshow', function(e) {
  if (!e.persisted) return;
  // Abandon any pending checkout intent — the user left Stripe voluntarily.
  window.__pendingCheckout = false;
  window.__checkoutHop = false;
  try { sessionStorage.removeItem('cca_checkout_intent'); } catch (_) {}
  try { sessionStorage.removeItem('cca_checkout_product'); } catch (_) {}
  // A redirect still armed on its 1 s timer must not fire into the restored page.
  try { checkoutCancelled = true; if (typeof _checkoutGoTimer !== 'undefined' && _checkoutGoTimer) { clearTimeout(_checkoutGoTimer); _checkoutGoTimer = null; } } catch (_) {}
  // Unconditionally reset the modal on bfcache restore — don't rely on
  // classList.contains('show') which can be unreliable mid-restore. The
  // page was mid-checkout when it left, so any modal state is stale.
  try {
    const modal = document.getElementById('auth-modal');
    if (!modal) return;
    modal.classList.remove('show');
    document.body.style.overflow = '';
    const formArea  = document.getElementById('auth-form-area');
    const loadingEl = document.getElementById('auth-loading');
    const welcomeEl = document.getElementById('auth-welcome');
    const errEl     = document.getElementById('auth-error');
    if (formArea)  formArea.style.display  = 'block';
    if (loadingEl) loadingEl.style.display = 'none';
    if (welcomeEl) welcomeEl.style.display = 'none';
    if (errEl)     { errEl.style.display = 'none'; errEl.textContent = ''; }
  } catch (_) {}
  // Proactively delete the checkout_intents/{uid} Firestore doc so that if
  // the user clicks buy again, /pre-checkout returns ok:true rather than
  // recent_session — which would show the "in progress" banner on what is
  // actually a fresh checkout attempt after abandoning Stripe.
  try {
    if (window.__fs && typeof db !== 'undefined' && currentUser) {
      window.__fs.deleteDoc(
        window.__fs.doc(db, 'checkout_intents', currentUser.uid)
      ).catch(function() {});
    }
  } catch (_) {}
});

// Lazily loads the modular Firestore SDK and points it at this project's
// custom-named "default" database (see the big `db` comment above).
// Memoized so concurrent callers (e.g. the auth-state listener and a login
// submission racing each other) share one in-flight import instead of
// fetching the bundle twice.
function ensureFirestore() {
  if (db) return Promise.resolve();
  if (!firestoreLoadPromise) {
    firestoreLoadPromise = import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js')
      .then(fsMod => {
        db = fsMod.getFirestore(firebaseApp, 'default');
        window.__fs = fsMod;
      })
      .catch(e => {
        firestoreLoadPromise = null; // allow retry on next call
        throw e;
      });
  }
  return firestoreLoadPromise;
}

// ═══════════════════════════════════════
// BANK SOURCE (Stage B2 of the bank move, Oct 2026)
// ═══════════════════════════════════════
// The paid CCAR-F bank (500 items) and the five lessons live ONLY in Firestore
// (bank_ccar, one document per domain; lessons_ccar, one per module), readable
// by an account whose ID token carries enrolled:true or products.ccar:true
// (firestore.rules). Their source of truth is the private repository
// cca-question-banks; nothing paid is bundled in this file any more. Every
// enrolled mode and the lessons await activeBank(); the free surfaces (Quick
// Sprint and the Focused preview for visitors who are not enrolled) draw from
// the FREE_POOL literal further down and never touch Firestore. A failed read
// is retried three times with backoff; after that the visitor sees "Couldn't
// load your questions." with a Retry button, and ONE GA4 event bank_load_error
// (error_code, attempts, provider) is sent. Stage A (bank_shadow) and Stage B1
// (bank_fallback) are retired; their reads are in the Build Schedule.
const bankCache = {};      // product -> Promise<items[]>
const lessonsCache = {};   // product -> Promise<modules[]>

// Reads bank_<product> into one array in bank order (each item carries its
// bank index i). The promise is cached per product so concurrent callers share
// one read; a failure clears the cache so the next call can retry.
function loadBank(product) {
  if (!bankCache[product]) {
    bankCache[product] = (async () => {
      await ensureFirestore();
      const fs = window.__fs;
      const snap = await fs.getDocs(fs.collection(db, 'bank_' + product));
      const items = [];
      snap.forEach(d => { const data = d.data() || {}; (data.items || []).forEach(it => items.push(it)); });
      items.sort((a, b) => a.i - b.i);
      if (!items.length) throw Object.assign(new Error('empty bank'), { code: 'empty-bank' });
      return items;
    })().catch(e => { delete bankCache[product]; throw e; });
  }
  return bankCache[product];
}

// Reads lessons_<product> into an array of {title, content} in module order.
// Same caching and retry shape as loadBank().
function loadLessons(product) {
  if (!lessonsCache[product]) {
    lessonsCache[product] = (async () => {
      await ensureFirestore();
      const fs = window.__fs;
      const snap = await fs.getDocs(fs.collection(db, 'lessons_' + product));
      const mods = [];
      snap.forEach(d => { const data = d.data() || {}; mods.push({ order: data.order, title: data.title, content: data.content }); });
      mods.sort((a, b) => a.order - b.order);
      if (!mods.length) throw Object.assign(new Error('empty lessons'), { code: 'empty-lessons' });
      return mods;
    })().catch(e => { delete lessonsCache[product]; throw e; });
  }
  return lessonsCache[product];
}

const BANK_LOAD_TIMEOUT_MS = 8000;
const BANK_LOAD_RETRIES = 3;                     // retries after the first read: four reads in all
const BANK_LOAD_BACKOFF_MS = [1000, 2000, 4000]; // wait before retry 1, 2 and 3
const LESSONS_EXPECTED = 5;
const activeBankPromises = {};  // product -> Promise<{bank, lessons, source}>, one load per session; cleared on final failure so Retry starts afresh
const loadedBankCounts = {};    // product -> per-domain item counts from the loaded bank (domainQuestionCount() prefers these)
function withTimeout(p, ms, code) {
  return new Promise(function (resolve, reject) {
    const t = setTimeout(function () { reject(Object.assign(new Error('timeout'), { code: code })); }, ms);
    p.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
  });
}
function sleepMs(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function providerOf(user) {
  try { return (user && user.providerData && user.providerData.length) ? user.providerData.map(function (x) { return x.providerId; }).sort().join('+') : 'none'; } catch (e) { return 'unknown'; }
}
function bankExpectedItems(product) {
  const table = product === 'ccdv' ? CCDV_BANK_DOMAIN_COUNTS : BANK_DOMAIN_COUNTS;
  try { return Object.keys(table).reduce(function (n, k) { return n + table[k]; }, 0); } catch (e) { return 500; }
}
function bankLoadError(code, attempts) {
  try { if (typeof gtag !== 'undefined') gtag('event', 'bank_load_error', { error_code: String(code || 'none').slice(0, 40), attempts: attempts, provider: providerOf(currentUser) }); } catch (e) {}
  try { window.__bankLoadError = { error_code: String(code || 'none'), attempts: attempts }; } catch (e) {}
}
// One read of the bank and the lessons, with a timeout and a shape check.
async function loadActiveBankOnce(product) {
  // Only CCAR-F has lessons; the CCDV-F read is the bank alone.
  const hasLessons = product === 'ccar';
  const loaded = await withTimeout(Promise.all([loadBank(product), hasLessons ? loadLessons(product) : Promise.resolve([])]), BANK_LOAD_TIMEOUT_MS, 'timeout');
  const bank = loaded[0], mods = loaded[1];
  const transitionBankCounts = [400, 500]; // transition allowance (28 Oct 2026, corrected): the previous bank size and the expanded bank size are both accepted alongside the count-table total, so the 500-item banks can be served before the launch copy that re-stamps the table is live; remove in the clean-up commit after launch
  if ((bank.length !== bankExpectedItems(product) && !transitionBankCounts.includes(bank.length)) || (hasLessons && mods.length !== LESSONS_EXPECTED)) throw Object.assign(new Error('bad count'), { code: 'bad-count' });
  if (!bank.every(function (q) { return q && typeof q.q === 'string' && Array.isArray(q.o) && q.a !== undefined; })) throw Object.assign(new Error('bad item'), { code: 'bad-item' });
  return { bank: bank, lessons: mods, source: 'firestore' };
}
// Resolves to the loaded bank and lessons. Retries three times with backoff,
// then reports bank_load_error once and rejects; the next call starts a fresh
// load (the Retry button). Shared by startTest() for every enrolled mode and
// by the lessons renderer; prefetched from markEnrolled().
function activeBank(product) {
  product = product === 'ccdv' ? 'ccdv' : 'ccar';
  if (!activeBankPromises[product]) {
    const p = (async function () {
      // (A) Never read the paid bank without an entitled session: wait for the
      // first auth state, then refuse at once, with no retry and no event.
      await whenAuthSettled();
      if (!currentUser || !owns(product)) throw Object.assign(new Error('not entitled'), { code: 'not-entitled' });
      let lastErr = null, attemptsMade = 0;
      for (let attempt = 1; attempt <= 1 + BANK_LOAD_RETRIES; attempt++) {
        attemptsMade = attempt;
        try {
          const r = await loadActiveBankOnce(product);
          const counts = {};
          r.bank.forEach(function (q) { counts[q.d] = (counts[q.d] || 0) + 1; });
          loadedBankCounts[product] = counts;
          try { window.__bankSource = 'firestore'; window.__bankAttempts = attempt; } catch (e) {}
          try { renderDomainDrillPicker(); } catch (e) {}
          return r;
        } catch (e) {
          lastErr = e;
          // (A) A rules denial does not change by waiting: fail at once.
          if (e && e.code === 'permission-denied') break;
          if (attempt <= BANK_LOAD_RETRIES) await sleepMs(BANK_LOAD_BACKOFF_MS[attempt - 1] || 4000);
        }
      }
      bankLoadError((lastErr && (lastErr.code || lastErr.name)) || 'unknown', attemptsMade);
      throw lastErr || new Error('bank load failed');
    })();
    activeBankPromises[product] = p;
    p.catch(function () { if (activeBankPromises[product] === p) activeBankPromises[product] = null; });
  }
  return activeBankPromises[product];
}
// The error box: "Couldn't load your questions." with a Retry button. Built
// in script so the page markup does not change; null-guarded for pages that
// have no dashboard (the diagnostic loads this file for its modal only).
const BANK_LOAD_ERROR_TEXT = 'Couldn\u2019t load your questions.';
// Returns the box markup; the caller wires the Retry button with a listener
// (no inline script, so the mode name never has to be escaped into an attribute).
function bankLoadErrorHtml() {
  return '<div class="bank-load-error" role="alert" style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin:0 0 20px;padding:14px 18px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);font-family:-apple-system,system-ui,\'Segoe UI\',sans-serif;font-size:.95rem;color:var(--text)"><span>' + BANK_LOAD_ERROR_TEXT + '</span><button type="button" class="btn-secondary btn-sm bank-load-retry">Retry</button></div>';
}
function wireBankLoadRetry(container, onRetry) {
  const btn = container && container.querySelector('.bank-load-retry');
  if (btn) btn.onclick = onRetry;
}
function showBankLoadError(type, product) {
  const dash = document.getElementById('dashboard-section');
  if (!dash) { console.warn('[bank] load failed and no dashboard to report it on'); return; }
  showSection('dashboard');
  let box = document.getElementById('bank-load-error');
  if (!box) {
    box = document.createElement('div');
    box.id = 'bank-load-error';
    const grid = dash.querySelector('.dash-grid');
    (grid ? grid.parentNode : dash).insertBefore(box, grid || dash.firstChild);
  }
  box.innerHTML = bankLoadErrorHtml();
  wireBankLoadRetry(box, function () { hideBankLoadError(); startTest(type, product); });
  box.style.display = '';
}
function hideBankLoadError() { const box = document.getElementById('bank-load-error'); if (box) box.style.display = 'none'; }

// ═══════════════════════════════════════
// UNSEEN FIRST (Dec 2026)
// ═══════════════════════════════════════
// A buyer's paid draws prefer the questions that buyer has not answered yet,
// so the 500 items of a bank are met once before any of them comes back. The
// free surfaces (the logged-out Quick Sprint and Focused preview) are not part
// of this: they never reach any function below.
//
// What is kept, per account and per product (a bundle owner has two records):
//   bank  the item numbers (the bank's own i field) answered in the current
//         pass through the whole bank. Quick Sprint, Focused Session and Deep
//         Practice draw against it. It starts again only when every item of
//         the bank has been answered.
//   dom   the same, per domain. A domain drill and each domain's seats in the
//         full exam draw against it, so the exam keeps its exact quota and
//         prefers unseen items inside every domain. A domain starts again only
//         when every item of that domain has been answered.
// An item counts as seen when the buyer ANSWERS it in an attempt, whether or
// not the attempt is submitted; an item that was only displayed does not count.
//
// Where: Firestore users/{uid}/attempts/seen-<product> (kind: 'seen'; no
// takenAt and no domainScores, so the Progress query never returns it, and
// loadProgress() skips it by id and by kind as well), with a copy in this
// browser (localStorage cca_seen_<product>_<uid>) that is written at every
// answer. The two are merged pool by pool: the copy on the later pass wins,
// and on the same pass the two lists are joined. Nothing stored is ever
// replaced by this page's list alone. EVERY write joins first: the browser
// copy is read again and joined before it is written (every tab of a browser
// shares it), and the Firestore record is read again and joined before it is
// written, inside one Firestore transaction, so two saves in the same instant
// cannot replace one another. A draw and an answer also take in the browser
// copy first, so two tabs of the same browser see each other's answers at once.
//
// Safety: nothing here can stop a test from starting. A test start waits for
// the record at most SEEN_WAIT_MS after the bank is ready. If the record
// cannot be read, the browser copy is used; if there is none, or the new draw
// returns a wrong count, a duplicate or an item from the wrong pool, startTest
// runs the plain random draw it has always run. Each such case sends ONE GA4
// event, seen_fallback (reason, product, mode, used). SEEN_ENABLED = false
// turns the whole block off.
const SEEN_ENABLED = true;
const SEEN_WAIT_MS = 1500;          // longest a test start waits for the record once the bank is ready
const SEEN_READ_TIMEOUT_MS = 6000;  // one read of the record
const SEEN_SAVE_TIMEOUT_MS = 12000; // one save of the record (a read and a write in one transaction)
const SEEN_MAX_IDS = 5000;          // a stored list longer than this is not ours: read as empty
const seenStates = {};              // uid:product -> state, for this page
const seenLoads = {};               // uid:product -> Promise<state>: one Firestore read per page and product

function seenFallback(reason, product, mode, used) {
  try { if (typeof gtag !== 'undefined') gtag('event', 'seen_fallback', { reason: String(reason || 'unknown').slice(0, 40), product: product || 'ccar', mode: String(mode || 'none').slice(0, 40), used: used || 'random' }); } catch (e) {}
  try { window.__seenFallback = { reason: String(reason || 'unknown'), product: product || 'ccar', mode: String(mode || 'none'), used: used || 'random', n: ((window.__seenFallback && window.__seenFallback.n) || 0) + 1 }; } catch (e) {}
}
function seenKey(uid, product) { return uid + ':' + product; }
function seenLocalKey(uid, product) { return 'cca_seen_' + product + '_' + uid; }
function seenDocId(product) { return 'seen-' + product; }
function seenRef(uid, product) { return window.__fs.doc(db, 'users', uid, 'attempts', seenDocId(product)); }
// The name a domain is stored under: its drill slug (a name, never a position).
function seenDomainSlug(product, key) {
  const list = product === 'ccdv' ? CCDV_DOMAINS : DOMAIN_DRILL_DOMAINS;
  const d = list.find(function (x) { return x.key === key; });
  return d ? d.slug : String(key);
}
function seenIdList(v) {
  const out = [];
  if (!Array.isArray(v) || v.length > SEEN_MAX_IDS) return out;
  v.forEach(function (n) { if (typeof n === 'number' && isFinite(n) && n >= 0 && Math.floor(n) === n) out.push(n); });
  return out;
}
function seenPassNo(v) { return (typeof v === 'number' && isFinite(v) && v > 0) ? Math.floor(v) : 0; }
// A stored record (Firestore data or the parsed browser copy) as sets. Anything
// missing or malformed reads as empty; it never throws.
function seenParse(raw) {
  const out = { bank: new Set(), bankPass: 0, dom: {}, domPass: {} };
  if (!raw || typeof raw !== 'object') return out;
  seenIdList(raw.bank).forEach(function (n) { out.bank.add(n); });
  out.bankPass = seenPassNo(raw.bankPass);
  const dom = (raw.dom && typeof raw.dom === 'object' && !Array.isArray(raw.dom)) ? raw.dom : {};
  Object.keys(dom).slice(0, 40).forEach(function (slug) { out.dom[slug] = new Set(seenIdList(dom[slug])); });
  const dp = (raw.domPass && typeof raw.domPass === 'object' && !Array.isArray(raw.domPass)) ? raw.domPass : {};
  Object.keys(dp).slice(0, 40).forEach(function (slug) { out.domPass[slug] = seenPassNo(dp[slug]); });
  return out;
}
// The state as plain data, in a fixed order (empty lists and zero passes left out), for storing and for comparing.
function seenPlain(st) {
  const num = function (a, b) { return a - b; };
  const dom = {}, domPass = {};
  Object.keys(st.dom).sort().forEach(function (slug) { if (st.dom[slug] && st.dom[slug].size) dom[slug] = Array.from(st.dom[slug]).sort(num); });
  Object.keys(st.domPass).sort().forEach(function (slug) { if (st.domPass[slug] > 0) domPass[slug] = st.domPass[slug]; });
  return { v: 1, bank: Array.from(st.bank).sort(num), bankPass: st.bankPass || 0, dom: dom, domPass: domPass };
}
// Merges `other` into `st`, pool by pool: the copy on the later pass wins; on
// the same pass the two lists are joined.
function seenMergeInto(st, other) {
  if (other.bankPass > st.bankPass) { st.bank = new Set(other.bank); st.bankPass = other.bankPass; }
  else if (other.bankPass === st.bankPass) other.bank.forEach(function (n) { st.bank.add(n); });
  const slugs = {};
  Object.keys(other.dom).concat(Object.keys(other.domPass)).forEach(function (s) { slugs[s] = 1; });
  Object.keys(slugs).forEach(function (slug) {
    const op = other.domPass[slug] || 0, sp = st.domPass[slug] || 0, os = other.dom[slug] || new Set();
    if (op > sp) { st.dom[slug] = new Set(os); st.domPass[slug] = op; }
    else if (op === sp) { if (!st.dom[slug]) st.dom[slug] = new Set(); os.forEach(function (n) { st.dom[slug].add(n); }); }
  });
}
function seenHasAny(st) {
  if (st.bank.size || st.bankPass) return true;
  return Object.keys(st.dom).some(function (s) { return st.dom[s] && st.dom[s].size; }) || Object.keys(st.domPass).some(function (s) { return st.domPass[s] > 0; });
}
function seenLocalRead(uid, product) {
  try { const s = localStorage.getItem(seenLocalKey(uid, product)); return s ? seenParse(JSON.parse(s)) : null; } catch (e) { return null; }
}
// Joins the browser copy into this page's state: what another tab of this
// browser has recorded since this page last looked. Never throws.
function seenLocalPull(st) {
  try { const local = seenLocalRead(st.uid, st.product); if (local) seenMergeInto(st, local); } catch (e) {}
}
// Writes the browser copy. The stored copy is joined in first, so a tab never
// writes its own list over the answers another tab has stored.
function seenLocalWrite(st) {
  seenLocalPull(st);
  try { localStorage.setItem(seenLocalKey(st.uid, st.product), JSON.stringify(seenPlain(st))); return true; } catch (e) { return false; }
}
// The state of one account and product for this page, seeded from the browser copy.
function seenStateFor(uid, product) {
  const k = seenKey(uid, product);
  if (!seenStates[k]) {
    const st = { uid: uid, product: product, bank: new Set(), bankPass: 0, dom: {}, domPass: {}, server: false, dirty: false, rev: 0, saving: false, saveAgain: null };
    const local = seenLocalRead(uid, product);
    if (local) seenMergeInto(st, local);
    seenStates[k] = st;
  }
  return seenStates[k];
}
// Forgets what this page holds (sign-out). The browser copy and the record stay.
function seenForgetAll() {
  Object.keys(seenStates).forEach(function (k) { delete seenStates[k]; });
  Object.keys(seenLoads).forEach(function (k) { delete seenLoads[k]; });
}
// Reads the record once per page and product and merges it with the browser
// copy. Always resolves: to the state (st.server says whether the read
// succeeded) or to null when nobody entitled is signed in. A failed read is
// not cached, so the next call tries again.
function loadSeen(product) {
  product = product === 'ccdv' ? 'ccdv' : 'ccar';
  const user = currentUser;
  if (!SEEN_ENABLED || !user || !owns(product)) return Promise.resolve(null);
  const k = seenKey(user.uid, product);
  if (!seenLoads[k]) {
    const st = seenStateFor(user.uid, product);
    const p = (async function () {
      try {
        await ensureFirestore();
        const snap = await withTimeout(window.__fs.getDoc(seenRef(st.uid, product)), SEEN_READ_TIMEOUT_MS, 'timeout');
        const remote = seenParse(snap.exists() ? snap.data() : null);
        const before = JSON.stringify(seenPlain(remote));
        seenMergeInto(st, remote);
        st.server = true;
        seenLocalWrite(st);
        // Answers this browser recorded that never reached Firestore (a closed tab, a failed write) go up now.
        if (JSON.stringify(seenPlain(st)) !== before) { st.dirty = true; seenSave(st, 'sync'); }
      } catch (e) { st.server = false; }
      return st;
    })();
    seenLoads[k] = p;
    p.then(function (s) { if (!s.server && seenLoads[k] === p) delete seenLoads[k]; });
  }
  // The Firestore read happens once per page; the browser copy is joined in at
  // every call, so the state handed out includes what other tabs have stored.
  return seenLoads[k].then(function (s) { if (s) seenLocalPull(s); return s; });
}
function seenPrefetch() {
  try { ['ccar', 'ccdv'].forEach(function (p) { if (owns(p)) loadSeen(p); }); } catch (e) {}
}
// Writes the state to the browser copy and to Firestore. Never awaited by the
// caller: the results screen and the dashboard do not wait for it.
// The stored record is NEVER replaced by this page's list alone: at every save
// the record is read again and joined with this page's list and with the
// browser copy, and the joined list is what is written (another tab, or a page
// left open elsewhere, may have saved since this page last read). The read and
// the write are ONE Firestore transaction: if the record changes between the
// two (another tab saving in the same instant), Firestore runs the function
// again on the new record. The function only ever joins, so running it twice
// is safe. If the save fails, nothing is written; the answers stay in the
// browser copy and go up at the next save or page load.
// One save at a time per record on a page: a save asked for while one is under
// way waits for it and then runs once, with everything recorded by then (two
// saves of the same page would only get in each other's way).
function seenSave(st, mode) {
  if (!st) return;
  seenLocalWrite(st);
  if (!SEEN_ENABLED || !currentUser || currentUser.uid !== st.uid) return;
  const mine = function () { return !!currentUser && currentUser.uid === st.uid; };
  if (st.saving) { st.saveAgain = mode; return; }
  st.saving = true;
  (async function () {
    await ensureFirestore();
    const fs = window.__fs, ref = seenRef(st.uid, st.product);
    let rev = -1;
    await withTimeout(fs.runTransaction(db, async function (tx) {
      const snap = await tx.get(ref);
      if (!mine()) return;   // signed out (or another account) while the read was under way: write nothing
      seenMergeInto(st, seenParse(snap.exists() ? snap.data() : null));
      st.server = true;
      seenLocalWrite(st);   // joins the browser copy once more, just before the write
      rev = st.rev;
      tx.set(ref, Object.assign(seenPlain(st), { kind: 'seen', product: st.product, updatedAt: fs.serverTimestamp() }));
    }), SEEN_SAVE_TIMEOUT_MS, 'timeout');
    if (st.rev === rev) st.dirty = false;
  })().catch(function () {
    if (!mine()) return;   // a save cut short by a sign-out is not a fault to count
    seenFallback('write', st.product, mode, 'local');
  }).then(function () {
    st.saving = false;
    if (st.saveAgain !== null) { const again = st.saveAgain; st.saveAgain = null; seenSave(st, again); }
  });
}
// The state a draw may use. Waits for the record at most SEEN_WAIT_MS; `use`
// is false when there is nothing to draw against (the plain random draw runs).
async function seenForDraw(product, mode) {
  const user = currentUser;
  if (!SEEN_ENABLED || !user) return { st: null, use: false };
  let st = await Promise.race([loadSeen(product), sleepMs(SEEN_WAIT_MS).then(function () { return null; })]);
  if (!st) st = seenStates[seenKey(user.uid, product)] || null;
  if (!st) { seenFallback('read', product, mode, 'random'); return { st: null, use: false }; }
  seenLocalPull(st);   // what another tab of this browser has answered since
  if (st.server) return { st: st, use: true };
  if (seenHasAny(st)) { seenFallback('read', product, mode, 'local'); return { st: st, use: true }; }
  seenFallback('read', product, mode, 'random');
  return { st: st, use: false };
}
// True when every numbered item of `pool` is in `set`.
function seenCovers(set, pool) {
  let n = 0;
  for (const q of pool) { if (typeof q.i === 'number') { if (!set.has(q.i)) return false; n++; } }
  return n > 0;
}
// The lists a draw avoids. A pool that is already fully seen (possible after a
// merge or a retirement) starts its next pass here, before the draw.
function seenBankSet(st, pool) {
  if (seenCovers(st.bank, pool)) { st.bank = new Set(); st.bankPass = (st.bankPass || 0) + 1; st.dirty = true; st.rev++; }
  return st.bank;
}
function seenDomSet(st, key, pool) {
  const slug = seenDomainSlug(st.product, key);
  if (!st.dom[slug]) st.dom[slug] = new Set();
  if (seenCovers(st.dom[slug], pool)) { st.dom[slug] = new Set(); st.domPass[slug] = (st.domPass[slug] || 0) + 1; st.dirty = true; st.rev++; }
  return st.dom[slug];
}
// n items of `cands`: the unseen ones first (shuffled), then, only if they run
// out, seen ones (shuffled). An item without a number counts as unseen.
function seenPick(cands, n, set) {
  const fresh = [], old = [];
  cands.forEach(function (q) { ((typeof q.i === 'number' && set.has(q.i)) ? old : fresh).push(q); });
  return shuffleArray(fresh).concat(shuffleArray(old)).slice(0, n);
}
// The unseen-first draw for a paid mode, checked before it is returned. Returns
// null (after one seen_fallback event) when anything is off; the caller then
// runs the plain random draw.
function seenDraw(type, pool, count, product, drill, st) {
  try {
    let out;
    const quota = (type === 'full') ? domainQuota(count, productDef(product).domains) : null;
    if (quota) {
      // Same shape as stratifiedDraw(): each domain fills its own seats, so the quota is untouched.
      out = [];
      for (const row of quota) {
        const dpool = pool.filter(function (q) { return q.d === row.key; });
        out.push.apply(out, seenPick(dpool, row.n, seenDomSet(st, row.key, dpool)));
      }
      if (out.length < count) {
        const taken = new Set(out);
        out.push.apply(out, shuffleArray(pool.filter(function (q) { return !taken.has(q); })).slice(0, count - out.length));
      }
      out = shuffleArray(out);
    } else if (drill) {
      out = shuffleArray(mrCapTake(seenPick(pool, pool.length, seenDomSet(st, drill.key, pool)), count, mrPracticeCap(type, product, count)));   // MR MOCK: at most 15% multiple-response in CCAR-F practice
    } else {
      out = shuffleArray(mrCapTake(seenPick(pool, pool.length, seenBankSet(st, pool)), count, mrPracticeCap(type, product, count)));   // MR MOCK: at most 15% multiple-response in CCAR-F practice
    }
    // The checks: right count, no item twice, every item from the right pool, exam quota exact.
    const want = Math.min(count, pool.length);
    let bad = null;
    if (!Array.isArray(out) || out.length !== want) bad = 'count';
    else if (new Set(out).size !== out.length || new Set(out.map(function (q) { return q.q; })).size !== out.length) bad = 'duplicate';
    else {
      const inPool = new Set(pool);
      if (!out.every(function (q) { return inPool.has(q) && (!drill || q.d === drill.key); })) bad = 'pool';
      else if (quota && quota.every(function (row) { return pool.filter(function (q) { return q.d === row.key; }).length >= row.n; })) {
        const per = {};
        out.forEach(function (q) { per[q.d] = (per[q.d] || 0) + 1; });
        if (!quota.every(function (row) { return (per[row.key] || 0) === row.n; })) bad = 'pool';
      }
    }
    if (bad) { seenFallback('draw_' + bad, product, type, 'random'); return null; }
    return out;
  } catch (e) { seenFallback('draw_error', product, type, 'random'); return null; }
}
// What an attempt needs to record its answers: the state, and the item numbers
// of the bank and of each domain as loaded for this attempt.
function seenContext(st, bank) {
  const c = { st: st, bankIds: [], domIds: {}, slugs: {}, done: {}, againBank: [], againDom: {} };
  bank.forEach(function (q) {
    if (typeof q.i !== 'number') return;
    c.bankIds.push(q.i);
    (c.domIds[q.d] || (c.domIds[q.d] = [])).push(q.i);
    if (!c.slugs[q.d]) c.slugs[q.d] = seenDomainSlug(st.product, q.d);
  });
  return c;
}
// Records question `idx` of attempt `t` as seen, once per attempt, in the bank
// list and in its domain's list. A list that becomes complete starts its next
// pass at that moment, keeping only the items this attempt showed for a second
// time (they belong to the new pass). Written to the browser copy at once.
function seenMark(t, idx) {
  try {
    const c = t && t.seenCtx;
    if (!c) return;
    const q = t.questions[idx];
    if (!q || typeof q.i !== 'number' || c.done[q.i]) return;
    c.done[q.i] = true;
    const st = c.st, has = function (set) { return function (n) { return set.has(n); }; };
    // Another tab of this browser may have recorded answers, or started a new
    // pass, since this attempt began: join the browser copy in first, so this
    // answer is added to what is stored now. If a pass moved on meanwhile, the
    // items this attempt had noted as second showings belonged to the old pass.
    const bankPassWas = st.bankPass || 0, domPassWas = Object.assign({}, st.domPass);
    seenLocalPull(st);
    if ((st.bankPass || 0) !== bankPassWas) c.againBank = [];
    Object.keys(st.domPass).forEach(function (s) { if ((st.domPass[s] || 0) !== (domPassWas[s] || 0)) c.againDom[s] = []; });
    if (st.bank.has(q.i)) c.againBank.push(q.i);
    else {
      st.bank.add(q.i);
      if (c.bankIds.length && c.bankIds.every(has(st.bank))) { st.bank = new Set(c.againBank); st.bankPass = (st.bankPass || 0) + 1; }
    }
    const slug = c.slugs[q.d] || seenDomainSlug(st.product, q.d), ids = c.domIds[q.d] || [];
    if (!st.dom[slug]) st.dom[slug] = new Set();
    if (!c.againDom[slug]) c.againDom[slug] = [];
    if (st.dom[slug].has(q.i)) c.againDom[slug].push(q.i);
    else {
      st.dom[slug].add(q.i);
      if (ids.length && ids.every(has(st.dom[slug]))) { st.dom[slug] = new Set(c.againDom[slug]); st.domPass[slug] = (st.domPass[slug] || 0) + 1; }
    }
    st.dirty = true; st.rev++;
    seenLocalWrite(st);
  } catch (e) {}
}
// End of an attempt (finished or left): every answered question is recorded,
// then the record is saved without being waited for.
function seenFlush(t, mode) {
  try {
    const c = t && t.seenCtx;
    if (!c) return;
    t.answers.forEach(function (a, i) { if (isAnswered(a)) seenMark(t, i); });
    if (c.st.dirty) seenSave(c.st, mode);
  } catch (e) {}
}
// ═══════════════════════════════════════
// QUESTION LIST (18 Dec 2026)
// ═══════════════════════════════════════
// "All 500 questions": the owner of a product can look through its whole bank
// on the dashboard, grouped by exam domain, and open any one question in the
// practice screen. The way in is a card, "All 500 questions", made here with
// the markup and the classes of the practice-mode cards and placed first in
// the card row of an owned product (button "Browse all 500"); the list then
// takes the place of the cards, with "Back to practice modes" above it. A
// bundle owner has the card on both tabs. On the tab of a product the account
// does not own there is no card and no list.
//
// Who sees it: qlAllowed(). A signed-in account, after the first sign-in
// answer of the page, whose ID token says it owns the product (ownedProducts
// is written from the token by applyProductClaims(), or by markEnrolled()
// after a positive answer; never from a note kept in the browser). The rows
// themselves come from activeBank(), which the Firestore rules open to an
// owning token only, so a list cannot be filled for anyone else.
//
// What a row holds: its number in the list (1 to 500 by position: the
// product's domains in their usual order, bank order inside a domain), the
// bank's item number, the domain and about the first 100 characters of the
// question. Nothing else. The list's objects (qlData) and its markup never
// hold an answer, an option or an explanation; the only data attributes are
// the row number and the group number.
//
// Status: "Answered" or "Not yet", read from the seen record of UNSEEN FIRST
// (the current round through the bank, the same list the Progress line
// counts). No new storage. Where no usable record exists the status is left
// out. A question answered from the list is recorded as seen through the same
// seenMark() the practice modes use.
//
// Opening a row shows that one question in the practice screen. The answer
// and the explanation appear once the answer is complete (the reveal the free
// preview has always used; a multiple-response item reveals when the stated
// number of options is chosen). No attempt is saved: finishTest() is never
// reached for a list question, so readiness, attempt count and domain mastery
// on the Progress page do not move. The practice screen carries "Back to
// list" and "Next in list" in place of its own buttons, through one class on
// the section and three buttons made here; they are taken away again before
// any practice mode draws its first question (qlChrome()).
//
// QL_ENABLED = false turns the whole block off. Every call into this block
// from the code around it is wrapped, so a fault here cannot stop a practice
// mode, the dashboard or a sign-in.
const QL_ENABLED = true;
const QL_FIRST_CHARS = 100;                  // about this much of a question is shown in its row, cut at a word
let qlOpen = false;                          // the dashboard shows the list in place of the practice modes (the open tab's product)
let qlHostTag = '';                          // account and product the list on screen was built for
let qlPaintNo = 0;                           // a later paint makes the answer of an earlier one void
let qlChromeOn = false;                      // the practice screen carries the list's buttons
let qlRevealRow = 0;                         // a row to bring back into view once the list is on screen
const qlData = {};                           // account:product -> { rows, groups }; rows are { n, i, d, t } and nothing more
const qlExpanded = { ccar: {}, ccdv: {} };   // product -> { domain key: true } for the groups left open on this page

function qlAllowed(product) {
  try {
    if (!QL_ENABLED || !currentUser || !authKnown) return false;
    if (product !== 'ccar' && product !== 'ccdv') return false;
    if (product === 'ccdv' && !ccdvLive()) return false;
    return ownedProducts[product] === true && owns(product);
  } catch (e) { return false; }
}
function qlTag(product) { return currentUser ? currentUser.uid + ':' + product : ''; }
// The start of a question as plain text: tags and entities out, spaces
// joined, cut at a word at about QL_FIRST_CHARS characters.
function qlFirstLine(s) {
  let t = String(s == null ? '' : s).replace(/<[^>]*>/g, ' ');
  if (t.indexOf('&') !== -1) { try { const ta = document.createElement('textarea'); ta.innerHTML = t; t = ta.value; } catch (e) {} }
  t = t.replace(/\s+/g, ' ').trim();
  if (t.length <= QL_FIRST_CHARS) return t;
  const head = t.slice(0, QL_FIRST_CHARS + 1), sp = head.lastIndexOf(' ');
  return (sp > 60 ? head.slice(0, sp) : t.slice(0, QL_FIRST_CHARS)).replace(/[\s,;:.]+$/, '') + '\u2026';
}
// The order of the domain groups is the official exam guide's own (Domain 1,
// 2, ...), written here by the bank's domain key. CCAR-F exam guide version
// 1.1, blueprint table: Agentic Architecture 1, Tool Design 2, Claude Code
// Configuration 3, Prompt Engineering 4, Context Management 5. PROGRESS_DOMAINS
// is in the bank's own order, which has Tool Design fourth, so it is not used
// for the order here. CCDV-F exam guide version 1.1: Domains 1 to 8 as below,
// the order CCDV_DOMAINS also has. A domain missing from this table would be
// added after the listed ones, never dropped.
const QL_GUIDE_ORDER = {
  ccar: ['Agentic Architecture & Orchestration', 'Tool Design & MCP Integration', 'Claude Code Configuration', 'Prompt Engineering & Structured Output', 'Context Management & Reliability'],
  ccdv: ['Agents and Workflows', 'Applications and Integration', 'Claude Code', 'Eval, Testing, and Debugging', 'Model Selection and Optimization', 'Prompt and Context Engineering', 'Security and Safety', 'Tools and MCPs'],
};
// The rows and the domain groups of a loaded bank. Each row is built field by
// field: the bank item itself (with its answer and explanation) is never
// copied or kept here.
function qlRowsFor(product, bank) {
  const order = (QL_GUIDE_ORDER[product] || []).slice();
  (productDef(product).domains || []).forEach(function (d) { if (order.indexOf(d.key) === -1) order.push(d.key); });
  bank.forEach(function (q) { if (order.indexOf(q.d) === -1) order.push(q.d); });
  const rows = [], groups = [];
  order.forEach(function (key) {
    const g = { key: key, label: domainLabel(key), from: rows.length + 1, count: 0 };
    bank.forEach(function (q) {
      if (q.d !== key || typeof q.i !== 'number') return;
      rows.push({ n: rows.length + 1, i: q.i, d: key, t: qlFirstLine(q.q) });
      g.count++;
    });
    if (g.count) groups.push(g);
  });
  return { rows: rows, groups: groups };
}
function qlStylesOnce() {
  if (document.getElementById('ql-style')) return;
  const st = document.createElement('style');
  st.id = 'ql-style';
  const ui = "font-family:-apple-system,system-ui,'Segoe UI',sans-serif";
  st.textContent = '#dashboard-section.ql-on .container>.section-sub,#dashboard-section.ql-on .container>.dash-diagnostic-hint,#dashboard-section.ql-on .container>.dash-grid,#dashboard-section.ql-on #dash-product-foot,#dashboard-section.ql-on #dash-owner-line,#dashboard-section.ql-on .dash-exam-strip{display:none!important}'
    + '#ql-host{margin:0 0 48px}'
    + '.ql-intro{margin:0 0 16px;color:var(--text2);font-size:.95rem;line-height:1.55;text-wrap:balance}'
    + '.ql-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 14px}'
    + '.ql-tools button{' + ui + ';font-size:.85rem;font-weight:600;min-height:44px;padding:8px 14px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer}'
    + '.ql-count{' + ui + ';margin-left:auto;color:var(--text2);font-size:.9rem}'
    + '.ql-group{border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);margin:0 0 10px;overflow:hidden}'
    + '.ql-group h3{margin:0;font:inherit}'
    + '.ql-gbtn{display:grid;grid-template-columns:minmax(0,1fr) auto auto;column-gap:14px;row-gap:2px;align-items:center;width:100%;min-height:56px;padding:12px 16px;border:0;background:none;color:var(--text);font:inherit;font-weight:600;font-size:1rem;text-align:left;cursor:pointer}'
    + '.ql-gbtn:hover,.ql-row:hover{background:var(--surface2)}'
    + '.ql-gname{min-width:0;overflow-wrap:anywhere}'
    + '.ql-gcount{' + ui + ';color:var(--text2);font-weight:500;font-size:.85rem;white-space:nowrap}'
    + '.ql-chev{width:9px;height:9px;margin:0 4px 4px;border-right:2px solid var(--text3);border-bottom:2px solid var(--text3);transform:rotate(45deg)}'
    + '.ql-gbtn[aria-expanded="true"] .ql-chev{transform:rotate(225deg);margin:4px 4px 0}'
    + '.ql-rows{list-style:none;margin:0;padding:0;border-top:1px solid var(--border)}'
    + '.ql-rows[hidden]{display:none}'
    + '.ql-rows li{margin:0;padding:0;border-bottom:1px solid var(--border)}'
    + '.ql-rows li:last-child{border-bottom:0}'
    + '.ql-row{display:grid;grid-template-columns:3.2em minmax(0,1fr) auto;gap:4px 12px;align-items:center;width:100%;min-height:48px;padding:10px 16px;border:0;background:none;color:var(--text);font:inherit;font-size:.92rem;line-height:1.45;text-align:left;cursor:pointer}'
    + '.ql-num{' + ui + ';color:var(--text3);font-weight:600;font-variant-numeric:tabular-nums}'
    + '.ql-text{min-width:0;overflow-wrap:anywhere}'
    + '.ql-st{' + ui + ';font-size:.72rem;font-weight:700;letter-spacing:.3px;padding:3px 9px;border-radius:10px;white-space:nowrap;border:1px solid var(--border);color:var(--text3)}'
    + '.ql-st.ql-done{color:var(--green);border-color:rgba(45,122,95,.3);background:rgba(45,122,95,.08)}'
    + '.ql-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
    + '@media(max-width:560px){.ql-tools [data-ql="modes"]{flex-basis:100%}.ql-count{margin-left:0;flex-basis:100%}.ql-gbtn{grid-template-columns:minmax(0,1fr) auto}.ql-gcount{grid-column:1;grid-row:2;white-space:normal}.ql-chev{grid-column:2;grid-row:1 / span 2}.ql-row{grid-template-columns:2.6em minmax(0,1fr);padding:10px 12px}.ql-st{grid-column:2;justify-self:start}}'
    + '#test-section.ql-mode .test-header>button:not(#ql-back-top),#test-section.ql-mode #prev-btn,#test-section.ql-mode #next-btn,#test-section.ql-mode #question-dots,#test-section.ql-mode #test-timer{display:none!important}'
    + '#ql-back-top,#ql-back-btn,#ql-next-btn{min-height:44px}';
  document.head.appendChild(st);
}
// The card, first in the card row, for an owner of the open tab's product
// only; taken out of the page for everyone else. Same markup and classes as
// the five practice-mode cards (icon, title with the ENROLLED badge, one line,
// button), so the page's own card styles apply and nothing is styled here.
function qlCardSync(dash, product) {
  const grid = dash.querySelector('.dash-grid');
  let card = document.getElementById('card-all');
  if (!grid || !qlAllowed(product)) { if (card) card.remove(); return; }
  const n = productDef(product).items || 500;
  if (!card) { card = document.createElement('div'); card.className = 'dash-card'; card.id = 'card-all'; }
  if (card.getAttribute('data-for') !== product) {
    card.innerHTML = '<div class="icon">\uD83D\uDCDA</div><h3>All ' + n + ' questions <span class="lock-badge unlocked">ENROLLED</span></h3><p>Browse every question by domain and pick any one to answer.</p><button class="btn-primary btn-sm" onclick="setQuestionListView(true)">Browse all ' + n + '</button>';
    card.setAttribute('data-for', product);
  }
  if (grid.firstElementChild !== card) grid.insertBefore(card, grid.firstChild);
}
function setQuestionListView(on) {
  qlOpen = !!on && qlAllowed(activeProduct);
  updateDashCards();
  try { const b = qlOpen ? document.querySelector('#ql-host [data-ql="modes"]') : document.querySelector('#card-all button'); if (b) b.focus({ preventScroll: true }); } catch (e) {}
  // The list opens at the top of the dashboard (title, tabs, then the list); going back lands on the card it was opened from.
  try {
    if (qlOpen) window.scrollTo({ top: 0, behavior: 'instant' });
    else { const c = document.getElementById('card-all'); if (c && c.getClientRects().length) c.scrollIntoView({ block: 'center', behavior: 'instant' }); }
  } catch (e) {}
  if (qlOpen) { try { if (typeof gtag !== 'undefined') gtag('event', 'question_list_view', { product: activeProduct }); } catch (e) {} }
}
// Puts the card and the list on the dashboard, or takes them away. Runs at
// the end of every dashboard drawing (renderDashProductTabs()), so a sign-out,
// a tab change or a lost entitlement removes both at once.
function qlSync() {
  const dash = document.getElementById('dashboard-section');
  if (!dash) return;
  const product = activeProduct;
  if (qlOpen && !qlAllowed(product)) qlOpen = false;
  qlCardSync(dash, product);
  let host = document.getElementById('ql-host');
  if (!qlOpen) {
    dash.classList.remove('ql-on');
    if (host) host.remove();
    qlHostTag = ''; qlRevealRow = 0;
    return;
  }
  qlStylesOnce();
  if (!host) {
    host = document.createElement('div');
    host.id = 'ql-host';
    host.addEventListener('click', qlClick);
    qlHostTag = '';
  }
  const head = document.getElementById('dash-product-head'), grid = dash.querySelector('.dash-grid');
  if (head && head.parentNode) { if (host.previousSibling !== head) head.parentNode.insertBefore(host, head.nextSibling); }
  else if (grid && grid.parentNode) { if (host.nextSibling !== grid) grid.parentNode.insertBefore(host, grid); }
  else { qlOpen = false; dash.classList.remove('ql-on'); return; }
  dash.classList.add('ql-on');
  const tag = qlTag(product);
  if (qlHostTag !== tag) { qlHostTag = tag; qlPaint(host, product, tag); }
  else qlStatus(product, tag);
}
// "Back to practice modes" on a row of its own, for the list while it loads
// and when it cannot be loaded (the built list has the button in its own row).
function qlBackRow() {
  const row = document.createElement('div'), b = document.createElement('button');
  row.className = 'ql-tools';
  b.type = 'button';
  b.setAttribute('data-ql', 'modes');
  b.textContent = '\u2190 Back to practice modes';
  row.appendChild(b);
  return row;
}
function qlPaint(host, product, tag) {
  const no = ++qlPaintNo;
  const still = function () { return no === qlPaintNo && qlOpen && qlHostTag === tag && qlTag(activeProduct) === tag && qlAllowed(product) && document.getElementById('ql-host') === host; };
  const refocus = function (had) { if (!had) return; try { const b = host.querySelector('[data-ql="modes"]'); if (b) b.focus({ preventScroll: true }); } catch (e) {} };
  host.textContent = '';
  host.appendChild(qlBackRow());
  const wait = document.createElement('p');
  wait.className = 'ql-intro';
  wait.setAttribute('role', 'status');
  wait.textContent = 'Loading your questions\u2026';
  host.appendChild(wait);
  activeBank(product).then(function (r) {
    if (!still()) return;
    const data = qlData[tag] || (qlData[tag] = qlRowsFor(product, r.bank));
    const had = host.contains(document.activeElement);
    qlBuild(host, product, data);
    refocus(had);
    qlStatus(product, tag);
    if (qlRevealRow) { const n = qlRevealRow; qlRevealRow = 0; qlReveal(n); }
  }).catch(function () {
    if (!still()) return;
    const had = host.contains(document.activeElement);
    host.innerHTML = bankLoadErrorHtml();
    host.insertBefore(qlBackRow(), host.firstChild);
    refocus(had);
    wireBankLoadRetry(host, function () { qlHostTag = ''; try { qlSync(); } catch (e) {} });
  });
}
// The list itself. Every piece of text goes in as text, never as markup.
function qlBuild(host, product, data) {
  const def = productDef(product), total = data.rows.length, open = qlExpanded[product] || (qlExpanded[product] = {});
  const mk = function (tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const frag = document.createDocumentFragment();
  const tools = mk('div', 'ql-tools');
  [['modes', '\u2190 Back to practice modes'], ['expand', 'Expand all'], ['collapse', 'Collapse all']].forEach(function (x) { const b = mk('button', '', x[1]); b.type = 'button'; b.setAttribute('data-ql', x[0]); tools.appendChild(b); });
  const count = mk('span', 'ql-count');
  count.id = 'ql-count';
  tools.appendChild(count);
  frag.appendChild(tools);
  frag.appendChild(mk('p', 'ql-intro', 'All ' + total + ' ' + def.short + ' questions, grouped by exam domain. Open any question to answer it. The answer and the explanation show only after you answer. Questions marked Answered are ones you\'ve already answered in a practice session.'));
  data.groups.forEach(function (g, gi) {
    const sec = mk('div', 'ql-group'), h = mk('h3'), btn = mk('button', 'ql-gbtn');   // a div: the page's own rule for section elements adds a tall padding
    btn.type = 'button';
    btn.setAttribute('data-g', String(gi));
    btn.setAttribute('aria-controls', 'ql-g-' + gi);
    btn.setAttribute('aria-expanded', open[g.key] ? 'true' : 'false');
    btn.appendChild(mk('span', 'ql-gname', g.label));
    btn.appendChild(mk('span', 'ql-gcount', g.count + ' questions'));
    btn.appendChild(mk('span', 'ql-chev'));
    h.appendChild(btn);
    sec.appendChild(h);
    const ol = mk('ol', 'ql-rows');
    ol.id = 'ql-g-' + gi;
    ol.hidden = !open[g.key];
    for (let k = g.from; k < g.from + g.count; k++) {
      const row = data.rows[k - 1], li = mk('li'), b = mk('button', 'ql-row'), num = mk('span', 'ql-num');
      b.type = 'button';
      b.setAttribute('data-n', String(row.n));
      num.appendChild(mk('span', 'ql-sr', 'Question '));
      num.appendChild(document.createTextNode(String(row.n)));
      b.appendChild(num);
      b.appendChild(mk('span', 'ql-text', row.t));
      li.appendChild(b);
      ol.appendChild(li);
    }
    sec.appendChild(ol);
    frag.appendChild(sec);
  });
  host.textContent = '';
  host.appendChild(frag);
}
// "Answered" or "Not yet" on every row, the count per domain and the total,
// from the seen record. With no usable record the status is left out.
function qlStatus(product, tag) {
  const paint = function (st) {
    const host = document.getElementById('ql-host'), data = qlData[tag];
    if (!host || !data || !qlOpen || qlHostTag !== tag) return;
    const usable = SEEN_ENABLED && !!st && (st.server || seenHasAny(st));
    const per = {};
    let done = 0;
    host.querySelectorAll('.ql-row').forEach(function (b) {
      const row = data.rows[Number(b.getAttribute('data-n')) - 1];
      let s = b.querySelector('.ql-st');
      if (!usable || !row) { if (s) s.remove(); return; }
      const has = st.bank.has(row.i);
      if (has) { done++; per[row.d] = (per[row.d] || 0) + 1; }
      if (!s) { s = document.createElement('span'); b.appendChild(s); }
      const text = has ? 'Answered' : 'Not yet', cls = 'ql-st' + (has ? ' ql-done' : '');
      if (s.textContent !== text) s.textContent = text;
      if (s.className !== cls) s.className = cls;
    });
    host.querySelectorAll('.ql-gbtn').forEach(function (b) {
      const g = data.groups[Number(b.getAttribute('data-g'))], c = b.querySelector('.ql-gcount');
      if (!g || !c) return;
      const text = g.count + ' questions' + (usable ? ' \u00B7 ' + (per[g.key] || 0) + ' answered' : '');
      if (c.textContent !== text) c.textContent = text;
    });
    const count = document.getElementById('ql-count');
    if (count) {
      const pass = usable ? (st.bankPass || 0) : 0;
      const text = usable ? 'Answered this round: ' + done + ' of ' + data.rows.length + (pass > 0 ? ' (round ' + (pass + 1) + ')' : '') : '';
      if (count.textContent !== text) count.textContent = text;
    }
  };
  if (!SEEN_ENABLED) { paint(null); return; }
  loadSeen(product).then(paint).catch(function () {});
}
function qlToggleGroup(btn, open) {
  const data = qlData[qlHostTag], g = data && data.groups[Number(btn.getAttribute('data-g'))];
  const ol = document.getElementById(btn.getAttribute('aria-controls'));
  if (!g || !ol) return;
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  ol.hidden = !open;
  const product = qlHostTag.slice(qlHostTag.lastIndexOf(':') + 1);
  (qlExpanded[product] || (qlExpanded[product] = {}))[g.key] = !!open;
}
// One listener for the whole list: a row, a domain heading, "Back to practice modes", "Expand all", "Collapse all".
function qlClick(ev) {
  const host = document.getElementById('ql-host');
  const t = (ev && ev.target && ev.target.closest) ? ev.target.closest('button') : null;
  if (!host || !t || !host.contains(t)) return;
  if (t.classList.contains('ql-row')) { openListQuestion(activeProduct, Number(t.getAttribute('data-n'))); return; }
  if (t.classList.contains('ql-gbtn')) { qlToggleGroup(t, t.getAttribute('aria-expanded') !== 'true'); return; }
  const act = t.getAttribute('data-ql');
  if (act === 'modes') { setQuestionListView(false); return; }
  if (act === 'expand' || act === 'collapse') host.querySelectorAll('.ql-gbtn').forEach(function (b) { qlToggleGroup(b, act === 'expand'); });
}
// Opens the group of row n, brings the row into view and puts the focus on it.
function qlReveal(n) {
  const host = document.getElementById('ql-host');
  const b = host ? host.querySelector('.ql-row[data-n="' + (Math.floor(Number(n)) || 0) + '"]') : null;
  if (!b) { qlRevealRow = Math.floor(Number(n)) || 0; return; }
  const ol = b.closest('.ql-rows'), gb = ol ? host.querySelector('.ql-gbtn[aria-controls="' + ol.id + '"]') : null;
  if (gb && ol.hidden) qlToggleGroup(gb, true);
  try { b.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (e) { try { b.scrollIntoView(); } catch (e2) {} }
  try { b.focus({ preventScroll: true }); } catch (e) {}
}
// One question of the list in the practice screen. The question comes from
// the loaded bank at this moment and lives in currentTest only, like the
// questions of any practice mode; the answer shows after the owner answers.
async function openListQuestion(product, n) {
  product = product === 'ccdv' ? 'ccdv' : 'ccar';
  n = Math.floor(Number(n));
  if (!qlAllowed(product) || !(n >= 1)) return;
  const user = currentUser, tag = qlTag(product);
  const same = function () { return currentUser === user && qlAllowed(product); };
  let bank;
  try { bank = (await activeBank(product)).bank; }
  catch (e) { if (same()) { qlHostTag = ''; try { qlSync(); } catch (e2) {} } return; }
  if (!same()) return;
  const data = qlData[tag] || (qlData[tag] = qlRowsFor(product, bank));
  const row = data.rows[n - 1];
  const q = row ? bank.find(function (x) { return x.i === row.i; }) : null;
  if (!q) return;
  // The seen record, so that an answer given here counts as seen. No event is
  // sent when it cannot be read: the answer then stays in the browser copy.
  let seenCtx = null;
  if (SEEN_ENABLED) {
    try {
      let st = await Promise.race([loadSeen(product), sleepMs(SEEN_WAIT_MS).then(function () { return null; })]);
      if (!st) st = seenStates[seenKey(user.uid, product)] || null;
      if (st && same()) { seenLocalPull(st); seenCtx = seenContext(st, bank); }
    } catch (e) { seenCtx = null; }
  }
  if (!same()) return;
  const order = shuffleArray(q.o.map(function (_, k) { return k; }));
  const item = { d: q.d, q: q.q, o: order.map(function (k) { return q.o[k]; }), a: Array.isArray(q.a) ? q.a.map(function (orig) { return order.indexOf(orig); }) : order.indexOf(q.a), e: q.e, type: q.type };
  if (seenCtx) item.i = q.i;
  clearInterval(timerInterval);   // a list question has no timer, and no earlier timer may run on into it
  if (currentTest && currentTest.list) { try { seenFlush(currentTest, 'list'); } catch (e) {} }
  currentTest = {
    type: 'list',
    product: product,
    config: { name: 'All questions', questions: 1, minutes: 0 },
    questions: [item],
    answers: [-1],
    current: 0,
    timeLeft: 0,
    finished: false,
    freePreview: false,
    seenCtx: seenCtx,
    list: { product: product, n: n, total: data.rows.length },
  };
  if (ccdvLive()) activeProduct = product;
  qlOpen = true;
  showSection('test');
  renderQuestion();
  renderDots();
  try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch (e) { try { window.scrollTo(0, 0); } catch (e2) {} }
  try { if (typeof gtag !== 'undefined') gtag('event', 'question_list_open', { product: product }); } catch (e) {}
}
function qlNext() {
  const t = currentTest;
  if (!t || !t.list || t.list.n >= t.list.total) return;
  openListQuestion(t.list.product, t.list.n + 1);
}
// Back to the list, on the row that was open. What was answered is recorded
// as seen and saved (never waited for); no attempt is saved.
function qlBack() {
  const t = currentTest;
  if (!t || !t.list) return;
  const L = t.list;
  try { seenFlush(t, 'list'); } catch (e) {}
  currentTest = null;
  qlChrome(null);
  if (ccdvLive()) activeProduct = L.product;
  qlOpen = true;
  showSection('dashboard');
  qlReveal(L.n);
}
// The practice screen in list dress: "Back to list" (top and bottom) and
// "Next in list" in place of Exit, Previous, Next, the dots and the timer.
// With a practice mode on screen and nothing to undo, it touches nothing.
function qlChrome(t) {
  const on = !!(t && t.list);
  if (!on && !qlChromeOn) return;
  const sec = document.getElementById('test-section');
  if (!sec) { qlChromeOn = false; return; }
  const byId = function (id) { return document.getElementById(id); };
  if (!on) {
    sec.classList.remove('ql-mode');
    ['ql-back-top', 'ql-back-btn', 'ql-next-btn'].forEach(function (id) { const b = byId(id); if (b) b.remove(); });
    qlChromeOn = false;
    return;
  }
  qlStylesOnce();
  const mk = function (id, cls, text, fn) { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = cls; b.textContent = text; b.onclick = fn; return b; };
  const header = sec.querySelector('.test-header'), nav = sec.querySelector('.test-nav');
  if (header && !byId('ql-back-top')) header.insertBefore(mk('ql-back-top', 'btn-secondary btn-sm', '\u2190 Back to list', qlBack), header.firstChild);
  if (nav && !byId('ql-back-btn')) nav.insertBefore(mk('ql-back-btn', 'btn-secondary btn-sm', '\u2190 Back to list', qlBack), nav.firstChild);
  if (nav && !byId('ql-next-btn')) nav.appendChild(mk('ql-next-btn', 'btn-primary btn-sm', 'Next in list \u2192', qlNext));
  const next = byId('ql-next-btn');
  if (next) next.style.visibility = t.list.n < t.list.total ? 'visible' : 'hidden';
  sec.classList.add('ql-mode');
  qlChromeOn = true;
}
// After renderQuestion() has drawn a list question: its number in the list.
function qlAfterRender(t) {
  const L = t.list, q = t.questions[t.current];
  const prog = document.getElementById('test-progress'), bar = document.getElementById('test-progress-bar');
  if (prog) prog.textContent = 'Question ' + L.n + ' of ' + L.total;
  if (bar) bar.style.width = ((L.n / L.total) * 100) + '%';
  const num = document.querySelector('#question-area .q-num');
  if (num && q) num.textContent = domainLabel(q.d) + ': question ' + L.n + ' of ' + L.total;
}
// showSection() tells this block where the visitor is going. A list question
// left by any other way than its own buttons is closed here (its answer is
// recorded as seen), and the list view ends when the dashboard is left.
function qlOnSection(id) {
  if (id !== 'test' && currentTest && currentTest.list) {
    try { seenFlush(currentTest, 'list'); } catch (e) {}
    currentTest = null;
    qlChrome(null);
  }
  if (id !== 'dashboard' && id !== 'test') qlOpen = false;
}
// Sign-out (resetOwnership()): the card, the list, its rows and an open list question go at once.
function qlForget() {
  Object.keys(qlData).forEach(function (k) { delete qlData[k]; });
  qlOpen = false; qlHostTag = ''; qlRevealRow = 0; qlPaintNo++;
  const dash = document.getElementById('dashboard-section'), host = document.getElementById('ql-host');
  const card = document.getElementById('card-all');
  if (dash) dash.classList.remove('ql-on');
  if (host) host.remove();
  if (card) card.remove();
  if (currentTest && currentTest.list) {
    currentTest = null;
    qlChrome(null);
    const area = document.getElementById('question-area'), sec = document.getElementById('test-section');
    if (area) area.innerHTML = '';
    if (sec && sec.style.display === 'block') showSection('dashboard');
  }
}
// ═══════════════════════════════════════
// AUTH STATE
// ═══════════════════════════════════════
let currentUser = null;
let enrolled = false;
// (A, 19 Oct 2026) Resolves once the first auth state AND its entitlement check
// are known, so no paid read runs before a persisted session has been restored
// (an enrolled visitor who clicks within the first second on a slow network).
// Capped so a page whose Firebase never answers still settles.
let authSettledResolve = null;
const authSettled = new Promise(function (r) { authSettledResolve = r; });
function settleAuth() { authKnown = true; if (authSettledResolve) { authSettledResolve(); authSettledResolve = null; } syncDashPending(); }
const AUTH_SETTLE_MAX_MS = 10000;
function whenAuthSettled() { return Promise.race([authSettled, sleepMs(AUTH_SETTLE_MAX_MS)]); }
// (18 Dec 2026) DASHBOARD, NO FLASH OF THE WRONG TAB. The dashboard can be on
// screen before the sign-in answer is in (the menu address /?hub=practice-tests
// shows it from first paint, or a click in the first second). Until then it
// is drawn as for a visitor who owns nothing: the Architect tab, LOCKED cards
// and "Unlock for $49". An owner of CCDV-F alone, whose tab is the Developer
// one, saw that for about 0.7 s on each load, and an owner of CCAR-F (alone or
// with CCDV-F) saw the LOCKED cards and the price for about half a second.
// Now, when this browser's notes mark a signed-in owner (cca_logged_in is set
// and cca_products is 'ccar', 'ccdv' or 'both'; both are written at every
// sign-in answer), the dashboard shows its title and one neutral line while
// the first answer of the page load is awaited, and the tabs, cards and
// offers appear when the answer is in, on the owned tab (the code that picks
// the tab is unchanged). The first commit of the branch waited for the note
// of CCDV-F alone; the owner widened it to all three the same day (second
// commit). The notes decide only WHETHER to wait, never what is shown: that
// comes from the ID token alone, so notes left behind by an earlier sign-in
// cost a short wait and nothing else. A signed-out visitor (no cca_logged_in)
// and a free signed-in account (no cca_products) get the dashboard exactly as
// before, with no wait. The dashboard is drawn underneath as before and only
// kept out of view (one class on the section), so nothing in the drawing
// code changed. The wait ends when the first answer is in (settleAuth), when
// Firebase cannot be loaded (the catch in the loader), or after
// AUTH_SETTLE_MAX_MS, and it never comes back on the same page load, so a
// sign-in or sign-out later on the page behaves as before.
let authKnown = false;
let dashPendingOver = false, dashPendingTimer = null;
function ownerNote() { try { const p = localStorage.getItem('cca_products'); return !!localStorage.getItem('cca_logged_in') && (p === 'ccar' || p === 'ccdv' || p === 'both'); } catch (e) { return false; } }
function dashPending() { return !authKnown && !dashPendingOver && ownerNote(); }
function endDashPending() { dashPendingOver = true; syncDashPending(); }
function syncDashPending() {
  try {
    const dash = document.getElementById('dashboard-section');
    if (!dash) return;
    let line = document.getElementById('dash-pending-line');
    if (dashPending()) {
      if (!document.getElementById('dash-pending-style')) {
        const st = document.createElement('style');
        st.id = 'dash-pending-style';
        st.textContent = '#dashboard-section.dash-pending .container>:not(.section-title):not(#dash-pending-line):not(#bank-load-error){display:none!important}#dash-pending-line{text-align:center;color:var(--text2);font-size:1rem;margin:0 auto;padding:28px 0 160px}';
        document.head.appendChild(st);
      }
      if (!line) {
        line = document.createElement('p');
        line.id = 'dash-pending-line';
        line.setAttribute('role', 'status');
        line.textContent = 'Loading your practice tests\u2026';
        const title = dash.querySelector('.section-title');
        if (title && title.parentNode) title.parentNode.insertBefore(line, title.nextSibling); else dash.appendChild(line);
      }
      dash.classList.add('dash-pending');
      if (!dashPendingTimer) dashPendingTimer = setTimeout(endDashPending, AUTH_SETTLE_MAX_MS);
    } else {
      dash.classList.remove('dash-pending');
      if (line) line.remove();
      if (dashPendingTimer) { clearTimeout(dashPendingTimer); dashPendingTimer = null; }
    }
  } catch (e) {}
}
// The lesson plan shown to a visitor who is not entitled: titles only, no read.
const LESSON_PLAN_TITLES = ['Agentic Architecture &amp; Orchestration', 'Claude Code Configuration', 'Prompt Engineering &amp; Structured Output', 'Tool Design &amp; MCP Integration', 'Context Management &amp; Reliability'];
function lessonPlanPreviewHtml() {
  return '<div class="lesson-plan-preview"><p>The five lesson modules are part of the CCAR-F practice bank:</p><ol>' + LESSON_PLAN_TITLES.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol><p><button type="button" class="btn-primary" onclick="openPaymentModal()">Unlock all 500 questions and the lessons: $49</button></p><p class="q-paywall-sub">One-time payment · Lifetime access · 10-day money-back guarantee</p></div>';
}

function updateNavUI() {
  const loggedOut = document.getElementById('nav-logged-out');
  const loggedIn = document.getElementById('nav-logged-in');
  // Pages without the full site nav (e.g. /diagnostic/, which only loads
  // app.js for its checkout/auth modal) don't have these elements. Guarded
  // here, not with an early return, so the Lessons/Progress and mobile-dropdown
  // blocks below still run on a page that has some but not all of this markup.
  if (loggedOut && loggedIn) {
    if (currentUser) {
      loggedOut.style.display = 'none';
      loggedIn.style.display = 'flex';
      document.getElementById('nav-user-email').textContent = currentUser.email;
      const badge = document.getElementById('nav-user-badge');
      const bs = badgeState();
      badge.textContent = bs.text;
      badge.className = bs.cls;
    } else {
      loggedOut.style.display = 'flex';
      loggedIn.style.display = 'none';
    }
  }
  // Lessons and Progress nav links are enrolled-only — hide from public nav.
  const lessonsLink  = document.getElementById('nav-lessons-link');
  const progressLink = document.getElementById('nav-progress-link');
  // B3: the lessons belong to CCAR-F; Progress has a view for either product.
  if (lessonsLink)  lessonsLink.style.display  = (currentUser && owns('ccar')) ? '' : 'none';
  if (progressLink) progressLink.style.display = (currentUser && ownsAny()) ? '' : 'none';

  // Mobile-dropdown equivalent of the desktop cluster above. #mobile-nav-user
  // lives inside #nav-links (see index.html), unlike #nav-logged-in/out, so
  // it needs its own guard, independent of the loggedOut/loggedIn check above:
  // each element is null-checked individually, so this runs (and safely
  // no-ops) even on a page that has neither, only one, or all of this markup.
  const mobileLogin  = document.getElementById('mobile-nav-login');
  const mobileSignup = document.getElementById('mobile-nav-signup');
  const mobileUser   = document.getElementById('mobile-nav-user');
  if (mobileLogin)  mobileLogin.style.display  = currentUser ? 'none' : '';
  if (mobileSignup) mobileSignup.style.display = currentUser ? 'none' : '';
  if (mobileUser) {
    mobileUser.classList.toggle('nav-signed-in', !!currentUser);
    if (currentUser) {
      const mobileEmail = document.getElementById('mobile-nav-user-email');
      if (mobileEmail) mobileEmail.textContent = currentUser.email;
      const mobileBadge = document.getElementById('mobile-nav-user-badge');
      if (mobileBadge) {
        const mbs = badgeState();
        mobileBadge.textContent = mbs.text;
        mobileBadge.className = mbs.cls;
      }
    }
  }
  // N1 grouped nav (Oct 2026): the mobile panel's Lessons and Progress rows
  // follow the desktop links; both pairs are enrolled-only. Null-guarded so
  // the old markup (deploy cache window) and /diagnostic/ are unaffected.
  const mobileLessons  = document.getElementById('mobile-nav-lessons-link');
  const mobileProgress = document.getElementById('mobile-nav-progress-link');
  if (mobileLessons)  mobileLessons.style.display  = (currentUser && owns('ccar')) ? '' : 'none';
  if (mobileProgress) mobileProgress.style.display = (currentUser && ownsAny()) ? '' : 'none';
  // Badge wording per product from the cached ID token (no network call):
  // enrolled or products.ccar is CCAR-F, products.ccdv is CCDV-F, both is BOTH.
  // Access decisions are untouched; this only changes the badge text.
  if (currentUser && fbAuth && fbAuth.getIdTokenResult) {
    fbAuth.getIdTokenResult(currentUser).then(function (tok) {
      const p = (tok && tok.claims && tok.claims.products) || {};
      const ccar = enrolled || p.ccar === true, ccdv = p.ccdv === true;
      const text = ccar && ccdv ? 'ENROLLED \u00B7 BOTH' : ccdv ? 'ENROLLED \u00B7 CCDV-F' : ccar ? 'ENROLLED \u00B7 CCAR-F' : 'FREE';
      const cls  = (ccar || ccdv) ? 'user-badge enrolled' : 'user-badge free';
      // Hint for the static pages' nav (nav-auth.js reads it before Firebase loads).
      try { if (ccar || ccdv) localStorage.setItem('cca_products', ccar && ccdv ? 'both' : ccdv ? 'ccdv' : 'ccar'); else localStorage.removeItem('cca_products'); } catch (e) {}
      [document.getElementById('nav-user-badge'), document.getElementById('mobile-nav-user-badge')].forEach(function (b) {
        if (b && currentUser) { b.textContent = text; b.className = cls; }
      });
    }).catch(function () {});
  }
}

// Listen for auth state changes
let sessionId = null;
let sessionUnsubscribe = null;

// Persisted per-BROWSER (localStorage), not per-tab/page-load. Without this,
// every new tab or page reload minted a fresh ID and overwrote
// `activeSession` in Firestore — so opening the verification-email link in a
// second tab (or just navigating back after clicking it) made the *original*
// tab's listener see a "new" activeSession and immediately force-sign-out
// with the "another device" alert, even though it's the same person in the
// same browser. Reusing one ID per browser means same-browser tabs/reloads
// always agree on it, while a genuinely different browser/device (its own
// localStorage) still gets its own ID and correctly trips the anti-sharing
// check below.
const SESSION_ID_KEY = 'cca_session_id';
function getOrCreateSessionId() {
  let id;
  try { id = localStorage.getItem(SESSION_ID_KEY); } catch(e) {}
  if (!id) {
    id = Date.now().toString(36) + Math.random().toString(36).substring(2, 10);
    try { localStorage.setItem(SESSION_ID_KEY, id); } catch(e) {}
  }
  return id;
}

async function registerSession(uid) {
  // Only commit the new sessionId to the shared variable AFTER the write
  // is acknowledged by the backend. listenForSessionChanges() compares
  // incoming snapshots against `sessionId` — if we set it eagerly (before
  // the write lands), its first server snapshot can still show the OLD
  // activeSession, look like "another device" logged in, and immediately
  // sign this brand-new session back out.
  const newSessionId = getOrCreateSessionId();
  try {
    const fs = window.__fs;
    await fs.setDoc(fs.doc(db, 'users', uid), {
      activeSession: newSessionId,
      lastLoginAt: fs.serverTimestamp()
    }, { merge: true });
    sessionId = newSessionId;
  } catch(e) { console.warn('Session registration failed:', e); }
}

function listenForSessionChanges(uid) {
  // Stop any existing listener
  if (sessionUnsubscribe) { sessionUnsubscribe(); sessionUnsubscribe = null; }

  const fs = window.__fs;
  sessionUnsubscribe = fs.onSnapshot(fs.doc(db, 'users', uid), snap => {
    if (!snap.exists() || !sessionId) return;
    // Ignore cache-only events: the cached doc may have an old activeSession
    // from a previous login before our registerSession write reached the server.
    if (snap.metadata.fromCache) return;
    const data = snap.data();
    if (data.activeSession && data.activeSession !== sessionId) {
      // Another device logged in — force logout here
      sessionId = null;
      if (sessionUnsubscribe) { sessionUnsubscribe(); sessionUnsubscribe = null; }
      fbAuth.signOut(auth).then(() => {
        enrolled = false;
        resetOwnership();
        updateNavUI();
        updateDashCards();
        showSection('home');
        alert('You have been logged out because your account was accessed from another device. Only one active session is allowed at a time.');
      });
    }
  });
}

function initAuthListener() {
  if (!firebaseReady) return;
  fbAuth.onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (user) {
      // Write the localStorage hint that nav-auth.js reads on static pages for
      // an instant first-paint logged-in state (zero CLS, works before Firebase
      // finishes initialising on those pages).
      try { localStorage.setItem('cca_logged_in', user.email); } catch(e) {}
      // Discard pending auth-modal flags from static-page header buttons — the
      // user is already authenticated so no login/signup modal should open.
      if (window.__pendingLogin)  window.__pendingLogin  = false;
      if (window.__pendingSignup) window.__pendingSignup = false;
      // Show the user's email in the nav immediately (enrolled badge will update below).
      updateNavUI();

      // Check enrollment — custom claims first (immune to ad blockers, and
      // crucially Auth-only: no Firestore needed). This is what lets a
      // returning enrolled user resolve to the enrolled/dashboard state
      // immediately, without waiting on the lazily-loaded Firestore bundle
      // below. Firestore is the fallback for users not yet on the new system.
      try {
        const tokenResult = await fbAuth.getIdTokenResult(user, true);
        applyProductClaims(tokenResult.claims);
        if (tokenResult.claims.enrolled || owns('ccar')) {
          markEnrolled(user);
          updateNavUI();
          updateDashCards();
        } else if (owns('ccdv')) {
          // B3: a CCDV-F-only owner. No enrolled flag, nothing CCAR-F unlocks;
          // the Developer tab is their dashboard.
          if (ccdvLive()) activeProduct = 'ccdv';
          updateNavUI();
          updateDashCards();
          activeBank('ccdv').catch(function () {});
          seenPrefetch();   // the seen record, beside the bank (see UNSEEN FIRST)
        }
      } catch(e) { console.warn('[Auth] Token refresh error:', e.message); }
      settleAuth();

      // "Your access is ready" email link (?access=ready): a signed-in visitor
      // needs no sign-up box, and the claim for this account runs as on every
      // sign-in. Dropped here so a later sign-out on this page cannot open it.
      window.__pendingAccessLink = false;

      // ?claim=1 — this account may have a pending_enrollments record
      // waiting on email verification (see the capture above). Attempt it
      // automatically now that this is a fresh sign-in following the
      // verification link. Silent on failure (no pending record, still
      // unverified, network error) — the banner / "I've verified" button
      // stays the visible fallback either way.
      if (window.__pendingClaim) {
        window.__pendingClaim = false;
        if (!enrolled) {
          try { await attemptPendingClaim(user); } catch (e) {}
        }
      }

      // "Enroll Now" while signed out opens this auth modal instead of going
      // straight to Stripe (see openPaymentModal) and sets __pendingCheckout
      // so sign-in/sign-up resumes checkout automatically — the visitor
      // shouldn't have to click "Enroll Now" a second time after logging in.
      // openPaymentModal() itself handles the "already enrolled" case (goes
      // to the dashboard instead of paying again) — see there.
      // Load Firestore BEFORE resuming a pending checkout so that
      // openPaymentModal()'s attribution write (gated on window.__fs) is
      // never silently skipped. ensureFirestore() is idempotent — the
      // second call in the try-block below is a no-op once db is set.
      try { await ensureFirestore(); } catch (e) { /* non-fatal */ }

      // Check both in-memory flag and sessionStorage so the checkout intent
      // survives any same-origin reload that wiped window.__pendingCheckout.
      {
        const _hasIntent = window.__pendingCheckout ||
          (function() { try { return !!sessionStorage.getItem('cca_checkout_intent'); } catch(e) { return false; } }());
        if (_hasIntent) {
          window.__pendingCheckout = false;
          try { sessionStorage.removeItem('cca_checkout_intent'); } catch (e) {}
          openPaymentModal(pendingCheckoutProduct());
        }
      }

      // Everything below — the Firestore enrollment fallback, the pending-
      // purchase claim's analytics write, session registration/anti-sharing,
      // attempt history, etc. — needs Firestore. Load it now: this only runs
      // for a logged-in user (anonymous homepage visitors never reach this
      // branch), so Firestore (~92KB) stays un-downloaded until there's an
      // actual session to manage.
      try {
        await ensureFirestore();

        if (!enrolled) {
          try {
            // source:'server' bypasses Firestore's local cache, which can
            // return stale data (e.g. the login session-write without enrolled).
            const fs = window.__fs;
            const docSnap = await fs.getDocFromServer(fs.doc(db, 'users', user.uid));
            if (docSnap.exists() && docSnap.data().enrolled) { markEnrolled(user); }
          } catch(e) { console.warn('[Auth] Firestore read error:', e.message); }
        }
        // Last resort: maybe this person paid via Stripe BEFORE this account
        // existed (or checked out with a different email). The webhook would
        // have stashed a "pending enrollment" for that email server-side —
        // claim it now that we can prove who they are via a verified ID token.
        if (!enrolled) {
          const claim = await claimPendingEnrollment(user);
          if (claim.reason === 'unverified_email') {
            showPendingVerificationBanner(user);
          } else if (claim.enrolled) {
            showEnrollmentClaimedBanner(user);
          }
        }
        if (!sessionId) {
          await registerSession(user.uid);
        }
        // Listen for session takeover from other devices — only if this
        // session was actually registered. If registerSession's write
        // failed, sessionId is still null and a listener here would
        // compare against nothing, treating any existing activeSession as
        // "another device" and immediately signing the user back out.
        if (sessionId) {
          listenForSessionChanges(user.uid);
        }
      } catch(e) { console.warn('[Auth] Firestore unavailable:', e.message); }

      // Returning from Stripe checkout? The redirect carries "?paid=true" as
      // a UX hint only — we deliberately do NOT trust it to grant access by
      // itself (anyone could type ?paid=true into the address bar). It just
      // triggers a short poll against server-verified enrollment sources
      // (Firebase custom claims + Firestore, both written only by the Stripe
      // webhook via the Admin SDK) so a genuine purchaser sees confirmation
      // without waiting for a manual refresh.
      const params = new URLSearchParams(window.location.search);
      if (params.get('paid') === 'true') {
        window.history.replaceState({}, '', window.location.pathname);
        // B3: an owner of one product may be returning from buying the other.
        if (!enrolled || (ccdvLive() && !owns('bundle'))) confirmPaymentAndUnlock(user);
      }
      // Direct-launch via ?startTest= — used by off-site CTAs (e.g. the
      // /register/ "Full 60-Question Simulation" button). startTest() is
      // already enrollment-aware: it calls openPaymentModal() for non-enrolled
      // users, so no extra guard is needed here.
      if (params.get('startTest')) {
        window.history.replaceState({}, '', window.location.pathname);
        startTest(params.get('startTest'), productOf(params.get('product')));
      } else if (ccdvLive() && params.get('product') === 'ccdv') {
        // /?product=ccdv opens the dashboard on the Developer tab.
        window.history.replaceState({}, '', window.location.pathname);
        activeProduct = 'ccdv';
        showSection('dashboard');
      }
      // Practice Tests hub — show the dashboard (test-mode selector) directly.
      // Also reads sessionStorage so the signup-then-hub flow works: a logged-out
      // user who arrived via ?hub=practice-tests&signup=1 stores the intent there,
      // signs up, and lands here after auth with the URL already cleared.
      {
        const _hub = params.get('hub') ||
          (function(){ try { return sessionStorage.getItem('cca_hub_intent'); } catch(_){ return null; } }());
        if (_hub === 'practice-tests') {
          window.history.replaceState({}, '', '/');
          try { sessionStorage.removeItem('cca_hub_intent'); } catch(_) {}
          showSection('dashboard');
        }
      }
      // ?checkout=true — used by marketing-page CTAs on static pages that
      // can't call openPaymentModal() directly. Handles all auth states:
      // enrolled → dashboard; not-enrolled → Stripe; logged-out → auth modal
      // which sets cca_checkout_intent so signup resumes checkout.
      if (params.get('checkout') === 'true') {
        window.history.replaceState({}, '', window.location.pathname);
        openPaymentModal();
      }
    } else {
      enrolled = false;
      resetOwnership();
      sessionId = null;
      settleAuth();
      // Clear the nav-auth.js hint flags so static pages revert to logged-out state.
      try { localStorage.removeItem('cca_logged_in'); localStorage.removeItem('cca_enrolled'); } catch(e) {}
      // (Dec 2026) /diagnostic/: the menu script (nav-auth.js) does not hear a
      // sign-out on a page that runs this file, so it is told here; it puts its
      // "Enrolled" buttons and the menu back with no reload. It does nothing
      // on the homepage and nothing for a visitor who was not signed in.
      try { if (typeof window.__navAuthSignedOut === 'function') window.__navAuthSignedOut(); } catch (e) {}
      if (sessionUnsubscribe) { sessionUnsubscribe(); sessionUnsubscribe = null; }

      // Pending checkout intent — a logged-out user previously clicked a buy
      // button (openPaymentModal() set window.__pendingCheckout and wrote
      // cca_checkout_intent to sessionStorage), was shown the auth modal, and
      // is now on a page still carrying that intent. openPaymentModal() resumes
      // the checkout: once they authenticate, onAuthStateChanged fires again
      // in the `if (user)` branch above and sends them on to Stripe.
      if (window.__pendingCheckout ||
          (function() { try { return !!sessionStorage.getItem('cca_checkout_intent'); } catch(e) { return false; } }())) {
        // Clear before calling — mirrors the if(user) branch above (508-509).
        // Without this, a blocked/no-op auto-invoke below leaves the intent
        // set, and it silently re-fires openPaymentModal() on the next full
        // page reinit (any reload of any page).
        window.__pendingCheckout = false;
        try { sessionStorage.removeItem('cca_checkout_intent'); } catch (e) {}
        openPaymentModal(pendingCheckoutProduct());
      }
      // Static-page header "Log In" / "Sign Up Free" buttons route to
      // /?login=true and /?signup=true respectively. The DOMContentLoaded
      // handlers above set these flags synchronously, then we consume them
      // here once auth state is known. ?signup=true intentionally does NOT
      // set cca_checkout_intent — it must never trigger the $49 buy flow.
      if (window.__pendingLogin) {
        window.__pendingLogin = false;
        openAuthModal('login');
      }
      if (window.__pendingSignup) {
        window.__pendingSignup = false;
        openAuthModal('signup');
        // Show a "free, no payment" subtitle so this modal is visibly distinct
        // from the checkout flow (which shows the $49 purchase subtitle instead).
        const _signupSubtitle = document.getElementById('auth-modal-subtitle');
        if (_signupSubtitle) {
          _signupSubtitle.textContent = 'Create your free account — no payment required.';
          _signupSubtitle.style.display = 'block';
        }
      }

      // Anonymous visitor returning from Stripe checkout — they paid BEFORE
      // creating a site account (the webhook stashed their purchase as a
      // "pending enrollment" keyed by checkout email; see claimPendingEnrollment).
      // The "?paid=true" handling above only runs inside the `if (user)`
      // branch, so without this, an anonymous returning buyer got zero
      // acknowledgment that anything happened — the param just sat unused in
      // the URL and they'd have to independently guess "I should sign up now."
      // We can't grant access here (only a verified account can claim the
      // pending purchase), but we CAN confirm the payment landed and name the
      // single most important detail for a smooth claim: sign up with the
      // SAME email used at checkout (a mismatch is the #1 way buyers get stuck
      // with no in-app recovery path — see claimPendingEnrollment's email-keyed lookup).
      const anonParams = new URLSearchParams(window.location.search);
      if (anonParams.get('paid') === 'true') {
        window.history.replaceState({}, '', window.location.pathname);
        window.__pendingPurchaseShown = true;
        try { localStorage.setItem(PENDING_PURCHASE_KEY, '1'); } catch(e) {}
        const banner = document.getElementById('success-banner');
        if (banner) {
          banner.innerHTML = pendingPurchaseMsg();
          banner.style.display = 'block';
        }
        // Guest-return fix: time-stamp this return for the 24-hour
        // repeat-purchase guard (repeatPurchaseBlock), with the product this
        // browser recorded on the way out to Stripe when it recorded one, then
        // open the sign-up box so the one step left is in front of the buyer.
        // The bar above stays up.
        let _paidProduct = null;
        try {
          const _out = JSON.parse(localStorage.getItem(GUEST_CHECKOUT_PRODUCT_KEY) || 'null');
          const _outAge = (_out && typeof _out.t === 'number') ? Date.now() - _out.t : NaN;
          if (_outAge >= 0 && _outAge <= PAID_FLAG_TTL_MS && (_out.product === 'ccar' || _out.product === 'ccdv' || _out.product === 'bundle')) _paidProduct = _out.product;
          localStorage.removeItem(GUEST_CHECKOUT_PRODUCT_KEY);
        } catch (e) {}
        try { localStorage.setItem(PAID_FLAG_META_KEY, JSON.stringify({ t: Date.now(), product: _paidProduct })); } catch (e) {}
        showPaidSignupBox(null);
        if (typeof gtag !== 'undefined') { try { gtag('event', 'guest_return_signup_open', { product: _paidProduct || 'unknown' }); } catch (e) {} }
      }
      // "Your access is ready" email link (?access=ready, captured above): the
      // same bar and sign-up box as the ?paid=true return, for this page view
      // only. Neither localStorage key is written, so no buy button is held
      // back and nothing follows the visitor to a later visit. The in-memory
      // flag is the one the ?paid=true return sets: after a sign-up under a
      // different address the welcome panel then also asks for the checkout
      // email (hasLocalPurchaseEvidence). A "payment not matched" bar is never
      // replaced.
      if (window.__pendingAccessLink) {
        window.__pendingAccessLink = false;
        window.__pendingPurchaseShown = true;
        const _accessBar = document.getElementById('success-banner');
        if (_accessBar && !window.__paymentNeedsManualReview) {
          _accessBar.innerHTML = pendingPurchaseMsg();
          _accessBar.style.display = 'block';
        }
        showPaidSignupBox(null);
        if (typeof gtag !== 'undefined') { try { gtag('event', 'guest_email_signup_open', {}); } catch (e) {} }
      }
      // Logged-out user arrived via ?startTest=. startTest() is enrollment-aware:
      // a free type (quick, focused) starts for a guest exactly as the dashboard
      // card does, and a locked type (full, deep, domain-*) reaches
      // openPaymentModal() through startTest()'s own guard, so /?startTest=full
      // still goes straight to checkout. Before this, every type went to checkout
      // for a guest, which made a free-sprint deep link impossible.
      if (anonParams.get('startTest')) {
        const anonTestType = anonParams.get('startTest');
        window.history.replaceState({}, '', window.location.pathname);
        startTest(anonTestType, productOf(anonParams.get('product')));
      } else if (ccdvLive() && anonParams.get('product') === 'ccdv') {
        window.history.replaceState({}, '', window.location.pathname);
        activeProduct = 'ccdv';
        showSection('dashboard');
      }
      // Practice Tests hub for logged-out users.
      // If 'signup' param is set (used by the Exam page "Start Practice Exam"
      // button), store the hub intent and open signup first; the logged-in
      // branch will consume the sessionStorage key after auth completes.
      // Without 'signup', show the dashboard directly — Quick Sprint is free
      // and locked cards give a natural entry point into the buy flow.
      if (anonParams.get('hub') === 'practice-tests') {
        window.history.replaceState({}, '', '/');
        if (anonParams.get('signup')) {
          try { sessionStorage.setItem('cca_hub_intent', 'practice-tests'); } catch(_) {}
          openAuthModal('signup');
        } else {
          showSection('dashboard');
        }
      }
      // ?checkout=true — logged-out visitor from a static marketing-page CTA.
      // openPaymentModal() sets cca_checkout_intent + opens auth modal so that
      // after signup the logged-in branch resumes checkout automatically → Stripe.
      if (anonParams.get('checkout') === 'true') {
        window.history.replaceState({}, '', window.location.pathname);
        openPaymentModal();
      }
    }
    // Update nav again after Firestore enrollment check completes
    updateNavUI();
    updateDashCards();
  });
}

// ── B3: the dashboard shows one product at a time ───────────────────────────
// The five cards keep the markup index.html ships (the CCAR-F copy every
// crawler sees). When the Developer tab is active their inner markup is
// swapped for the CCDV-F copy below and restored from a snapshot when the
// Architect tab comes back. Nothing here runs before the launch.
const CCDV_CARD_HTML = {
  'card-quick': '<div class="icon">⚡</div><h3>Quick Sprint <span class="lock-badge unlocked">FREE</span></h3><p><span class="when-free">A fast 10-question drill. Free accounts draw from a 28-question sample of the CCDV-F bank; enrolled accounts draw from all 500.</span><span class="when-enrolled">A fast 10-question drill drawn from the full 500-question CCDV-F bank. Great for daily practice.</span></p><div class="meta"><span>10 Questions</span><span>18 Minutes</span></div><button class="btn-primary btn-sm" onclick="startTest(\'quick\', \'ccdv\')">Start Sprint</button>',
  'card-focused': '<div class="icon">🔥</div><h3>Focused Session <span class="lock-badge unlocked">5 FREE</span></h3><p><span class="when-free">A timed 20-question session from all 500 CCDV-F questions. The first five are free and come from the 28-question sample.</span><span class="when-enrolled">A timed 20-question session drawn from the full 500-question CCDV-F bank.</span></p><div class="meta"><span>20 Questions</span><span>35 Minutes</span></div><button class="btn-primary btn-sm" onclick="startTest(\'focused\', \'ccdv\')">Start Session</button>',
  'card-deep': '<div class="icon">🎯</div><h3>Deep Practice <span class="lock-badge">LOCKED</span></h3><p>A 30-question session drawn from all 500 questions across the eight domains, in one sitting.</p><div class="meta"><span>30 Questions</span><span>52 Minutes</span></div><button class="btn-primary btn-sm" onclick="startTest(\'deep\', \'ccdv\')">Unlock for $49</button><p class="dash-unlock-note">Unlocks every mode · 10-day money-back guarantee</p>',
  'card-domain': '<div class="icon">📊</div><h3>Domain Drill <span class="lock-badge">LOCKED</span></h3><p>Practice one domain at a time: up to 20 questions, or the whole domain where it is smaller. Timed at the exam\'s own pace.</p><div class="meta"><span id="domain-drill-meta">20 Questions</span><span id="domain-drill-minutes">35 Minutes</span></div><select id="domain-drill-select" aria-label="Choose an exam domain to drill" onchange="updateDomainDrillMeta()"></select><button class="btn-primary btn-sm" onclick="startDomainDrill()">Unlock for $49</button><p class="dash-unlock-note">Unlocks every mode · 10-day money-back guarantee</p>',
  'card-full': '<div class="icon">🏆</div><h3>Full Mock Exam <span class="lock-badge">LOCKED</span></h3><p>70 questions in 120 minutes, drawn fresh each attempt at the domain weights of exam guide version 1.1, used for exams from December 7, 2026: 14 Applications, 12 Agents, 10 Prompt and Context, 8 Model Selection, 7 Eval, 7 Tools, 6 Claude Code, 6 Security. All 70 count toward your practice score; the exam itself scores 60 of its 70 items.</p><div class="meta"><span>70 Questions</span><span>120 Minutes</span></div><button class="btn-primary btn-sm" onclick="startTest(\'full\', \'ccdv\')">Unlock for $49</button><p class="dash-unlock-note">Unlocks every mode · 10-day money-back guarantee</p>'
};
const DASH_CARD_IDS = ['card-quick', 'card-focused', 'card-deep', 'card-domain', 'card-full'];
let dashOriginal = null;        // {id: innerHTML} snapshot of the shipped CCAR-F cards, taken before the first swap
let dashCopyProduct = 'ccar';   // which product's copy the cards currently carry
function applyDashCardCopy(product) {
  if (!ccdvLive()) return;
  if (product === dashCopyProduct) return;
  if (!dashOriginal) {
    dashOriginal = {};
    DASH_CARD_IDS.forEach(id => { const c = document.getElementById(id); if (c) dashOriginal[id] = c.innerHTML; });
    const sub = document.querySelector('#dashboard-section .section-sub');
    if (sub) dashOriginal.__sub = sub.textContent;
  }
  DASH_CARD_IDS.forEach(id => {
    const c = document.getElementById(id);
    if (!c) return;
    c.innerHTML = product === 'ccdv' ? CCDV_CARD_HTML[id] : dashOriginal[id];
  });
  const sub = document.querySelector('#dashboard-section .section-sub');
  if (sub) sub.textContent = product === 'ccdv' ? 'Choose a timed session or take the full mock exam.' : dashOriginal.__sub;
  dashCopyProduct = product;
}
function dashStylesOnce() {
  if (document.getElementById('b3-dash-style')) return;
  const st = document.createElement('style');
  st.id = 'b3-dash-style';
  st.textContent = '.dash-product-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 18px}.dash-product-tabs button{font:inherit;font-weight:600;font-size:.95rem;padding:10px 18px;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer}.dash-product-tabs button[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:#fff}.dash-product-tabs .tab-new{font-size:.7rem;font-weight:700;letter-spacing:.5px;margin-left:6px;padding:2px 6px;border-radius:4px;background:var(--gold);color:#1a1a1a}.dash-product-tabs button[aria-pressed="true"] .tab-new{background:#fff;color:var(--accent)}.dash-exam-strip{display:flex;flex-wrap:wrap;gap:18px 28px;align-items:center;margin:0 0 18px;padding:14px 18px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);color:var(--text2);font-size:.9rem}.dash-exam-strip b{display:block;font-size:1.25rem;color:var(--text)}.dash-exam-strip .strip-note{flex-basis:100%;font-size:.82rem;color:var(--text3)}.dash-upsell{margin:0 0 18px;padding:18px 20px;border:1px solid var(--accent);border-radius:var(--radius);background:var(--surface)}.dash-upsell .kicker{font-size:.75rem;font-weight:700;letter-spacing:.6px;color:var(--accent-text)}.dash-upsell h3{margin:6px 0 8px;font-size:1.15rem}.dash-upsell p{margin:0 0 12px;color:var(--text2);font-size:.95rem;line-height:1.55}.dash-upsell .fine{margin:10px 0 0;font-size:.82rem;color:var(--text3)}.dash-unlock-note{margin:8px 0 0;font-size:.78rem;color:var(--text3)}.dash-bundle-line{margin:20px 0 0;padding:16px 18px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;color:var(--text2);font-size:.95rem}.dash-bundle-line .fine{flex-basis:100%;font-size:.82rem;color:var(--text3);margin:0}';
  document.head.appendChild(st);
}
function setDashProduct(p) {
  // (B3) product tab switch; see renderDashProductTabs().
  activeProduct = productOf(p);
  updateDashCards();
  const prog = document.getElementById('progress-section');
  if (prog && prog.style.display !== 'none') loadProgress();
}
// Tabs, the exam-facts strip, the upsell panel and the bundle line. Built in
// script above and below .dash-grid; removed again if the flag is off.
function renderDashProductTabs() {
  const dash = document.getElementById('dashboard-section');
  if (!dash) return;
  const grid = dash.querySelector('.dash-grid');
  if (!grid) return;
  let host = document.getElementById('dash-product-head');
  let foot = document.getElementById('dash-product-foot');
  if (!ccdvLive()) { if (host) host.remove(); if (foot) foot.remove(); return; }
  dashStylesOnce();
  if (!host) { host = document.createElement('div'); host.id = 'dash-product-head'; grid.parentNode.insertBefore(host, grid); }
  if (!foot) { foot = document.createElement('div'); foot.id = 'dash-product-foot'; grid.parentNode.insertBefore(foot, grid.nextSibling); }
  const p = activeProduct;
  const tab = (code, label) => '<button type="button" aria-pressed="' + (p === code) + '" onclick="setDashProduct(\'' + code + '\')">' + label + (owns(code) ? ' ✓ Enrolled' : code === 'ccdv' ? '<span class="tab-new">NEW</span>' : '') + '</button>';
  // (18 Dec 2026) An owner of CCDV-F alone gets the Developer tab listed first;
  // everyone else keeps Architect first. Same two buttons, order only.
  const tabArch = tab('ccar', 'Architect (CCAR-F)'), tabDev = tab('ccdv', 'Developer (CCDV-F)');
  let html = '<div class="dash-product-tabs" role="group" aria-label="Choose the exam you are preparing for">' + (ccdvOnlyOwner() ? tabDev + tabArch : tabArch + tabDev) + '</div>';
  if (p === 'ccdv') {
    if (!owns('ccdv')) {
      html += owns('ccar')
        ? '<div class="dash-upsell"><div class="kicker">YOU\'RE ENROLLED IN CCAR-F</div><h3>Add the developer exam to your prep</h3><p>500 more scenario-based questions across the eight CCDV-F domains, each explaining the correct answer and why every other option is wrong, plus a 70-question mock exam drawn fresh each attempt. It sits in this same dashboard, under its own tab.</p><button class="btn-primary" onclick="openPaymentModal(\'ccdv\')">Add CCDV-F: $30</button><p class="fine">Your CCAR-F price: $30 instead of $49, so both banks total $79. 10-day money-back guarantee.</p></div>'
        : '';
    }
    html += '<div class="dash-exam-strip"><span><b>70</b>items, 60 scored</span><span><b>120</b>minutes</span><span><b>Multiple choice</b>each item states how many to select</span><span><b>Scaled 720</b>to pass</span><span><b>8</b>domains</span><span class="strip-note">Section 4 of the exam guide (CCDV-F), version 1.1, for exams from December 7, 2026. Exams taken through December 6, 2026 follow version 1.0, with 53 items.' + (owns('ccdv') ? '' : ' Not sure which to start with? Try a free 10-question CCDV-F sprint and see the question style first.') + '</span></div>';
  } else if (!owns('ccar') && owns('ccdv')) {
    html += '<div class="dash-upsell"><div class="kicker">YOU\'RE ENROLLED IN CCDV-F</div><h3>Add the architect exam to your prep</h3><p>500 scenario-based questions across the five CCAR-F domains, every one with a written explanation, a 60-question practice exam at the guide\'s weights and five lesson modules. It sits in this same dashboard, under its own tab.</p><button class="btn-primary" onclick="openPaymentModal(\'ccar\')">Add CCAR-F: $30</button><p class="fine">Your CCDV-F price: $30 instead of $49, so both banks total $79. 10-day money-back guarantee.</p></div>';
  }
  html += dashOwnerLineHtml(p);   // (9 Dec 2026) owners of the open tab's product only
  host.innerHTML = html;
  foot.innerHTML = (!owns('ccar') && !owns('ccdv'))
    ? '<div class="dash-bundle-line"><span><strong>Preparing for both exams?</strong> Get the CCAR-F and CCDV-F banks together for $79 and save $19.</span><button class="btn-primary btn-sm" onclick="openPaymentModal(\'bundle\')">Get both: $79</button><p class="fine">10-day money-back guarantee on every option.</p></div>'
    : (owns('ccar') && owns('ccdv') && p === 'ccdv') ? '<p class="dash-unlock-note">Your CCAR-F questions, lessons and progress stay exactly where they are, on the Architect tab.</p>' : '';
  try { qlSync(); } catch (e) {}   // (18 Dec 2026) the "All 500 questions" card of an owner, and the list in the place of the cards while it is open (see QUESTION LIST)
}

function updateDashCards() {
  // B3: one product at a time. Before the launch activeProduct is always ccar
  // and the two helpers below are no-ops, so this is the single-product code.
  if (!ccdvLive()) activeProduct = 'ccar';
  syncDashPending();   // (18 Dec 2026) kept out of view while the first sign-in answer is awaited; see DASHBOARD, NO FLASH
  renderDashProductTabs();
  applyDashCardCopy(activeProduct);
  const product = activeProduct;
  const own = owns(product);
  // card-deep, card-full and card-domain: fully locked unless the visitor owns
  // the product shown. The button label follows ownership too. index.html
  // ships the non-enrolled label ('Unlock for $49'), the state every crawler
  // and every visitor before auth resolves is in; the Start label is restored
  // here for an owner. Handlers are untouched: a non-owner click still
  // reaches openPaymentModal() through startTest()'s guard or the card.
  const startLabels = { 'card-deep': 'Start Practice', 'card-domain': 'Start Drill', 'card-full': 'Start Exam' };
  ['card-deep','card-full','card-domain'].forEach(id => {
    const card = document.getElementById(id);
    if (!card) return;
    const badge = card.querySelector('.lock-badge');
    const btn = card.querySelector('button');
    const note = card.querySelector('.dash-unlock-note');
    if (own) {
      card.classList.remove('locked');
      card.onclick = null; // clear any stale locked-state handler so button clicks don't bubble to showSection('home')
      if (badge) { badge.textContent = 'ENROLLED'; badge.classList.add('unlocked'); }
      if (btn) btn.textContent = startLabels[id];
      if (note) note.style.display = 'none';
    } else {
      card.classList.add('locked');
      if (badge) { badge.textContent = 'LOCKED'; badge.classList.remove('unlocked'); }
      if (btn) btn.textContent = unlockLabel(product);
      if (note) note.style.display = '';
    }
  });

  // card-quick and card-focused: never locked, never given a click handler.
  // The badge reads ENROLLED once enrolled and the card's own free label
  // otherwise. The description follows through the is-enrolled class, which
  // picks one of the two spans (.when-free / .when-enrolled) in index.html --
  // both strings live there, none here.
  [['card-quick', 'FREE'], ['card-focused', '5 FREE']].forEach(([id, freeLabel]) => {
    const card = document.getElementById(id);
    if (!card) return;
    card.classList.remove('locked');
    card.onclick = null;
    card.classList.toggle('is-enrolled', !!own);
    const badge = card.querySelector('.lock-badge');
    if (badge) { badge.textContent = own ? 'ENROLLED' : freeLabel; badge.classList.add('unlocked'); }
  });

  // The locked overlay kills the "Start" button with pointer-events:none, but a
  // <select> is still operable by keyboard, so disable it outright. A click on a
  // disabled control fires no event, so it bubbles to the card's openPaymentModal
  // handler below -- which is the behaviour we want on a locked card anyway.
  const drillSelect = document.getElementById('domain-drill-select');
  if (drillSelect) drillSelect.disabled = !own;
  renderDomainDrillPicker();

  // Make fully-locked overlays clickable → payment (Stripe, with or without login)
  document.querySelectorAll('.dash-card.locked').forEach(card => {
    card.onclick = () => openPaymentModal(product);
  });

  // Show the "not sure yet? take the free diagnostic" hint above the locked
  // cards for unenrolled visitors only — an enrolled user has nothing locked
  // here and doesn't need routing toward the diagnostic funnel.
  // The diagnostic is a CCAR-F instrument, so the hint stays on the Architect tab.
  const diagHint = document.getElementById('dash-diagnostic-hint');
  if (diagHint) diagHint.style.display = (own || product !== 'ccar') ? 'none' : '';
  // The study-plan generator is built on the five CCAR-F domains, so its banner
  // shows on the Architect tab only (the launch keeps the shipped markup; this
  // is the first sibling hint in the dashboard, the one without an id).
  const planHint = document.querySelector('#dashboard-section .dash-diagnostic-hint:not(#dash-diagnostic-hint)');
  if (planHint) planHint.style.display = product === 'ccar' ? '' : 'none';

  // Keep the purchase CTAs in sync with enrollment too — they share the same
  // `enrolled` flips as the dashboard cards, so driving them from here means
  // every code path that calls updateDashCards() (auth state changes, claim
  // confirmation, webhook polling, etc.) automatically keeps them correct.
  updatePricingCTAs();
}

// An already-enrolled visitor who lands on the hero or pricing section should
// never be invited to pay again — Stripe has no built-in duplicate-purchase
// guard, and a second charge would just create a support headache. So once
// `enrolled` is true we relabel both purchase CTAs as a single "you're in,
// go use it" link straight to the dashboard, and restore the original
// purchase copy/handler if the user is ever unenrolled (e.g. logs into a
// different, non-enrolled account in the same session).
function updatePricingCTAs() {
  const heroBtn = document.getElementById('hero-enroll-btn');
  const checkoutBtn = document.getElementById('checkout-btn');
  const goToDashboard = () => showSection('dashboard');

  // The "Already sure you want full access?" lead-in only makes sense as a
  // question aimed at someone who hasn't bought yet — paired with a button
  // that now reads "Enrolled ✓ — Go to dashboard" it's a confusing leftover.
  // Hide just that span for enrolled visitors so the demoted block quietly
  // becomes a single "go to your dashboard" link with no purchase framing.
  const heroPrompt = document.getElementById('hero-enroll-prompt');
  if (heroPrompt) heroPrompt.style.display = enrolled ? 'none' : '';
  updateProductPricingCards();
  // The hero's primary "Unlock all 500 questions: $49" button (index.html,
  // lever 1, 12 Oct 2026) shares openPaymentModal() with #hero-enroll-btn; an
  // enrolled visitor already gets "Go to dashboard" below the stats, so this
  // one is simply hidden rather than relabeled.
  const heroBuyBtn = document.getElementById('hero-buy-btn');
  if (heroBuyBtn) heroBuyBtn.style.display = enrolled ? 'none' : '';
  // (9 Dec 2026) A CCDV-F owner without CCAR-F reads the upgrade label on the
  // CCAR-F controls of this page; see syncUpgradeLabels().
  syncUpgradeLabels();

  if (heroBtn) {
    if (enrolled) {
      heroBtn.textContent = 'Enrolled ✓ Go to dashboard';
      heroBtn.onclick = goToDashboard;
      heroBtn.classList.add('btn-enrolled');
    } else {
      heroBtn.textContent = upgradeToCcar() ? unlockLabel('ccar') : 'Enroll Now: $49';
      heroBtn.onclick = () => openPaymentModal();
      heroBtn.classList.remove('btn-enrolled');
    }
  }
  if (checkoutBtn) {
    if (enrolled) {
      checkoutBtn.textContent = 'Enrolled ✓ Go to dashboard';
      checkoutBtn.onclick = goToDashboard;
      checkoutBtn.classList.add('btn-enrolled');
    } else {
      checkoutBtn.textContent = 'Proceed to Secure Checkout';
      checkoutBtn.onclick = () => openPaymentModal();
      checkoutBtn.classList.remove('btn-enrolled');
    }
  }
}

// ═══════════════════════════════════════
// AUTH MODAL
// ═══════════════════════════════════════
let authMode = 'login'; // 'login' or 'signup'

function openAuthModal(mode) {
  authMode = mode || 'login';
  switchAuthMode(authMode);
  document.getElementById('auth-modal').classList.add('show');
  document.getElementById('auth-error').style.display = 'none';
  // Hide the "continue to checkout" subtitle by default — openPaymentModal()
  // shows it when this modal is opened because checkout requires login.
  var subtitle = document.getElementById('auth-modal-subtitle');
  if (subtitle) subtitle.style.display = 'none';
  // Always reset to clean form state — a previous hung submission may have
  // left the loading spinner visible and the form hidden
  document.getElementById('auth-form-area').style.display = 'block';
  document.getElementById('auth-loading').style.display = 'none';
  // Also hide any leftover post-signup welcome panel from a prior session —
  // otherwise re-opening the modal to log in could briefly flash "Welcome!"
  // before the form area below takes over.
  var welcomePanel = document.getElementById('auth-welcome');
  if (welcomePanel) welcomePanel.style.display = 'none';
  // Same reason: a payment-block message left in the modal by showPaymentBlock()
  // must not sit above the login form the next time this opens.
  var blockPanel = document.getElementById('payment-block-msg');
  if (blockPanel) blockPanel.style.display = 'none';
  var submitBtn = document.getElementById('auth-submit-btn');
  if (submitBtn) submitBtn.disabled = false;
  // Clear fields
  document.getElementById('auth-email').value = '';
  document.getElementById('auth-password').value = '';
  document.body.style.overflow = 'hidden';
  setTimeout(() => document.getElementById('auth-email').focus(), 100);
}

// Which of #auth-modal's five renderers is on screen — the login/signup form,
// the loading spinner, the post-signup welcome panel, the payment-block
// message, or the error strip. Read from COMPUTED display, not inline style:
// .auth-error and .auth-loading are hidden by their class, so el.style.display
// is '' for both until something sets it. Error outranks form because the
// error strip renders above a still-visible form area and is what the visitor
// is looking at. Must be read BEFORE .show comes off.
function authModalRenderer() {
  const visible = (id) => {
    const el = document.getElementById(id);
    return !!el && getComputedStyle(el).display !== 'none';
  };
  if (visible('payment-block-msg')) return 'payment_block';
  if (visible('auth-welcome'))      return 'welcome';
  if (visible('auth-loading'))      return 'loading';
  if (visible('auth-error'))        return 'error';
  if (visible('auth-form-area'))    return 'form';
  return 'none';
}

// A checkout redirect can be in flight while the modal is open: the 1s
// begin_checkout wait inside trackCheckoutAndGo(), and before it the 4s
// /pre-checkout fetch. Dismissing "Redirecting to secure checkout…" used to
// leave both running, so a visitor who explicitly declined was still sent to
// Stripe a moment later. checkoutCancelled is the single flag every one of
// those continuations checks; openPaymentModal() clears it at the top of each
// fresh attempt, so declining one click never blocks the next.
let checkoutCancelled = false;
let _checkoutGoTimer  = null;
let _checkoutPreCtrl  = null;

function cancelPendingCheckout() {
  checkoutCancelled = true;
  if (_checkoutGoTimer !== null) { clearTimeout(_checkoutGoTimer); _checkoutGoTimer = null; }
  // Aborting on its own would be WORSE than doing nothing: the /pre-checkout
  // chain fails open, so an abort lands in its .catch() and that .catch()
  // redirects to Stripe. checkoutCancelled is what actually stops it; the
  // abort only releases the request.
  if (_checkoutPreCtrl) {
    try { _checkoutPreCtrl.abort(); } catch (e) {}
    _checkoutPreCtrl = null;
  }
}

// Re-show the shell when there is output the visitor must see. A dismissal
// does not abort an in-flight signup — the account is still created — and
// renderAuthWelcome()/showAuthError() were writing into an overlay with no
// .show, so a visitor who dismissed mid-signup succeeded and saw nothing at
// all. Re-showing follows openAuthModalLoading() and showPaymentBlock(),
// which already re-add .show, rather than inventing a second pattern.
// Suppressing the render instead would need somewhere else to put "your
// account is ready", and on /diagnostic/ there is nowhere: #success-banner
// exists in index.html only.
function ensureAuthModalVisible() {
  const modal = document.getElementById('auth-modal');
  if (!modal || modal.classList.contains('show')) return;
  modal.classList.add('show');
  document.body.style.overflow = 'hidden';
}

// method names the dismissal path for GA4 — 'close_button', 'escape' or
// 'backdrop'. Called with NO argument by the paths that close the modal as a
// step rather than a dismissal (login succeeded, already enrolled, the welcome
// panel's own buttons); those fire nothing, so the event below counts
// dismissals only. This is the baseline the backdrop-removal commit is judged
// against — nothing on any close path was instrumented before it.
function closeAuthModal(method) {
  const renderer = authModalRenderer();
  const redirectWasPending = _checkoutGoTimer !== null || _checkoutPreCtrl !== null;
  document.getElementById('auth-modal').classList.remove('show');
  document.body.style.overflow = '';
  // The user dismissed the modal without completing sign-in/sign-up — drop
  // any "resume checkout after auth" intent set by openPaymentModal(), so a
  // later, unrelated login doesn't unexpectedly redirect to Stripe.
  window.__pendingCheckout = false;
  try { sessionStorage.removeItem('cca_checkout_intent'); } catch (e) {}
  // …and stop the redirect this dismissal was declining.
  cancelPendingCheckout();
  if (method && typeof gtag !== 'undefined') {
    gtag('event', 'auth_modal_dismissed', {
      method:             method,
      renderer:           renderer,
      redirect_cancelled: redirectWasPending,
      page_path:          location.pathname,
    });
  }
}

// Backdrop click and Escape both dismiss the modal exactly like the × button
// — routed through closeAuthModal() itself so all three get the same "not
// now" cleanup (pending-checkout intent cleared, an in-flight Stripe redirect
// cancelled) with no navigation anywhere. Each passes its own method string so
// the three are separable in GA4.
(function() {
  const _authModalEl = document.getElementById('auth-modal');
  if (!_authModalEl) return; // pages that don't include the modal (e.g. /register)
  // A plain click handler also fires when the mousedown happened INSIDE .modal
  // and only the mouseup landed on the backdrop — which is exactly what
  // selecting a line of text and releasing past the edge of the panel does.
  // That is accidental dismissal happening today. Requiring both ends of the
  // gesture on the overlay itself makes the drag a no-op and leaves a genuine
  // backdrop click behaving as before. A tap fires the compatibility mouse
  // events, so touch is covered; a touch that scrolls the overlay (possible
  // since 562e9f7 made the overlay the scroll container) suppresses them,
  // which is also what we want.
  let _downOnBackdrop = false;
  _authModalEl.addEventListener('mousedown', (e) => {
    _downOnBackdrop = (e.target === _authModalEl);
  });
  _authModalEl.addEventListener('mouseup', (e) => {
    const dismiss = _downOnBackdrop && e.target === _authModalEl;
    _downOnBackdrop = false;
    if (dismiss) closeAuthModal('backdrop');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && _authModalEl.classList.contains('show')) closeAuthModal('escape');
  });
})();

// Puts the auth modal into a loading state with a custom message — covers
// every async wait between a click and the next visible step (Firebase
// still loading, the post-auth checkout handoff, the Stripe redirect's
// begin_checkout wait) so it never looks like "my click did nothing."
// Opens the modal itself, so it's also safe to call as the very first
// response to a click (see buyNow() on /diagnostic/).
function openAuthModalLoading(message) {
  document.getElementById('auth-modal').classList.add('show');
  // (G) The modal keeps the title of whatever opened it last ("Log In",
  // "Create Account"); a loading state is neither, so it gets its own title.
  const loadingTitle = document.getElementById('auth-modal-title');
  if (loadingTitle) loadingTitle.textContent = 'One moment';
  document.getElementById('auth-error').style.display = 'none';
  const subtitle = document.getElementById('auth-modal-subtitle');
  if (subtitle) subtitle.style.display = 'none';
  document.getElementById('auth-form-area').style.display = 'none';
  const welcomePanel = document.getElementById('auth-welcome');
  if (welcomePanel) welcomePanel.style.display = 'none';
  const blockPanel = document.getElementById('payment-block-msg');
  if (blockPanel) blockPanel.style.display = 'none';
  document.getElementById('auth-loading').style.display = 'block';
  const loadingText = document.getElementById('auth-loading-text');
  if (loadingText) loadingText.textContent = message;
  document.body.style.overflow = 'hidden';
}

function switchAuthMode(mode) {
  authMode = mode;
  const title = document.getElementById('auth-modal-title');
  const submitBtn = document.getElementById('auth-submit-btn');
  const toggleLogin = document.getElementById('auth-toggle-login');
  const toggleSignup = document.getElementById('auth-toggle-signup');
  const resetLink = document.getElementById('auth-reset-link');
  document.getElementById('auth-error').style.display = 'none';

  if (mode === 'signup') {
    title.textContent = 'Create Account';
    submitBtn.textContent = 'Create Account';
    toggleLogin.style.display = 'block';
    toggleSignup.style.display = 'none';
    resetLink.style.display = 'none';
  } else {
    title.textContent = 'Log In';
    submitBtn.textContent = 'Log In';
    toggleLogin.style.display = 'none';
    toggleSignup.style.display = 'block';
    resetLink.style.display = 'inline-block';
  }
}

function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.style.display = 'block';
  // An error can land after the visitor dismissed the modal — a backdrop
  // click during an in-flight signup does not abort the request. Writing into
  // a hidden overlay showed them nothing at all; see ensureAuthModalVisible.
  ensureAuthModalVisible();
}

// Shared user/{uid} doc write for a brand-new account — both email/password
// signup and a first-time Google sign-in call this. merge:true so we never
// overwrite an existing enrolled:true; enrolled:false is never written, so
// Firestore keeps whatever value is already there (set by an admin script or
// the Stripe webhook). Auth has already succeeded by the time this is
// called, so a Firestore hiccup here (lazy bundle failing to load, or the
// write itself failing) just logs and moves on — it must not be treated as
// an auth failure.
async function writeUserDoc(user, email) {
  try {
    await ensureFirestore();
    window.__fs.setDoc(window.__fs.doc(db, 'users', user.uid), {
      email: email,
      createdAt: window.__fs.serverTimestamp()
    }, { merge: true }).catch(e => console.warn('Firestore user doc write failed:', e));
  } catch (e) { console.warn('[Auth] Firestore unavailable:', e.message); }
}

// One-tap alternative to submitAuth() for a $49 impulse buy — Google handles
// identity, so there's no email/password/confirm to type. Still produces the
// same Firebase UID that openPaymentModal() sends to Stripe as
// client_reference_id.
async function signInWithGoogle() {
  if (!firebaseReady) {
    showAuthError('Authentication is not configured yet. Please set up Firebase.');
    return;
  }

  // Capture before any await — onAuthStateChanged (triggered by signInWithPopup)
  // may fire and consume the intent before this function continues.
  const wasPendingCheckout = window.__pendingCheckout ||
    (function() { try { return !!sessionStorage.getItem('cca_checkout_intent'); } catch(e) { return false; } }());

  document.getElementById('auth-error').style.display = 'none';
  openAuthModalLoading('Signing you in…');

  try {
    const provider = new fbAuth.GoogleAuthProvider();
    const result = await fbAuth.signInWithPopup(auth, provider);
    const info = fbAuth.getAdditionalUserInfo(result);
    if (info && info.isNewUser) {
      await writeUserDoc(result.user, result.user.email);
    }

    if (wasPendingCheckout) {
      // See submitAuth — avoids racing onAuthStateChanged's
      // pendingCheckout-resume, which calls openPaymentModal().
      openAuthModalLoading('Setting up your purchase…');
    } else if (info && info.isNewUser) {
      document.getElementById('auth-loading').style.display = 'none';
      // Google-verified emails come back with email_verified already true,
      // so unlike the password-signup path, a matching pending_enrollments
      // record could claim (enrolled:true) right here rather than just
      // surfacing 'unverified_email' — markEnrolled() inside
      // claimPendingEnrollment() handles that case; renderAuthWelcome only
      // needs to branch on the still-unverified case.
      const claim = await claimPendingEnrollment(result.user);
      if (claim.reason === 'unverified_email' || claim.enrolled) {
        closeAuthModal();
      } else {
        renderAuthWelcome(false);
      }
    } else {
      closeAuthModal();
    }
  } catch(e) {
    document.getElementById('auth-form-area').style.display = 'block';
    document.getElementById('auth-loading').style.display = 'none';
    const msg = {
      'auth/popup-closed-by-user': 'Sign-in was cancelled.',
      'auth/cancelled-popup-request': 'Sign-in was cancelled.',
      'auth/popup-blocked': 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.'
    }[e.code] || e.message;
    showAuthError(msg);
  }
}

async function submitAuth() {
  if (!firebaseReady) {
    showAuthError('Authentication is not configured yet. Please set up Firebase.');
    return;
  }

  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;

  if (!email || !password) { showAuthError('Please enter your email and password.'); return; }
  if (password.length < 6) { showAuthError('Password must be at least 6 characters.'); return; }

  // Capture before any await — onAuthStateChanged (triggered by the auth
  // calls below) reads and clears the checkout intent to resume checkout,
  // and its timing relative to this function's continuation isn't guaranteed.
  // Reading both the in-memory flag and sessionStorage now makes the
  // "resume checkout" branch below deterministic regardless of which fires first.
  const wasPendingCheckout = window.__pendingCheckout ||
    (function() { try { return !!sessionStorage.getItem('cca_checkout_intent'); } catch(e) { return false; } }());

  // Kick off the Firestore bundle load now, in parallel with the auth
  // round-trip below — both signup and login immediately write a
  // user/session doc to Firestore once auth succeeds (see writeUserDoc).
  ensureFirestore();

  const btn = document.getElementById('auth-submit-btn');
  const formArea = document.getElementById('auth-form-area');
  const loading = document.getElementById('auth-loading');
  const loadingText = document.getElementById('auth-loading-text');
  btn.disabled = true;
  formArea.style.display = 'none';
  loading.style.display = 'block';
  if (loadingText) loadingText.textContent = authMode === 'signup' ? 'Creating your account…' : 'Signing you in…';

  let cred; // hoisted so the welcome-panel logic below can read cred.user
  try {
    if (authMode === 'signup') {
      cred = await Promise.race([
          fbAuth.createUserWithEmailAndPassword(auth, email, password),
          new Promise((_, reject) => setTimeout(() => reject(new Error('auth/timeout')), 15000))
        ]);
      // Fire off email verification (fire-and-forget — don't block signup on
      // mail delivery). This is also what /claim-enrollment requires before
      // honoring a pending-purchase claim — it's the proof that this account
      // actually controls the inbox a Stripe payment may have been made
      // under, so a stranger's email can't be used to steal someone else's
      // already-paid enrollment.
      //
      // "Fire-and-forget" previously meant a silent console.warn on failure —
      // a buyer would just never receive the email and have no idea why, or
      // that "Resend verification email" (in the pending-purchase banner) was
      // their way out. Recording the failure here lets that banner open by
      // leading with the resend action instead of "check your inbox" for an
      // email that was never sent. See window.__verificationSendFailed below.
      // Write the hint flag immediately after credential resolution, before
      // the welcome panel appears or any navigation occurs — so if the user
      // clicks "Take the free diagnostic" (same-tab), the inline hint on
      // /diagnostic/ finds the key and shows logged-in state from first paint.
      // onAuthStateChanged also writes it, but its timing vs. the await
      // continuation is implementation-dependent; this write is guaranteed.
      try { localStorage.setItem('cca_logged_in', cred.user.email); } catch(e) {}
      // If this signup was triggered by a pending checkout (wasPendingCheckout,
      // captured above before any await), carry that intent through the
      // verification link's continueUrl too — a same-browser fresh tab has no
      // access to this tab's sessionStorage/__pendingCheckout. The
      // DOMContentLoaded ?checkout= handler (~line 164) reads it back on that
      // landing and re-arms the same flags. Built per-call (not baked into the
      // shared VERIFY_ACTION_CODE_SETTINGS constant) so the unrelated "Resend
      // verification email" button in showPendingVerificationBanner — used to
      // claim an *existing* purchase, not start a new one — stays on the plain
      // URL and never re-enters checkout.
      // Carry a claim signal through the verification link's continueUrl only
      // when THIS browser has local evidence of an unclaimed Stripe purchase
      // for a logged-out visitor (window.__pendingPurchaseShown /
      // PENDING_PURCHASE_KEY — set only by the ?paid=true anonymous-return
      // path, see the DOMContentLoaded restore block and the anonParams
      // handling in onAuthStateChanged). Narrower than "every signup": a free
      // diagnostic signup with no Stripe visit never carries this, so it
      // never causes a landing-time hit to /claim-enrollment (unrate-limited).
      // A buyer with no local trace of their purchase (different browser/
      // session) still gets served correctly — see the visibilitychange
      // listener in showPendingVerificationBanner, which keys off
      // window.__pendingVerification, not this param.
      const mayHavePendingPurchase = window.__pendingPurchaseShown ||
        (function() { try { return localStorage.getItem(PENDING_PURCHASE_KEY) === '1'; } catch(e) { return false; } }());
      const verifySettings = wasPendingCheckout
        ? Object.assign({}, VERIFY_ACTION_CODE_SETTINGS, { url: VERIFY_ACTION_CODE_SETTINGS.url + '?checkout=resume' })
        : mayHavePendingPurchase
          ? VERIFY_ACTION_CODE_SETTINGS_CLAIM
          : VERIFY_ACTION_CODE_SETTINGS;
      fbAuth.sendEmailVerification(cred.user, verifySettings).catch(e => {
        console.warn('Verification email failed:', e.message);
        window.__verificationSendFailed = true;
      });
      // Session registration (activeSession/lastLoginAt) is handled by
      // onAuthStateChanged → registerSession(), which awaits its write
      // before attaching the session-change listener. Writing our own
      // activeSession here too, un-awaited, raced with that listener and
      // could make this brand-new session look like "another device" logged
      // in, signing it right back out.
      await writeUserDoc(cred.user, email);
    } else {
      await Promise.race([
          fbAuth.signInWithEmailAndPassword(auth, email, password),
          new Promise((_, reject) => setTimeout(() => reject(new Error('auth/timeout')), 15000))
        ]);
      // Session registration (activeSession/lastLoginAt) is handled by
      // onAuthStateChanged → registerSession() — see signup branch comment.
    }

    if (wasPendingCheckout) {
      // Don't show the welcome panel (signup) or close the modal (login) —
      // either would race onAuthStateChanged's pendingCheckout-resume (see
      // initAuthListener), which calls openPaymentModal() to send this
      // visitor on to Stripe. A loading state converges cleanly whether that
      // resume fires before or after this point.
      openAuthModalLoading('Setting up your purchase…');
    } else if (authMode === 'signup') {
      // Don't silently close the modal on a brand-new, unenrolled account —
      // the visitor just handed us an email and has no idea what happens
      // next. Swap the spinner for a short welcome state that names the two
      // real next steps (enroll now, or try the free diagnostic first) so
      // "Sign Up Free" visibly leads somewhere. Either button in that panel
      // calls closeAuthModal() itself once the user picks one.
      //
      // A guest who already paid under this email has a pending_enrollments
      // record waiting — don't offer them a second $49 purchase here.
      // claimPendingEnrollment shares its in-flight call with
      // onAuthStateChanged (running concurrently on the same sign-in), so
      // this is one network round-trip either way, not two.
      loading.style.display = 'none';
      const claim = await claimPendingEnrollment(cred.user);
      if (claim.reason === 'unverified_email' || claim.enrolled) {
        closeAuthModal();
      } else {
        renderAuthWelcome(false);
      }
    } else {
      closeAuthModal();
    }
  } catch(e) {
    formArea.style.display = 'block';
    loading.style.display = 'none';
    const msg = {
      'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/user-not-found': 'No account found with this email. Try signing up.',
      'auth/wrong-password': 'Incorrect password. Try again or reset your password.',
      'auth/invalid-credential': 'Incorrect email or password. Try again or reset your password.',
      'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
      'auth/weak-password': 'Password must be at least 6 characters.'
    }[e.code] || e.message;
    showAuthError(msg);
  }
  btn.disabled = false;
}

async function resetPassword() {
  if (!firebaseReady) { showAuthError('Authentication is not configured yet.'); return; }
  const email = document.getElementById('auth-email').value.trim();
  if (!email) { showAuthError('Enter your email address first, then click "Forgot password."'); return; }
  try {
    await fbAuth.sendPasswordResetEmail(auth, email);
    showAuthError(''); // clear error
    const el = document.getElementById('auth-error');
    el.style.display = 'block';
    el.style.background = 'rgba(74,222,128,.1)';
    el.style.borderColor = 'rgba(74,222,128,.3)';
    el.style.color = 'var(--green)';
    el.textContent = 'Password reset email sent! Check your inbox.';
  } catch(e) {
    showAuthError('Could not send reset email. Check that the email is correct.');
  }
}

function logOut() {
  if (firebaseReady) fbAuth.signOut(auth);
  currentUser = null;
  enrolled = false;
  resetOwnership();
  updateNavUI();
  showSection('home');
}

// ═══════════════════════════════════════
// STRIPE PAYMENT (requires login)
// ═══════════════════════════════════════
const WEBHOOK_BASE = 'https://claude-certified-architect.onrender.com';

// ─────────────────────────────────────────────────────────────────────────
// GA4 "purchase" conversion event (plus legacy "exam_purchase") — fire
// exactly once per user, ever, the moment their enrolled status is first
// confirmed true, no matter which
// code path discovers it (webhook-synced custom claim on sign-in, the
// Firestore fallback read, a claimed pending enrollment, the post-checkout
// confirmation poll, the manual "I've verified" recheck, or the lazy
// re-check inside startTest — there are six distinct places `enrolled` can
// flip false → true).
//
// Guarded by a DURABLE, SERVER-SIDE flag — users/{uid}.examPurchaseEventSent
// — instead of an in-memory variable, because in-memory state resets on
// every reload/new tab/new device, which would re-fire the event each time
// an already-converted user returns.
//
// IMPORTANT: the flag is written ONLY after gtag confirms the "purchase" hit
// was dispatched (event_callback, with an event_timeout + setTimeout
// fallback in case the callback itself never runs) — NOT eagerly alongside
// the eligibility check. It used to be set atomically in the same Firestore
// transaction that decided to fire, before gtag('event','purchase',...) was
// even called, so a tab closed in the gap between that write and gtag.js
// flushing the dataLayer permanently lost the conversion (flag says "sent",
// GA4 never received it, nothing ever retries). Deferring the write means
// the flag and the actual GA4 hit can't diverge in that direction — worst
// case is an occasional duplicate fire from two near-simultaneous callers
// (two tabs, or two of the six paths racing) before either has written the
// flag yet, which is a minor over-count and far cheaper than a silent,
// permanent under-count.
async function maybeFireExamPurchaseEvent(user) {
  if (!user) return;
  // markEnrolled() calls this fire-and-forget (no .catch), so a rejection
  // here would be an unhandled promise rejection. Fail closed: if Firestore
  // can't load, skip this check — the durable examPurchaseEventSent flag
  // means the next markEnrolled() call (next page load/session) retries it,
  // nothing is lost.
  try {
    await ensureFirestore();
  } catch (e) {
    console.warn('[Analytics] Firestore unavailable, exam_purchase check skipped:', e.message);
    return;
  }
  const fs  = window.__fs;
  const ref = fs.doc(db, 'users', user.uid);

  let stripeSessionId = null;
  try {
    const snap = await fs.getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data();
    // Only the server-written `enrolled` flag counts as a real purchase
    // (it's set exclusively by the webhook / claim-enrollment via the
    // Admin SDK) — never report a conversion off local/optimistic state.
    if (data.enrolled !== true) return;
    if (data.examPurchaseEventSent === true) return;
    stripeSessionId = data.stripeSessionId || null;
  } catch (e) {
    console.warn('[Analytics] exam_purchase check failed:', e.message);
    return; // fail closed: better to retry next session than risk firing on stale data
  }

  if (typeof gtag === 'undefined') return;

  // Stripe's checkout session ID is a stable, globally-unique identifier for
  // the real transaction; fall back to the uid if the webhook hasn't
  // recorded one yet so transaction_id is never empty.
  const transactionId = stripeSessionId || user.uid;

  // Record the durable flag only once the "purchase" hit has actually been
  // handed off: transport_type:'beacon' lets it survive an immediate tab
  // close, event_callback fires once gtag.js dispatches it, and the
  // event_timeout/setTimeout pair (mirroring trackCheckoutAndGo's
  // begin_checkout pattern below) guarantees recordSent still runs even if
  // gtag.js itself never finishes loading.
  let recorded = false;
  const recordSent = () => {
    if (recorded) return;
    recorded = true;
    fs.setDoc(ref, { examPurchaseEventSent: true }, { merge: true })
      .catch(e => console.warn('[Analytics] failed to record examPurchaseEventSent:', e.message));
  };

  gtag('event', 'purchase', {
    currency:       'USD',
    value:          49,
    transaction_id: transactionId,
    transport_type: 'beacon',
    event_callback: recordSent,
    event_timeout:  1000,
  });
  // Also fire the legacy "exam_purchase" name alongside the GA4-standard
  // "purchase" event above — kept until any GA4 Key Event / Ads conversion
  // configured against "exam_purchase" can be confirmed unused and removed.
  gtag('event', 'exam_purchase', {
    currency:       'USD',
    value:          49,
    transaction_id: transactionId,
    transport_type: 'beacon',
  });
  setTimeout(recordSent, 1000);
}

// localStorage key set by confirmPaymentAndUnlock when a post-checkout poll
// never confirms enrollment — persisted (not just in-memory) so a page
// reload doesn't silently drop the "don't pay again" warning and re-enable
// the checkout CTA. Cleared again the moment enrollment is ever confirmed,
// by markEnrolled below.
const PAYMENT_NEEDS_REVIEW_KEY = 'cca_payment_needs_review';
const PENDING_PURCHASE_KEY = 'cca_pending_purchase';
// Guest-return fix (21 Nov 2026). A second record beside PENDING_PURCHASE_KEY,
// which stays a bare '1' because three readers compare it to '1'. This one
// carries WHEN this browser came back from Stripe with ?paid=true and, when
// known, WHICH product the guest had clicked. It is what stops a second trip
// to Stripe from the same browser (see repeatPurchaseBlock). It is removed the
// moment access is found (markEnrolled, applyProductClaims) and is ignored and
// removed once it is older than 24 hours. A browser that carries only the old
// '1' key, which has no time in it, is never held back.
const PAID_FLAG_META_KEY = 'cca_pending_purchase_meta';
// Written just before a guest leaves for Stripe, so the return can tell which
// product the payment was for: all three Payment Links come back to the same
// ?paid=true address.
const GUEST_CHECKOUT_PRODUCT_KEY = 'cca_guest_checkout_product';
const PAID_FLAG_TTL_MS = 24 * 60 * 60 * 1000;

function paymentDismissBtn() {
  return "<button onclick=\"document.getElementById('success-banner').style.display='none'\" style=\"margin-left:16px;color:var(--green);text-decoration:underline;font-size:.85rem;min-height:44px\">Dismiss</button>";
}

// #success-banner exists in index.html only. /diagnostic/ loads app.js but has
// no such element, so every `if (banner)` guard in this file silently no-ops
// there — which is the page the buy button lives on and the page view_offer
// fires from. This returns something to render payment-block copy into: the
// banner where there is one, otherwise a panel inside the auth modal, which was
// ported onto /diagnostic/ verbatim (same ids, same styling, its own close
// button). Nothing is added to either HTML file — the panel is created here on
// first use and reused after that.
function paymentBlockHost() {
  const banner = document.getElementById('success-banner');
  if (banner) return banner;
  const modal = document.getElementById('auth-modal');
  const shell = modal && modal.querySelector('.modal');
  if (!shell) return null;
  let panel = document.getElementById('payment-block-msg');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'payment-block-msg';
    panel.style.cssText = 'display:none;font-size:.9rem;line-height:1.6;color:var(--text2)';
    shell.appendChild(panel);
  }
  return panel;
}

// Reveal whatever paymentBlockHost() handed back. For #success-banner this is
// exactly what every existing call site already does, so behaviour on / is
// unchanged. For the modal panel it also clears the form, spinner and welcome
// panels so the message is the only thing showing, and opens the modal.
function showPaymentBlock(host, title) {
  if (!host) return;
  if (host.id === 'success-banner') { host.style.display = 'block'; return; }
  ['auth-form-area', 'auth-loading', 'auth-welcome', 'auth-error', 'auth-modal-subtitle'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  const titleEl = document.getElementById('auth-modal-title');
  if (titleEl && title) titleEl.textContent = title;
  host.style.display = 'block';
  const modal = document.getElementById('auth-modal');
  if (modal) modal.classList.add('show');
  document.body.style.overflow = 'hidden';
}

// Shown once enrollment is confirmed — see markEnrolled. Extracted because it
// was duplicated in both the manual-review and pending-purchase branches there.
function paymentSuccessBody() {
  return 'Payment successful! Welcome to the Claude Certified Architect course.';
}

function paymentSuccessMsg() {
  return paymentSuccessBody() + paymentDismissBtn();
}

// Shown to a guest (no account) returning from Stripe checkout — see the
// anonymous-branch ?paid=true handling and PENDING_PURCHASE_KEY. Extracted so
// the boot-time restore and the original guest branch render byte-identical
// markup instead of duplicating the string.
function pendingPurchaseMsg() {
  return 'Payment received. One step left: create your free account with <strong>the same email you used at checkout</strong>, and your access opens right away. No need to pay again. ' +
    '<button onclick="showPaidSignupBox(null)" style="margin-left:8px;color:var(--green);text-decoration:underline;font-size:.85rem;min-height:44px">Create my account</button>' +
    paymentDismissBtn();
}

// The same sentence as plain text, for the sign-up box (showPaidSignupBox).
function pendingPurchaseText() {
  return 'Payment received. One step left: create your free account with the same email you used at checkout, and your access opens right away. No need to pay again.';
}

// The 24-hour record described at PAID_FLAG_META_KEY, or null when there is
// none, when it cannot be read, or when it is older than 24 hours (it is then
// removed). product is 'ccar', 'ccdv', 'bundle' or null (not known).
function readPaidFlag() {
  try {
    const raw = localStorage.getItem(PAID_FLAG_META_KEY);
    if (!raw) return null;
    const m = JSON.parse(raw);
    const age = (m && typeof m.t === 'number') ? Date.now() - m.t : NaN;
    if (!(age >= 0 && age <= PAID_FLAG_TTL_MS)) { localStorage.removeItem(PAID_FLAG_META_KEY); return null; }
    return { t: m.t, product: (m.product === 'ccar' || m.product === 'ccdv' || m.product === 'bundle') ? m.product : null };
  } catch (e) { return null; }
}

function clearPaidFlag() {
  try { localStorage.removeItem(PAID_FLAG_META_KEY); localStorage.removeItem(GUEST_CHECKOUT_PRODUCT_KEY); } catch (e) {}
}

// Whether a signed-out click on a buy button for `product` is held back
// because this browser paid as a guest in the last 24 hours and no account
// with access has signed in since. null = not held back, which is the answer
// in every browser that has no record. When the record names the product,
// only that product is held back (a bundle payment covers all three buttons).
// When it does not, every button is held back and the box offers a way on.
function repeatPurchaseBlock(product) {
  const f = readPaidFlag();
  if (!f) return null;
  if (!f.product) return { known: false, paid: null };
  if (f.product === 'bundle' || f.product === product) return { known: true, paid: f.product };
  return null;
}

// The sign-up box with the payment message above the form: opened on the
// guest return from Stripe, from the bar's button, and in place of a second
// trip to Stripe. continueProduct, when given, adds the small link that goes
// on to checkout for that product exactly as a click did before this fix.
function showPaidSignupBox(continueProduct) {
  openAuthModal('signup');
  const sub = document.getElementById('auth-modal-subtitle');
  if (!sub) return;
  sub.textContent = pendingPurchaseText();
  if (continueProduct) {
    const more = document.createElement('button');
    more.type = 'button';
    more.textContent = 'Buying a different product? Continue to checkout';
    more.style.cssText = 'display:block;margin:6px 0 0;padding:0;background:none;border:none;color:var(--text2);text-decoration:underline;font-size:.8rem;line-height:1.5;cursor:pointer;min-height:44px;text-align:left';
    more.onclick = function () { window.__allowRepeatCheckout = true; openPaymentModal(continueProduct); };
    sub.appendChild(more);
  }
  sub.style.display = 'block';
  // #success-banner is fixed at z-index 210 and the modal overlay is 200, so
  // the bar would lie across the top of this box and cover its title and the
  // message above (all of both at phone width). While the box is open the bar
  // goes behind the overlay; it comes back the moment the box closes.
  const bar = document.getElementById('success-banner');
  const modal = document.getElementById('auth-modal');
  if (bar && modal && typeof MutationObserver !== 'undefined' && bar.style.zIndex !== '190') {
    const barZ = bar.style.zIndex;
    bar.style.zIndex = '190';
    const watch = new MutationObserver(function () {
      if (!modal.classList.contains('show')) { bar.style.zIndex = barZ; watch.disconnect(); }
    });
    watch.observe(modal, { attributes: true, attributeFilter: ['class'] });
  }
}

// Body split out from the message so the modal fallback can render the same
// copy without paymentDismissBtn(), whose onclick hardcodes #success-banner and
// would throw on a page that has none. / renders byte-identical markup.
function unmatchedPaymentBody() {
  return "We couldn't automatically match this payment to your account. <strong>Please don't pay again</strong> — " +
    "email <a href=\"mailto:support@claudecertifiedarchitects.com\" style=\"color:var(--green);text-decoration:underline\">support@claudecertifiedarchitects.com</a> " +
    "with your payment receipt and we'll sort it out manually.";
}

function unmatchedPaymentMsg() {
  return unmatchedPaymentBody() + paymentDismissBtn();
}

// Shown when the post-checkout poll times out before enrollment confirms —
// distinct from unmatchedPaymentMsg because here we KNOW the payment was
// received; activation is just slower than the poll window (Render cold start).
// Softer tone: reassure, don't alarm. The localStorage flag set by
// flagPaymentNeedsReview still prevents a second checkout attempt.
// Body/Msg split on the same pattern as unmatchedPaymentBody/Msg: the modal
// host on /diagnostic/ cannot carry paymentDismissBtn(), whose onclick
// hardcodes #success-banner.
function paymentActivationTimeoutBody() {
  return "<strong>Your payment was received ✓</strong> — account activation is taking a little longer than usual. " +
    "Please <button onclick=\"window.location.reload()\" style=\"color:var(--green);text-decoration:underline;background:none;border:none;cursor:pointer;font-size:inherit;padding:0;min-height:44px\">reload this page</button> " +
    "in a minute or two. If you still don’t have access after 5 minutes, email " +
    "<a href=\"mailto:support@claudecertifiedarchitects.com\" style=\"color:var(--green);text-decoration:underline\">support@claudecertifiedarchitects.com</a> " +
    "with your receipt and we’ll activate manually.";
}

function paymentActivationTimeoutMsg() {
  return paymentActivationTimeoutBody() + paymentDismissBtn();
}

// Local-state setter for `enrolled` that funnels through the guarded,
// fire-once analytics check above. Every place that discovers enrollment
// calls this instead of assigning `enrolled = true` directly, so the
// conversion event lives in exactly one place rather than being scattered
// (and duplicated, or missed) across each detection path.
function markEnrolled(user) {
  enrolled = true;
  ownedProducts.ccar = true;
  // Persist enrollment state so nav-auth.js can show it on static pages
  // without a Firestore round-trip.
  try { localStorage.setItem('cca_enrolled', 'true'); } catch(e) {}
  // Not nested in the manual-review branch below — a guest who was never
  // flagged for manual review is the normal case, and the visibilitychange
  // listener (see attemptPendingClaim) needs this cleared the moment
  // enrollment is actually confirmed, or it keeps re-attempting the claim
  // forever.
  window.__pendingVerification = false;
  let bannerRewritten = false;
  if (window.__paymentNeedsManualReview) {
    window.__paymentNeedsManualReview = false;
    try { localStorage.removeItem(PAYMENT_NEEDS_REVIEW_KEY); } catch(e) {}
    const banner = document.getElementById('success-banner');
    if (banner) {
      banner.innerHTML = paymentSuccessMsg();
      banner.style.display = 'block';
    }
    bannerRewritten = true;
  }
  // Not nested in the manual-review branch above: a guest who was NEVER
  // flagged for manual review is the normal case, and may still have the
  // "create an account" banner up (or persisted in localStorage) that needs
  // to flip to the success message now that enrollment is confirmed. The
  // bannerRewritten guard stops this from overwriting the manual-review
  // branch's write if both flags were somehow set in the same call — the key
  // and flag still clear either way.
  try { localStorage.removeItem(PENDING_PURCHASE_KEY); } catch(e) {}
  clearPaidFlag();
  if (window.__pendingPurchaseShown) {
    window.__pendingPurchaseShown = false;
    if (!bannerRewritten) {
      const banner = document.getElementById('success-banner');
      if (banner) {
        banner.innerHTML = paymentSuccessMsg();
        banner.style.display = 'block';
      }
    }
  }
  // Refresh nav badge + dashboard cards here so enrollment always renders
  // immediately, regardless of which call site reached us. Two call sites
  // previously left the UI stale after granting access: the Firestore
  // fallback (docSnap.data().enrolled, ~line 579) and the webhook-claim path
  // inside claimPendingEnrollment() (~line 1449) — neither was followed by a
  // refresh, so an enrolled user could sit on a page still showing FREE/
  // LOCKED until something else happened to re-render. Both functions are
  // assignment-only and idempotent (see updateNavUI/updateDashCards), so
  // calling them here is safe even for callers that already refresh
  // themselves right after markEnrolled() — the external calls at
  // onAuthStateChanged (521-523), attemptPendingClaim (1516-1517),
  // confirmPaymentAndUnlock (1748-1749) and startTest (4126-4127) become
  // redundant but harmless, and are left in place rather than edited.
  updateNavUI();
  updateDashCards();
  maybeFireExamPurchaseEvent(user);
  try { activeBank().catch(function () {}); } catch (e) {}   // prefetch of the paid bank, never awaited here (see BANK SOURCE)
  seenPrefetch();   // the seen record of each owned product, beside the bank, never awaited (see UNSEEN FIRST)
}

// Ask the webhook server whether a "pending enrollment" exists for the
// current user's verified email. This covers the case where someone paid via
// Stripe BEFORE creating a site account (or checked out with a different
// email than the one they later sign up / log in with): the webhook couldn't
// find a matching Firebase user at payment time, so it stashed the purchase
// server-side. When the matching account shows up, we claim it here. Returns
// true if enrollment was applied.
//
// De-duped against concurrent callers: onAuthStateChanged calls this on every
// sign-in, and the post-signup welcome-panel logic (submitAuth /
// signInWithGoogle) now also calls it right after account creation — both can
// fire within the same tick. Sharing one in-flight promise means concurrent
// callers await the same single /claim-enrollment round-trip and see the
// same resolved result, instead of racing two requests that could each pass
// the server's pendingDoc.exists() check before either deletes it (double
// claim + double GA4 purchase fire).
let __claimPendingPromise = null;
async function claimPendingEnrollment(user) {
  if (!user) return { enrolled: false, reason: null };
  if (__claimPendingPromise) return __claimPendingPromise;
  __claimPendingPromise = (async () => {
    try {
      // Force-refresh: the SDK's cached ID token is a snapshot from whenever
      // it was last minted and does NOT update itself when emailVerified
      // flips server-side (e.g. the user clicks the verification link in
      // another tab). Without `true` here, a just-verified user would keep
      // sending a stale token whose email_verified claim still reads false,
      // and the server-side gate in /claim-enrollment would keep rejecting
      // a perfectly legitimate claim.
      const token = await fbAuth.getIdToken(user, true);
      const resp  = await fetch(WEBHOOK_BASE + '/claim-enrollment', {
        method:  'POST',
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (!resp.ok) return { enrolled: false, reason: null };
      const data = await resp.json();
      if (data.enrolled) {
        await fbAuth.getIdTokenResult(user, true); // refresh local claim cache
        markEnrolled(user);
        return { enrolled: true, reason: null };
      }
      // data.reason surfaces server-side gates, e.g. 'unverified_email' — a
      // pending purchase exists for this address, but we won't hand it over
      // until the account proves it controls that inbox (see /claim-enrollment).
      return { enrolled: false, reason: data.reason || null };
    } catch (e) {
      console.warn('[Enrollment] claim check failed:', e.message);
      return { enrolled: false, reason: null };
    }
  })();
  try {
    return await __claimPendingPromise;
  } finally {
    __claimPendingPromise = null;
  }
}

// Toggles the post-signup welcome panel (#auth-welcome, static markup in
// index.html / diagnostic/index.html) between its default "buy now" state
// and a "you already have a pending purchase" state. Non-destructive (hides/
// shows rather than rewriting the button away) so it's safe to call more
// than once. One JS-side source of truth means neither HTML file needs a
// second static block for the pending-purchase case.
function renderAuthWelcome(pendingUnverified) {
  const panel = document.getElementById('auth-welcome');
  if (!panel) return;
  const buyBtn = panel.querySelector('.btn-primary');
  let pendingMsg = document.getElementById('auth-welcome-pending-msg');
  if (pendingUnverified) {
    if (buyBtn) buyBtn.style.display = 'none';
    if (!pendingMsg) {
      pendingMsg = document.createElement('p');
      pendingMsg.id = 'auth-welcome-pending-msg';
      pendingMsg.style.cssText = 'color:var(--text2);font-size:.9rem;margin:0 0 10px;line-height:1.5';
      if (buyBtn) buyBtn.insertAdjacentElement('beforebegin', pendingMsg);
    }
    pendingMsg.textContent = "We found a pending $49 purchase for this email — verify your address (check your inbox) to unlock it. No need to pay again.";
    pendingMsg.style.display = 'block';
  } else {
    if (buyBtn) buyBtn.style.display = '';
    if (pendingMsg) pendingMsg.style.display = 'none';
    // Third state, additive: the buy button above stays visible. Restored
    // 16 Sep 2026 from ce058a2, which 94dedc5 removed after three same-address
    // false positives in twelve hours from rendering to every new signup. Now
    // gated on local evidence of a Stripe return, so a signup that never
    // visited checkout never sees it. Row 301's equality check lives in the
    // route (scripts/stripe-webhook.js, /link-purchase-request).
    if (hasLocalPurchaseEvidence()) renderAlreadyPaidPrompt(panel, buyBtn);
  }
  panel.style.display = 'block';
  // The signup that produced this panel was not aborted by a dismissal, so
  // the account exists whether or not the overlay is still showing. Bring it
  // back rather than telling a brand-new customer nothing; see
  // ensureAuthModalVisible.
  ensureAuthModalVisible();
}

// Local evidence that THIS browser returned from Stripe checkout without an
// account: window.__pendingPurchaseShown and PENDING_PURCHASE_KEY are set only
// by the anonymous ?paid=true return (see the DOMContentLoaded restore block
// and the anonParams handling in onAuthStateChanged) and cleared only by
// markEnrolled(). The signup path already reads the same two sources to pick
// the verification continueUrl. A free signup with no Stripe visit has
// neither, and that population produced every one of the three false
// positives that led to 94dedc5.
function hasLocalPurchaseEvidence() {
  if (window.__pendingPurchaseShown) return true;
  try { return localStorage.getItem(PENDING_PURCHASE_KEY) === '1'; } catch (e) { return false; }
}

// The third state for the welcome panel. The two branches in renderAuthWelcome
// cover "we found your purchase" and "you are new", and the guest who paid
// under one address and then signed in under another falls between them: no
// pending_enrollments record matches the token's email, so they are handed the
// $49 button with nothing on screen acknowledging the charge they already made.
// Additive: the button stays where it was. Grants nothing: it collects one
// string and hands it to a human, and the copy says so.
//
// Built here rather than in markup because #auth-welcome is static in two files
// (index.html, diagnostic/index.html) and one JS source keeps them from
// drifting. No paymentBlockHost() needed: unlike #success-banner, #auth-welcome
// exists in both files, so this renders on /diagnostic/ unchanged.
function renderAlreadyPaidPrompt(panel, buyBtn) {
  if (document.getElementById('auth-welcome-paid-prompt')) return;

  const wrap = document.createElement('div');
  wrap.id = 'auth-welcome-paid-prompt';
  wrap.className = 'form-group';
  wrap.style.cssText = 'margin:0 0 14px;text-align:left';
  wrap.innerHTML =
    '<p style="color:var(--text2);font-size:.85rem;line-height:1.5;margin:0 0 8px">' +
      '<strong>Already paid?</strong> If you checked out under a different email address, tell us which one. ' +
      'We compare it with the payment record and email you at both addresses. ' +
      'Access is not switched on automatically. You can also email ' +
      '<a href="mailto:support@claudecertifiedarchitects.com" style="color:var(--green);text-decoration:underline">' +
      'support@claudecertifiedarchitects.com</a> directly.' +
    '</p>' +
    '<div style="display:flex;gap:8px;align-items:stretch">' +
      '<input id="auth-welcome-paid-email" type="email" autocomplete="email" ' +
        'placeholder="Email used at checkout" aria-label="Email address used at checkout" ' +
        'style="flex:1;min-width:0;font-size:.85rem;min-height:44px">' +
      '<button type="button" id="auth-welcome-paid-btn" class="btn-secondary" ' +
        'style="padding:0 14px;font-size:.85rem;min-height:44px;white-space:nowrap">Send</button>' +
    '</div>' +
    '<p id="auth-welcome-paid-status" role="status" aria-live="polite" ' +
      'style="color:var(--text2);font-size:.8rem;line-height:1.5;margin:8px 0 0;display:none"></p>';

  if (buyBtn) buyBtn.insertAdjacentElement('beforebegin', wrap);
  else panel.appendChild(wrap);

  document.getElementById('auth-welcome-paid-btn')
    .addEventListener('click', submitPurchaseLinkRequest);

  // The denominator: new signups who see the prompt at all, against which
  // purchase_link_requested is the hit rate. Since the render is gated on local
  // purchase evidence, this now counts signups that returned from Stripe.
  if (typeof gtag !== 'undefined') {
    gtag('event', 'already_paid_prompt_shown', { page_path: location.pathname });
  }
}

// Posts the checkout address the visitor names to /link-purchase-request. That
// endpoint writes a record and alerts a human unless the named address equals
// the account address (row 301's equality check). It does not enrol anyone, and
// nothing here should ever be changed to expect that it might.
async function submitPurchaseLinkRequest() {
  const input  = document.getElementById('auth-welcome-paid-email');
  const btn    = document.getElementById('auth-welcome-paid-btn');
  const status = document.getElementById('auth-welcome-paid-status');
  if (!input || !status) return;

  const show = function(msg) { status.textContent = msg; status.style.display = 'block'; };
  const value = (input.value || '').trim();

  if (!value || value.indexOf('@') < 1) {
    show('Please enter the email address you used at checkout.');
    input.focus();
    return;
  }
  if (!currentUser) {
    show('Please sign in first, then tell us which address you used.');
    return;
  }

  if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
  try {
    const token = await fbAuth.getIdToken(currentUser);
    const resp  = await fetch(WEBHOOK_BASE + '/link-purchase-request', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body:    JSON.stringify({ checkoutEmail: value })
    });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);

    input.parentElement.style.display = 'none';
    show('Thanks. We have both addresses. We will check the payment record and email you. ' +
         'Please do not pay again in the meantime.');
    if (typeof gtag !== 'undefined') {
      gtag('event', 'purchase_link_requested', { page_path: location.pathname });
    }
  } catch (e) {
    // Never dead-end someone who has already paid once. A cold Render dyno or a
    // dropped connection must not leave them staring at the $49 button with the
    // impression that telling us failed, so this falls back to the address in
    // the copy above rather than reporting a bare error.
    console.warn('[link-request] submit failed:', e.message);
    show('We could not send that just now. Please email ' +
         'support@claudecertifiedarchitects.com with both email addresses. Please do not pay again.');
    if (btn) { btn.disabled = false; btn.textContent = 'Send'; }
  }
}

// Extracted from unlock-now-btn's click handler below. Also used by the
// ?claim=1 landing path (onAuthStateChanged) and the visibilitychange
// listener below so all three trigger the identical unlock sequence.
// opts.navigate (default true) lets the caller skip showSection('dashboard')
// — the visibilitychange listener passes navigate:false since it can fire
// while the user is mid-read on a different section; the button and the
// ?claim=1 landing both want the original unconditional-navigate behavior
// and pass nothing. Deliberately does NOT touch button-specific UI (disabled
// state, textContent, statusEl) — those stay in the click handler, the only
// caller that renders a status message on failure. fbAuth.reload/getIdToken
// CAN throw (network failure) and are left uncaught here, same as before
// this was extracted — callers that must stay silent on failure (?claim=1
// landing, visibilitychange) wrap this call in their own try/catch.
async function attemptPendingClaim(user, opts) {
  const navigate = !opts || opts.navigate !== false;
  await fbAuth.reload(user);
  await fbAuth.getIdToken(user, true);
  const claim = await claimPendingEnrollment(user);
  if (claim.enrolled) {
    markEnrolled(user);
    updateNavUI();
    updateDashCards();
    if (navigate) showSection('dashboard');
    // Host rather than #success-banner: this is the success end of the
    // pending-verification flow, and on /diagnostic/ that flow now runs in the
    // modal (see showPendingVerificationBanner). Without this the unlock button
    // there would confirm nothing on the one page it was just made to work on.
    const host = paymentBlockHost();
    if (host) {
      host.innerHTML = host.id === 'success-banner' ? paymentSuccessMsg() : paymentSuccessBody();
      showPaymentBlock(host, 'You are enrolled');
    }
  }
  return claim;
}

// Shown when a pending Stripe purchase exists for this account's email but
// the account hasn't verified ownership of that inbox yet. This is the
// user-facing side of the email_verified gate in /claim-enrollment: without
// it, legitimate pre-signup purchasers would see their claim silently fail
// and have no idea why or what to do about it.
function showPendingVerificationBanner(user) {
  if (!user) return;
  // Was `const banner = ...; if (!banner || !user) return;`. #success-banner
  // exists in index.html only, so on /diagnostic/ this returned immediately and
  // /pre-checkout's pending_purchase exit rendered nothing at all. The button
  // wiring below looks its controls up by id, so it runs unchanged in either
  // host. INTENTIONAL BEHAVIOUR CHANGE: __pendingVerification is now set on the
  // fallback path too, which arms the visibilitychange auto-claim listener for
  // /diagnostic/ buyers — without it someone who verifies in another tab never
  // unlocks, which is a worse outcome than the dead button.
  const host = paymentBlockHost();
  if (!host) return;
  const onBanner = host.id === 'success-banner';
  window.__pendingVerification = true;
  const email = user.email || 'your email address';
  const btn = "style=\"margin-left:8px;color:var(--green);text-decoration:underline;font-size:.85rem;min-height:44px\"";
  // Dismiss only in the banner: the modal has its own close button, and this
  // onclick hardcodes #success-banner.
  const dismissBtn = onBanner
    ? "<button onclick=\"document.getElementById('success-banner').style.display='none'\" style=\"margin-left:16px;color:var(--green);text-decoration:underline;font-size:.85rem;min-height:44px\">Dismiss</button>"
    : '';
  // If the original sendEmailVerification() call (fired at signup) failed,
  // telling this person to "click the link in the email" sends them to wait
  // on a message that was never sent. Lead with the resend action instead so
  // there's an actual path forward — see window.__verificationSendFailed.
  const sendFailed = window.__verificationSendFailed === true;
  const introMsg = sendFailed
    ? 'We found a pending purchase for <strong>' + email + '</strong>, but we weren&rsquo;t able to send the verification email automatically. ' +
      'Click "Resend verification email" below, then open the link in that email and hit "I&rsquo;ve verified" — no need to reload the page. ' +
      'Already verified? Just log in again from any browser or device — it&rsquo;ll unlock automatically.'
    : 'We found a pending purchase for <strong>' + email + '</strong> — verify your email address to unlock it. ' +
      'Click the link in the verification email, then hit "I&rsquo;ve verified" below — no need to reload the page. ' +
      'Already verified? Just log in again from any browser or device — it&rsquo;ll unlock automatically.';
  host.innerHTML =
    introMsg +
    ' <button id="unlock-now-btn" ' + btn + '>I&rsquo;ve verified &mdash; unlock now</button>' +
    ' <button id="resend-verify-btn" ' + btn + '>Resend verification email</button>' +
    ' <span id="verify-status-msg" style="display:block;margin-top:6px;font-size:.85rem;opacity:.85"></span>' +
    dismissBtn;
  showPaymentBlock(host, 'Verify your email to unlock');

  const statusEl  = document.getElementById('verify-status-msg');
  const unlockBtn = document.getElementById('unlock-now-btn');
  const resendBtn = document.getElementById('resend-verify-btn');

  // "I've verified — unlock now": the user's local `user` object is a
  // snapshot from sign-in time and never updates itself when emailVerified
  // flips server-side after they click the link in another tab. Without an
  // explicit recheck path, they'd be stuck staring at this banner until they
  // happen to reload the page (which re-fires onAuthStateChanged → forces a
  // token refresh) or up to ~an hour passes and the SDK auto-refreshes the
  // token on its own. This button does that recheck on demand:
  //   1. user.reload()      — re-fetches the account record from Firebase
  //                            Auth, picking up the new emailVerified value
  //   2. getIdToken(true)   — mints a fresh ID token carrying that value
  //   3. claimPendingEnrollment(user) — retries the claim with that token
  if (unlockBtn) {
    unlockBtn.onclick = async () => {
      const original = unlockBtn.textContent;
      unlockBtn.disabled = true;
      unlockBtn.textContent = 'Checking…';
      if (statusEl) statusEl.textContent = '';
      try {
        const claim = await attemptPendingClaim(user);
        if (claim.enrolled) {
          return;
        }
        if (statusEl) {
          statusEl.textContent = (claim.reason === 'unverified_email')
            ? "Still showing as unverified — make sure you clicked the link in the email (check spam too), then try again."
            : "No pending purchase matches " + (user.email || 'this account') + ". This usually means you checked out with a " +
              "different email address. Try logging out and creating (or logging into) an account using the exact email " +
              "address you entered at Stripe checkout — that's the email your purchase is linked to. Still stuck? Email " +
              "support@claudecertifiedarchitects.com with your payment receipt and we'll sort it out manually.";
        }
      } catch (e) {
        console.warn('[Enrollment] manual unlock check failed:', e.message);
        if (statusEl) statusEl.textContent = 'Something went wrong checking your status — please try again in a moment.';
      } finally {
        if (unlockBtn.isConnected) {
          unlockBtn.disabled = false;
          unlockBtn.textContent = original;
        }
      }
    };
  }

  if (resendBtn) {
    resendBtn.onclick = () => {
      resendBtn.disabled = true;
      resendBtn.textContent = 'Sending…';
      fbAuth.sendEmailVerification(user, VERIFY_ACTION_CODE_SETTINGS_CLAIM)
        .then(() => {
          window.__verificationSendFailed = false;
          resendBtn.textContent = 'Sent — check your inbox';
        })
        .catch(e => {
          console.warn('[Enrollment] resend verification failed:', e.message);
          window.__verificationSendFailed = true;
          resendBtn.disabled = false;
          resendBtn.textContent = 'Resend verification email';
          if (statusEl) statusEl.textContent = "That didn't go through — please wait a moment and try again, or check that " + (user.email || 'your email address') + " is correct.";
        });
    };
  }
}

// The verification link opens the OS default browser, which may not be the
// browser/tab holding this session (observed live). The ?claim=1 landing
// path above only covers coming back on the same tab; this covers verifying
// in a different tab of the same browser and switching back to this one.
// Debounced with a single in-flight boolean — no retry loop. Silent on
// failure, same as the ?claim=1 path: the banner / button stays the visible
// fallback. navigate:false — this can fire while the user is mid-read on a
// different section; only the button and the ?claim=1 landing jump to the
// dashboard.
let _pendingClaimAttemptInFlight = false;
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible') return;
  if (!window.__pendingVerification) return;
  if (_pendingClaimAttemptInFlight) return;
  if (!currentUser) return;
  _pendingClaimAttemptInFlight = true;
  try {
    await attemptPendingClaim(currentUser, { navigate: false });
  } catch (e) {
  } finally {
    _pendingClaimAttemptInFlight = false;
  }
});

// Shown when claimPendingEnrollment() finds and applies a pending purchase
// during a plain sign-in — the cross-browser/new-device case where the buyer
// verified their email in one browser and is now logging in fresh in
// another. Previously silent: markEnrolled() only touches the banner for the
// unrelated __paymentNeedsManualReview case, so this was the one path with
// no on-screen confirmation at all. Only reached from the `if (!enrolled)`
// block in onAuthStateChanged, which is itself skipped once custom claims or
// the Firestore doc already show the user enrolled — so this fires on the
// transition only, never on a later page load by an already-enrolled user.
function showEnrollmentClaimedBanner(user) {
  const banner = document.getElementById('success-banner');
  if (!banner) return;
  banner.innerHTML = "Your purchase is confirmed and your practice access is unlocked. Everything is ready below." + paymentDismissBtn();
  banner.style.display = 'block';
}

// Poll server-verified enrollment sources for a short window after returning
// from Stripe checkout. We never grant access locally based on the URL alone
// — every source checked here (custom claims, Firestore "enrolled" field via
// source:'server', and the claim-enrollment endpoint) is written exclusively
// by the webhook's Admin SDK, which only runs after Stripe confirms payment.
// This just closes the gap between "Stripe redirected me back" and "the
// webhook (possibly cold-starting on Render's free tier) has finished."
//
// Now that checkout requires login and carries client_reference_id (see
// openPaymentModal / the webhook), this poll should basically always
// succeed within the window — a timeout here means something went wrong
// server-side (e.g. the webhook never fired), not a typo'd email. If the
// window still expires without confirmation, don't tell the user to "refresh
// shortly" (which just invites a second $49 charge); flag the payment for
// manual support follow-up instead — see unmatchedPaymentMsg /
// PAYMENT_NEEDS_REVIEW_KEY and the gate in openPaymentModal.
let _confirmingPayment = false;
async function confirmPaymentAndUnlock(user) {
  if (_confirmingPayment || !user) return;
  _confirmingPayment = true;

  // May be null: #success-banner exists in index.html only, and this function
  // runs on any page loading app.js that sees ?paid=true — /diagnostic/
  // included. Every use below is guarded, and flagPaymentNeedsReview()
  // tolerates null.
  const banner     = document.getElementById('success-banner');
  const dismissBtn = paymentDismissBtn();
  // Cleared in finally whether the poll succeeds, times out, or throws.
  let midwayUpdate = null;

  try {
    await ensureFirestore();

    if (banner) {
      banner.innerHTML = 'Payment received — activating your account&hellip; this can take up to 3 minutes on first access.' + dismissBtn;
      banner.style.display = 'block';
    }

    // 180 s covers a Render cold start (~30–60 s boot) plus full webhook
    // processing time. Median observed delay is ~72 s; worst case ~300 s on
    // a very cold dyno. With an always-on instance this window will almost
    // never be needed — the poll will confirm in the first 1–2 iterations.
    const deadline = Date.now() + 180000;
    let confirmed  = false;
    // B3: what the account owned when the poll started; a grant of anything
    // new confirms. CCAR-F keeps the Firestore and pending-claim fallbacks.
    const hadCcar = owns('ccar'), hadCcdv = owns('ccdv');
    let gained = null;

    // At the old 75 s threshold, swap to a reassuring mid-wait message so
    // users who see the spinner past one minute don't think something failed.
    midwayUpdate = setTimeout(() => {
      if (banner && !confirmed && banner.style.display !== 'none') {
        banner.innerHTML = 'Still activating — almost there&hellip; (server may be warming up)' + dismissBtn;
      }
    }, 80000);

    while (!confirmed && Date.now() < deadline) {
      try {
        const tok = await fbAuth.getIdTokenResult(user, true);
        // B2: a CCAR-F grant may arrive as products.ccar as well as enrolled.
        applyProductClaims(tok.claims);
        const nowCcar = tok.claims.enrolled || (tok.claims.products && tok.claims.products.ccar === true);
        const nowCcdv = !!(tok.claims.products && tok.claims.products.ccdv === true);
        if (nowCcar && !hadCcar) { confirmed = true; gained = 'ccar'; }
        if (nowCcdv && !hadCcdv) { confirmed = true; gained = gained ? 'bundle' : 'ccdv'; }
      } catch (e) {}

      if (!confirmed && !hadCcar) {
        try {
          const fs = window.__fs;
          const docSnap = await fs.getDocFromServer(fs.doc(db, 'users', user.uid));
          if (docSnap.exists() && docSnap.data().enrolled) { confirmed = true; gained = 'ccar'; }
        } catch (e) {}
      }

      if (!confirmed && !hadCcar) {
        const claim = await claimPendingEnrollment(user);
        if (claim.enrolled) {
          confirmed = true; gained = 'ccar';
        } else if (claim.reason === 'unverified_email') {
          // No amount of polling fixes this — the account must verify its
          // email before the server will release the pending enrollment.
          // Stop spinning and hand the user something actionable instead of
          // a three-minute "still confirming…" message that will never resolve.
          showPendingVerificationBanner(user);
          return;
        }
      }
      if (!confirmed) await new Promise(r => setTimeout(r, 5000));
    }

    if (confirmed) {
      // markEnrolled() also (idempotently, durably-guarded) fires the
      // one-time "exam_purchase" conversion event — see maybeFireExamPurchaseEvent.
      if (gained !== 'ccdv') markEnrolled(user);
      if (gained === 'ccdv' && ccdvLive()) activeProduct = 'ccdv';
      if (banner) banner.innerHTML = (gained === 'ccdv' ? 'Payment successful! Your CCDV-F practice bank is unlocked.' : gained === 'bundle' ? 'Payment successful! Both practice banks are unlocked.' : 'Payment successful! Welcome to the Claude Certified Architect course.') + dismissBtn;
      updateNavUI();
      updateDashCards();
      showSection('dashboard');
    } else {
      // Payment is confirmed in Stripe — enrollment is just taking longer
      // than the poll window. Use a soft message (payment received, reload
      // soon) rather than the alarming "couldn't match" copy. The localStorage
      // flag still prevents the user from accidentally double-purchasing.
      flagPaymentNeedsReview(banner, paymentActivationTimeoutMsg());
    }
  } catch (e) {
    // Covers ensureFirestore() failing to load (e.g. a CDN blip right when
    // the user lands back from Stripe) as well as any other unexpected error.
    // Use the full unmatchedPaymentMsg here — we genuinely don't know what
    // happened, so telling them to contact support is the right call.
    // The finally block resets the guard so onAuthStateChanged can retry.
    console.warn('[Payment] confirmPaymentAndUnlock failed:', e.message);
    flagPaymentNeedsReview(banner);
  } finally {
    if (midwayUpdate !== null) clearTimeout(midwayUpdate);
    _confirmingPayment = false;
  }
}

// Persist "this browser's post-checkout payment never got matched to an
// account" so a reload doesn't drop the warning (see PAYMENT_NEEDS_REVIEW_KEY)
// and route any future checkout-CTA click back to this banner instead of
// Stripe (see openPaymentModal).
function flagPaymentNeedsReview(banner, msg) {
  window.__paymentNeedsManualReview = true;
  try { localStorage.setItem(PAYMENT_NEEDS_REVIEW_KEY, '1'); } catch(e) {}
  // banner is null on any page without #success-banner. Both call sites sit in
  // confirmPaymentAndUnlock's catch block, so the throw was unhandled and took
  // the rest of that handler with it — after the flag and the localStorage
  // write above had already landed. That silently and permanently gated the
  // browser on the one page where the gate then shows nothing.
  if (!banner) return;
  banner.innerHTML = msg !== undefined ? msg : unmatchedPaymentMsg();
  banner.style.display = 'block';
}

// Fire a GA4 begin_checkout event before navigating to Stripe. gtag() queues
// into dataLayer even before gtag.js has loaded, but a queued hit can be lost
// if the page unloads first — so we wait briefly for event_callback (or a 1s
// timeout) before navigating.
//
// checkoutEventSent guards against firing this twice for one checkout intent
// (e.g. openPaymentModal() runs again via onAuthStateChanged's
// pendingCheckout-resume right after a logged-out buyer authenticates) —
// without it, GA4 would log two begin_checkout events for a single click,
// making the funnel's drop-off numbers look better than reality.
let checkoutEventSent = false;

// stripe_arrived: fires on pagehide if a Stripe redirect was initiated but
// the tab is being torn down before we can otherwise confirm the browser
// actually left for Stripe (ad blocker, dead network, backgrounded tab).
// Re-armed per redirect attempt inside go(). stripeRedirectWasGuest is
// captured there too, not read fresh in the handler, because
// openPaymentModal() re-runs via onAuthStateChanged's pendingCheckout-resume
// after a logged-out buyer authenticates — currentUser differs between the
// guest call and the resumed call for the same checkout attempt.
let stripeRedirectAt = 0;
let stripeArrivedFired = false;
let stripeRedirectWasGuest = false;

function onStripePagehide() {
  if (stripeArrivedFired) return;
  if (stripeRedirectAt === 0) return;
  if (Date.now() - stripeRedirectAt > 10000) return;
  if (typeof gtag === 'undefined') return;
  stripeArrivedFired = true;
  gtag('event', 'stripe_arrived', {
    page_path:      location.pathname,
    is_guest:       stripeRedirectWasGuest,
    transport_type: 'beacon',
  });
}

function trackCheckoutAndGo(url) {
  // (B3) see pendingCheckoutProduct() below for the product carried by an intent.
  // The visitor dismissed the modal after the click that got here. Every
  // caller is inside openPaymentModal(), which clears the flag at the top of
  // each attempt, so this only ever means "declined THIS redirect".
  if (checkoutCancelled) return;
  // Clear the checkout intent the moment we commit to the Stripe redirect.
  // This ensures that on ANY return path — bfcache restore OR full reload —
  // onAuthStateChanged finds no intent and does NOT auto-restart checkout.
  window.__pendingCheckout = false;
  try { sessionStorage.removeItem('cca_checkout_intent'); } catch (_) {}
  let navigated = false;
  const go = () => {
    // checkoutCancelled is re-read here, not captured above: the whole point
    // is the ~1s gap between arming the redirect and taking it. event_callback
    // can also fire after a dismissal, and reaches this same guard.
    if (navigated || checkoutCancelled) return;
    navigated = true;
    stripeRedirectAt = Date.now();
    stripeArrivedFired = false;
    stripeRedirectWasGuest = !currentUser;
    window.addEventListener('pagehide', onStripePagehide, { once: true });
    // Navigate via a real <a> click rather than location.href= so GA4's
    // cross-domain linker (configured for buy.stripe.com/checkout.stripe.com
    // in <head>) can decorate this navigation with its session-stitching
    // _gl param — gtag.js wires up linker decoration via a delegated click
    // listener on document, which a plain location assignment bypasses.
    const a = document.createElement('a');
    a.href = url;
    a.style.display = 'none';
    // (Back from Stripe) When this page load was itself the hop from a static
    // page's ?checkout= / ?startTest= link, the homepage must leave no history
    // entry: Stripe replaces it, so Back from Stripe returns to the page the
    // buyer started on. The anchor is still clicked so the linker can decorate
    // the href; the navigation itself is then taken with location.replace().
    const hop = !!window.__checkoutHop;
    if (hop) a.addEventListener('click', function (ev) { ev.preventDefault(); });
    document.body.appendChild(a);
    a.click();
    const finalHref = a.href;
    a.remove();
    if (hop) window.location.replace(finalHref);
  };
  if (checkoutEventSent) { go(); return; }
  checkoutEventSent = true;
  if (typeof gtag !== 'undefined') {
    gtag('event', 'begin_checkout', { value: 49, currency: 'USD', transport_type: 'beacon', event_callback: go, event_timeout: 1000 });
    // The bare timeout is the only guarantee a buyer reaches Stripe when
    // event_callback never fires (gtag.js is deferred to window.onload), so it
    // stays exactly as it was — the handle is kept only so a dismissal can
    // clear it. Nothing about the undismissed path changes.
    _checkoutGoTimer = setTimeout(() => { _checkoutGoTimer = null; go(); }, 1000);
  } else {
    go();
  }
}

function openPaymentModal(product) {
  // B3: which price this click buys. Anything but ccdv or bundle, and anything
  // at all before the launch, is the CCAR-F checkout. An owner of one product
  // asking for the bundle is routed to the other product's upgrade price.
  product = checkoutKeyOf(product);
  if (product === 'bundle' && owns('ccar') && !owns('ccdv')) product = 'ccdv';
  if (product === 'bundle' && owns('ccdv') && !owns('ccar')) product = 'ccar';
  const isUpgrade = ccdvLive() && currentUser && ((product === 'ccdv' && owns('ccar')) || (product === 'ccar' && owns('ccdv')));
  if (typeof gtag !== 'undefined' && product !== 'ccar') { try { gtag('event', 'checkout_product', { product: product, upgrade: !!isUpgrade }); } catch (e) {} }
  // Every path out of here is a fresh checkout attempt, so a dismissal of the
  // PREVIOUS one must not block it. This is the only place the flag is
  // cleared, which is why declining once never sticks.
  checkoutCancelled = false;
  // A previous checkout's post-payment confirmation never matched this
  // browser to an account (see confirmPaymentAndUnlock) — don't let the
  // visitor pay a second time while that's unresolved. Point them back at
  // the "don't pay again, contact support" banner instead of Stripe.
  if (window.__paymentNeedsManualReview) {
    const banner = document.getElementById('success-banner');
    // #success-banner is position:fixed at the top of the viewport, so
    // making it visible is enough — no scrolling needed. If the visitor is
    // scrolled down, bring them to the top so they actually see it.
    if (banner) banner.style.display = 'block';
    else {
      // No banner on this page (/diagnostic/), so the line above no-ops and
      // this exit rendered nothing at all: the visitor clicked buy and the
      // button was dead. Same copy in the modal, minus Dismiss.
      const host = paymentBlockHost();
      if (host) {
        host.innerHTML = unmatchedPaymentBody();
        showPaymentBlock(host, 'Payment already received');
      }
    }
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
    // This gate has never been sized. banner_shown separates the homepage case
    // from /diagnostic/, where #success-banner does not exist and the guard above
    // no-ops, leaving a completely dead buy button.
    if (typeof gtag !== 'undefined') {
      gtag('event', 'payment_review_blocked', {
        banner_shown: !!banner,
        page_path:    location.pathname,
      });
    }
    return;
  }

  if (!currentUser) {
    // Guest checkout — previously this walled off logged-out buyers behind a
    // forced signup modal before they could reach Stripe. The webhook's
    // pending_enrollments + /claim-enrollment path (scripts/stripe-webhook.js)
    // already reconciles a purchase made before a Firebase account exists,
    // keyed by email — so guests can go straight to Stripe and reconcile
    // after the fact instead of signing up first. Safe to reopen now that
    // /pre-checkout also rejects checkout for any caller with an unclaimed
    // pending purchase (see the pending_enrollments guard added there) —
    // that guard is what was missing when this path was last shipped.
    //
    // No client-side debounce — mirrors the logged-in path (see the
    // recent_session branch below), which never blocks a recent/duplicate
    // attempt either: it just proceeds to Stripe. A guest who abandoned
    // Stripe and clicks buy again gets a fresh redirect, not a banner that
    // falsely implies a charge may be in flight.
    // Guest-return fix: this browser came back from Stripe with ?paid=true in
    // the last 24 hours and no account with access has signed in since. A buy
    // button then opens the sign-up box with the payment message instead of
    // going to Stripe a second time (13 Nov 2026: one guest paid twice in
    // three minutes). repeatPurchaseBlock() answers null in every browser
    // without that record, so those reach the lines below unchanged. The
    // "different product" link in the box sets __allowRepeatCheckout for one
    // call and lands on the same lines.
    const _allowRepeat = window.__allowRepeatCheckout === true;
    window.__allowRepeatCheckout = false;
    const _repeat = _allowRepeat ? null : repeatPurchaseBlock(product);
    if (_repeat) {
      // No checkout intent may outlive this, or the sign-up that follows
      // would resume it and send the new account to Stripe.
      window.__pendingCheckout = false;
      try { sessionStorage.removeItem('cca_checkout_intent'); sessionStorage.removeItem('cca_checkout_product'); } catch (e) {}
      showPaidSignupBox(_repeat.known ? null : product);
      if (typeof gtag !== 'undefined') { try { gtag('event', 'repeat_purchase_blocked', { product: _repeat.paid || 'unknown', clicked_product: product, page_path: location.pathname }); } catch (e) {} }
      return;
    }
    if (!paymentLinkFor(product)) { showCheckoutNotOpen(); return; }
    openAuthModalLoading('Redirecting to secure checkout…');
    const guestUrl = new URL(paymentLinkFor(product));
    // Deliberately omit client_reference_id (no Firebase UID yet) and
    // prefilled_email (no known email yet) — Stripe still collects an email
    // at checkout, and the webhook's email-keyed pending_enrollments path
    // reconciles it once this buyer creates/logs into a matching account.
    if (typeof gtag !== 'undefined') { gtag('event', 'guest_checkout_redirect', {}); }
    // Guest-return fix: remember which product this guest is leaving to pay
    // for, so the ?paid=true return can name it (see GUEST_CHECKOUT_PRODUCT_KEY).
    try { localStorage.setItem(GUEST_CHECKOUT_PRODUCT_KEY, JSON.stringify({ t: Date.now(), product: product })); } catch (e) {}
    trackCheckoutAndGo(guestUrl.toString());
    return;
  }

  // Already enrolled — don't send a paying customer back to Stripe. Land on
  // the dashboard if this page has one (homepage); otherwise (e.g.
  // /diagnostic/, which has no dashboard section) go to the homepage, which
  // will show it.
  if (owns(product)) {
    // Fired before the branch below because the no-dashboard path navigates away;
    // beacon for the same reason (precedent: stripe_arrived).
    if (typeof gtag !== 'undefined') {
      gtag('event', 'already_enrolled_click', {
        page_path:      location.pathname,
        transport_type: 'beacon',
      });
    }
    if (document.getElementById('dashboard-section')) {
      closeAuthModal();
      if (ccdvLive()) activeProduct = product === 'ccdv' ? 'ccdv' : 'ccar';
      showSection('dashboard');
    } else {
      openAuthModalLoading('Taking you to your dashboard…');
      window.location.href = '/';
    }
    return;
  }

  // B3: an owner of the other product pays the upgrade price through a Checkout
  // Session the server creates (/create-checkout, prices PRICE_UPGRADE_*); the
  // session carries the uid and email the way the Payment Link does. On any
  // failure the visitor is told the checkout did not open; never a silent
  // redirect to a full-price link.
  if (isUpgrade) {
    openAuthModalLoading('Redirecting to secure checkout…');
    const upCtrl = new AbortController();
    const upTimer = setTimeout(() => upCtrl.abort(), 8000);
    currentUser.getIdToken()
      .then(tok => fetch(WEBHOOK_BASE + '/create-checkout', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' },
        body: JSON.stringify({ product: product }),
        signal: upCtrl.signal,
      }))
      .then(r => r.json())
      .then(result => {
        clearTimeout(upTimer);
        if (checkoutCancelled) return;
        if (result && result.url) trackCheckoutAndGo(result.url);
        else if (result && result.reason === 'already_enrolled') { closeAuthModal(); showSection('dashboard'); }
        else showCheckoutNotOpen();
      })
      .catch(() => { clearTimeout(upTimer); if (!checkoutCancelled) showCheckoutNotOpen(); });
    return;
  }
  if (!paymentLinkFor(product)) { showCheckoutNotOpen(); return; }
  // Brief feedback for the begin_checkout/gtag wait below (up to ~1s) so the
  // click doesn't look like it did nothing while we redirect to Stripe.
  openAuthModalLoading('Redirecting to secure checkout…');
  const url = new URL(paymentLinkFor(product));
  url.searchParams.set('client_reference_id', currentUser.uid);
  url.searchParams.set('prefilled_email', currentUser.email);

  // Best-effort: save GA4 attribution to Firestore so the server-side
  // Measurement Protocol purchase event (fired from stripe-webhook.js after
  // enrollment) can stitch to the original session.
  //
  // Async IIFE — fire-and-forget, never blocks checkout. Awaits
  // ensureFirestore() so window.__fs can never be null at write time
  // (the previous if (window.__fs) guard silently skipped the write for
  // buyers who authenticated during checkout, before Firestore loaded).
  (async () => {
    try {
      await ensureFirestore();
      const fs = window.__fs;
      if (!fs) return;
      const _gaMatch    = document.cookie.match(/(?:^|;)\s*_ga=GA\d+\.\d+\.(\d+\.\d+)/);
      const _gaClientId = _gaMatch ? _gaMatch[1] : null;
      const _gclidAwMatch = document.cookie.match(/(?:^|;)\s*_gcl_aw=(GCL\.[^;]+)/);
      const _gclidAw  = _gclidAwMatch ? _gclidAwMatch[1] : null;
      const _gclidRaw = (_gclidAw ? _gclidAw.replace(/^GCL\.\d+\./, '') : null)
                        || new URLSearchParams(window.location.search).get('gclid')
                        || (() => { try { return sessionStorage.getItem('cca_gclid'); } catch (e) { return null; } })();

      const fsRef = fs.doc(db, 'users', currentUser.uid);
      const writeAttribution = (sid, snum) => {
        const data = {};
        if (_gaClientId)  data.ga4ClientId     = _gaClientId;
        if (_gclidRaw)    data.gclid           = _gclidRaw;
        if (_gclidAw)     data.gclid_aw        = _gclidAw;
        if (sid  != null) data.ga4SessionId    = String(sid);
        if (snum != null) data.ga4SessionNumber = Number(snum);
        if (Object.keys(data).length) {
          fs.setDoc(fsRef, data, { merge: true }).catch(() => {});
        }
      };

      if (typeof gtag !== 'undefined') {
        // Read session_id and session_number in parallel; write once both return.
        let sid = null, snum = null, pending = 2;
        const maybe = () => { if (--pending === 0) writeAttribution(sid, snum); };
        gtag('get', 'G-3ERZD33VQB', 'session_id',     function(v) { sid  = v; maybe(); });
        gtag('get', 'G-3ERZD33VQB', 'session_number',  function(v) { snum = v; maybe(); });
      } else {
        writeAttribution(null, null);
      }
    } catch (e) { /* best-effort, never block checkout */ }
  })();

  // Server-side pre-checkout guard: confirm the account isn't already enrolled
  // and no duplicate checkout is already in flight. Hard 4 s timeout so a cold
  // Render dyno can't freeze a legitimate buyer at the loading screen.
  // Fails open on any error — never block a first-time purchase.
  const _preUrl = url.toString();
  const _preCtrl = new AbortController();
  const _preTimer = setTimeout(() => _preCtrl.abort(), 4000);
  // Published so a dismissal can abort this fetch. The abort alone changes
  // nothing — it lands in the fail-open .catch() below, which redirects — so
  // both settle paths check checkoutCancelled before doing anything.
  _checkoutPreCtrl = _preCtrl;
  currentUser.getIdToken()
    .then(tok => fetch(WEBHOOK_BASE + '/pre-checkout', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json' },
      // B2: the product this click buys. The route reads an absent body as ccar,
      // so the older client keeps working; B3 sends the real product.
      body: JSON.stringify({ product: product }),
      signal: _preCtrl.signal,
    }))
    .then(r => r.json())
    .then(result => {
      clearTimeout(_preTimer);
      if (_checkoutPreCtrl === _preCtrl) _checkoutPreCtrl = null;
      // Dismissed while this was in flight. Every branch below either
      // redirects or navigates, and the visitor has said no to all of them.
      if (checkoutCancelled) return;
      if (result.reason === 'already_enrolled') {
        closeAuthModal();
        if (document.getElementById('dashboard-section')) showSection('dashboard');
        else window.location.href = '/';
      } else if (result.reason === 'pending_purchase') {
        // Server found an unclaimed pending_enrollments record for this
        // account's email — they already paid once under this email; sending
        // them to Stripe again would double-charge them.
        //
        // /claim-enrollment no longer gates on email_verified (Sep 2026), so a
        // record still standing here means the sign-in claim has not run yet
        // or failed transiently (cold start, network). Retry it now rather
        // than telling a buyer who is a second away from enrolment to verify
        // an address that no longer needs verifying. attemptPendingClaim
        // enrols, navigates to the dashboard and confirms on success; on
        // failure the payment is known to be received, so show the same
        // "received, reload, else support" copy the post-checkout poll uses,
        // through paymentBlockHost() so /diagnostic/ gets the modal panel.
        //
        // Sizes the second invisible block. Unlike the localStorage gate this
        // one is server-side and account-keyed, so it follows the buyer across
        // browsers.
        if (typeof gtag !== 'undefined') {
          gtag('event', 'payment_blocked_pending', { page_path: location.pathname });
        }
        closeAuthModal();
        const showActivationPending = () => {
          const host = paymentBlockHost();
          if (!host) return;
          host.innerHTML = host.id === 'success-banner' ? paymentActivationTimeoutMsg() : paymentActivationTimeoutBody();
          showPaymentBlock(host, 'Payment received');
        };
        attemptPendingClaim(currentUser)
          .then(claim => { if (!claim.enrolled) showActivationPending(); })
          .catch(e => {
            console.warn('[Enrollment] pending-purchase claim retry failed:', e.message);
            showActivationPending();
          });
      } else if (result.reason === 'recent_session') {
        // The checkout_intents/{uid} doc is stale — the user likely returned
        // from Stripe without paying and is trying again. Delete it and proceed
        // directly to Stripe rather than showing the "in progress" banner, which
        // falsely implies the user may have been charged.
        // (The webhook independently guards against actual duplicate enrollment.)
        try {
          if (window.__fs && typeof db !== 'undefined' && currentUser) {
            window.__fs.deleteDoc(
              window.__fs.doc(db, 'checkout_intents', currentUser.uid)
            ).catch(function() {});
          }
        } catch (_) {}
        trackCheckoutAndGo(_preUrl);
      } else {
        trackCheckoutAndGo(_preUrl);
      }
    })
    // Still fails open on a real error. A dismissal reaches here too, because
    // cancelPendingCheckout() aborts the fetch — trackCheckoutAndGo() checks
    // the same flag and returns, so this stays one behaviour, not two.
    .catch(() => {
      clearTimeout(_preTimer);
      if (_checkoutPreCtrl === _preCtrl) _checkoutPreCtrl = null;
      trackCheckoutAndGo(_preUrl);
    });
}

// Legacy fallback: check URL params on load (for non-Firebase mode)
function checkPaymentSuccess() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('paid') === 'true' && !firebaseReady) {
    // Non-Firebase fallback. NOTE: this branch appears unreachable from the
    // current init flow — checkPaymentSuccess() is only ever invoked
    // immediately after `firebaseReady = true` is set (see DOMContentLoaded
    // above), and the catch-block for a failed Firebase init never calls it.
    // Left intact rather than deleted (out of scope of the analytics
    // cleanup), but its old `exam_purchase` gtag firing — a *second*,
    // independent firing location for the same event, keyed on a fabricated
    // 'anon_'+timestamp id with no de-dupe — has been removed. There's no
    // Firebase user here to hang a durable per-user flag off of, and the
    // centralized, guarded firing now lives solely in markEnrolled() /
    // maybeFireExamPurchaseEvent() above.
    enrolled = true;
    localStorage.setItem('cca_enrolled', 'true');
    document.getElementById('success-banner').style.display = 'block';
    window.history.replaceState({}, '', window.location.pathname);
    showSection('dashboard');
  } else if (!firebaseReady && localStorage.getItem('cca_enrolled') === 'true') {
    enrolled = true;
  }
}

// ═══════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════
function showSection(id) {
  // Pages without the dashboard/SPA sections (e.g. /diagnostic/, which only
  // loads app.js for its checkout/auth modal) have nothing for this to do.
  if (!document.getElementById('home-section')) return;
  try { qlOnSection(id); } catch (e) {}   // (18 Dec 2026) see QUESTION LIST; does nothing unless the list or a list question is open
  ['home','pricing','testimonials','customer-quotes','comparison','dashboard','test','results','lessons','progress'].forEach(s => {
    const el = document.getElementById(s + '-section');
    if (el) el.style.display = 'none';
  });
  document.querySelectorAll('.hero').forEach(h => h.style.display='none');
  var sqSection = document.getElementById('sample-questions');
  if (sqSection) sqSection.style.display = 'none';
  document.querySelectorAll('.dashboard,.test-view,.results-view,.lessons-view,.progress-view').forEach(el => el.style.display='none');
  document.querySelectorAll('[data-nav]').forEach(b => b.classList.remove('active'));

  if (id === 'home') {
    document.getElementById('home-section').style.display = 'block';
    if (sqSection) sqSection.style.display = 'block';
    document.getElementById('testimonials-section').style.display = 'block';
    document.getElementById('customer-quotes-section').style.display = 'block';
    document.getElementById('pricing-section').style.display = 'block';
    document.getElementById('comparison-section').style.display = 'block';
  } else if (id === 'pricing') {
    document.getElementById('testimonials-section').style.display = 'block';
    document.getElementById('customer-quotes-section').style.display = 'block';
    document.getElementById('pricing-section').style.display = 'block';
    document.getElementById('comparison-section').style.display = 'block';
    document.getElementById('pricing-section').scrollIntoView({behavior:'smooth'});
  } else if (id === 'dashboard') {
    document.getElementById('dashboard-section').style.display = 'block';
    document.querySelector('[data-nav="dashboard"]').classList.add('active');
    updateDashCards();
  } else if (id === 'test') {
    document.getElementById('test-section').style.display = 'block';
    document.querySelector('[data-nav="dashboard"]').classList.add('active');
  } else if (id === 'results') {
    document.getElementById('results-section').style.display = 'block';
    document.querySelector('[data-nav="dashboard"]').classList.add('active');
  } else if (id === 'lessons') {
    document.getElementById('lessons-section').style.display = 'block';
    document.querySelector('[data-nav="lessons"]').classList.add('active');
    if (!lessonsLoaded) renderLessons();
  } else if (id === 'progress') {
    document.getElementById('progress-section').style.display = 'block';
    const navBtn = document.querySelector('[data-nav="progress"]');
    if (navBtn) navBtn.classList.add('active');
    loadProgress();
  }
  window.scrollTo({top:0, behavior:'smooth'});
}

// ═══════════════════════════════════════
// PROGRESS DASHBOARD (enrolled users)
// ═══════════════════════════════════════
// Domain keys must match the `d` field stored on each question (see QUESTIONS
// below) and the real CCA exam weightings used throughout the site.
const PROGRESS_DOMAINS = [
  { key: 'Agentic Architecture & Orchestration',   label: 'Agentic Architecture & Orchestration',   weight: 27 },
  { key: 'Claude Code Configuration',              label: 'Claude Code Configuration & Workflows',  weight: 20 },
  { key: 'Prompt Engineering & Structured Output', label: 'Prompt Engineering & Structured Output', weight: 20 },
  { key: 'Tool Design & MCP Integration',          label: 'Tool Design & MCP Integration',          weight: 18 },
  { key: 'Context Management & Reliability',       label: 'Context Management & Reliability',       weight: 15 },
];
const PROGRESS_TYPE_LABELS = { quick: 'Quick Sprint', focused: 'Focused Session', deep: 'Deep Practice', full: 'Full Certification Exam' };

// Blueprint order, per the official CCAR-F Exam Guide v1.0 section 4 --
// Agentic 27, Tool Design 18, Claude Code Config 20, Prompt Eng 20,
// Context Mgmt 15. PROGRESS_DOMAINS is in the BANK's own order and stays that
// way: the mastery grid renders from it. This is a separate view over the same
// five domains, used by the domain drill's picker.
//
// The slug is what ?startTest=domain-<slug> carries. It is a NAME, never a
// position, so reordering this list can't silently repoint a bookmarked link
// the way an index would.
const DOMAIN_DRILL_DOMAINS = [
  { slug: 'agentic',     key: 'Agentic Architecture & Orchestration'   },
  { slug: 'tool-design', key: 'Tool Design & MCP Integration'          },
  { slug: 'claude-code', key: 'Claude Code Configuration'              },
  { slug: 'prompt',      key: 'Prompt Engineering & Structured Output' },
  { slug: 'context',     key: 'Context Management & Reliability'       },
];
const DOMAIN_DRILL_QUESTIONS = 20;   // requested; the real count is min(this, available)
const DOMAIN_DRILL_MINUTES   = 40;   // matches Focused Session's 20q / 40m shape

// ── B3: CCDV-F domains and the product table ─────────────────────────────────
// Keys are the bank's d field (Firestore bank_ccdv, private repo
// cca-question-banks/ccdv-f). Weights are the Section 5 figures of the CCDV-F
// exam guide version 1.1 (exams from December 7, 2026; switched 3 Dec 2026):
// domainQuota(70) over them gives 12/14/6/7/8/10/6/7 in guide order by largest
// remainder. Guide order (dn 1 to 8) for the mastery grid; the drill picker
// sorts by weight. The Domain 8 KEY stays 'Tools and MCPs': it is the bank's d
// field and every saved attempt carries it. Only the label follows the v1.1
// guide, which prints "Tools and MCP".
const CCDV_DOMAINS = [
  { key: 'Agents and Workflows',              label: 'Agents and Workflows',              weight: 17,   slug: 'ccdv-agents'       },
  { key: 'Applications and Integration',      label: 'Applications and Integration',      weight: 20,   slug: 'ccdv-applications' },
  { key: 'Claude Code',                       label: 'Claude Code',                       weight: 8,    slug: 'ccdv-claude-code'  },
  { key: 'Eval, Testing, and Debugging',      label: 'Eval, Testing, and Debugging',      weight: 10,   slug: 'ccdv-eval'         },
  { key: 'Model Selection and Optimization',  label: 'Model Selection and Optimization',  weight: 12,   slug: 'ccdv-models'       },
  { key: 'Prompt and Context Engineering',    label: 'Prompt and Context Engineering',    weight: 15,   slug: 'ccdv-prompt'       },
  { key: 'Security and Safety',               label: 'Security and Safety',               weight: 8,    slug: 'ccdv-security'     },
  { key: 'Tools and MCPs',                    label: 'Tools and MCP',                     weight: 10,   slug: 'ccdv-tools'        },
];
const CCDV_DRILL_DOMAINS = CCDV_DOMAINS.slice().sort((a, b) => b.weight - a.weight);
// Test shapes per product. CCDV-F is timed at the exam's own pace under guide
// version 1.1 (120 minutes for 70 items, 1.71 min per item, rounded up): 18, 35
// and 52 minutes; a drill scales with its count. CCAR-F keeps its shipped shapes.
const PRODUCTS = {
  ccar: { code: 'ccar', short: 'CCAR-F', items: 500, pass: 720, domains: PROGRESS_DOMAINS, drillDomains: DOMAIN_DRILL_DOMAINS, lessons: true,
          modes: { quick: { name: 'Quick Sprint', questions: 10, minutes: 20 }, focused: { name: 'Focused Session', questions: 20, minutes: 40 }, deep: { name: 'Deep Practice', questions: 30, minutes: 60 }, full: { name: 'Full Certification Exam', questions: 60, minutes: 120 } },
          drillMinutes: function () { return DOMAIN_DRILL_MINUTES; } },
  ccdv: { code: 'ccdv', short: 'CCDV-F', items: 500, pass: 720, domains: CCDV_DOMAINS, drillDomains: CCDV_DRILL_DOMAINS, lessons: false,
          modes: { quick: { name: 'Quick Sprint', questions: 10, minutes: 18 }, focused: { name: 'Focused Session', questions: 20, minutes: 35 }, deep: { name: 'Deep Practice', questions: 30, minutes: 52 }, full: { name: 'Full Mock Exam', questions: 70, minutes: 120 } },
          drillMinutes: function (q) { return Math.ceil(q * 120 / 70); } },
};
function productDef(product) { return PRODUCTS[product] || PRODUCTS.ccar; }
CCDV_DOMAINS.forEach(d => { PROGRESS_TYPE_LABELS['domain-' + d.slug] = d.label + ' Drill'; });

// The bank's `d` field is the join key used by POOL, domainScores and the stored
// attempt history, so it never changes. PROGRESS_DOMAINS carries the display name
// (the bank's `Claude Code Configuration` is truncated against the guide's
// `Claude Code Configuration & Workflows`). Falls back to the raw key so an
// unmapped domain still renders a name rather than nothing.
function progressDomain(key) { return PROGRESS_DOMAINS.find(x => x.key === key) || CCDV_DOMAINS.find(x => x.key === key) || null; }
function domainLabel(key) {
  const d = progressDomain(key);
  return d ? d.label : key;
}

// `domain-<slug>` is the drill's test type. Returns null for every other type,
// which is what leaves getTestConfig()'s switch and startTest()'s enrollment
// guard working exactly as they did.
function domainDrillEntry(type) {
  if (typeof type !== 'string' || type.indexOf('domain-') !== 0) return null;
  const slug = type.slice('domain-'.length);
  const ccar = DOMAIN_DRILL_DOMAINS.find(d => d.slug === slug);
  if (ccar) return { slug: ccar.slug, key: ccar.key, product: 'ccar' };
  if (!ccdvLive()) return null;
  const ccdv = CCDV_DOMAINS.find(d => d.slug === slug);
  return ccdv ? { slug: ccdv.slug, key: ccdv.key, product: 'ccdv' } : null;
}

// Per-domain item counts. Counted from the loaded bank once it is in memory;
// until then (and for visitors who never load it) from BANK_DOMAIN_COUNTS, a
// table scripts/build-pools.js generates from the private JSON bank so the
// drill picker and the drill size never carry a hand-typed number. Four
// other surfaces publish per-domain counts and one of them was wrong for
// four weeks; this is the one the engine trusts.
// cca:bank-domain-counts:start
const BANK_DOMAIN_COUNTS = {"Agentic Architecture & Orchestration":135,"Claude Code Configuration":100,"Prompt Engineering & Structured Output":100,"Tool Design & MCP Integration":90,"Context Management & Reliability":75};
// cca:bank-domain-counts:end
// cca:ccdv-bank-domain-counts:start
const CCDV_BANK_DOMAIN_COUNTS = {"Agents and Workflows":71,"Applications and Integration":125,"Security and Safety":44,"Model Selection and Optimization":55,"Claude Code":40,"Eval, Testing, and Debugging":50,"Prompt and Context Engineering":63,"Tools and MCPs":52};
// cca:ccdv-bank-domain-counts:end
function domainQuestionCount(key, product) {
  product = product === 'ccdv' ? 'ccdv' : 'ccar';
  const loaded = loadedBankCounts[product];
  if (loaded && Object.prototype.hasOwnProperty.call(loaded, key)) return loaded[key];
  return (product === 'ccdv' ? CCDV_BANK_DOMAIN_COUNTS : BANK_DOMAIN_COUNTS)[key] || 0;
}

// finishTest() stores the drill as type `domain-<slug>`. Without an entry here
// the Recent Attempts list renders that raw key. Built from the same table so
// the two can't drift apart.
DOMAIN_DRILL_DOMAINS.forEach(d => { PROGRESS_TYPE_LABELS['domain-' + d.slug] = domainLabel(d.key) + ' Drill'; });

// Fills the Domain Drill card's <select>. Blueprint order, label from
// PROGRESS_DOMAINS (so the truncated Claude Code name is corrected here too),
// exam weight beside the name per the never-a-bare-sequence rule, and the
// number of questions the domain actually holds, counted from QUESTIONS.
function renderDomainDrillPicker() {
  const sel = document.getElementById('domain-drill-select');
  if (!sel) return;
  const keep = sel.value;
  // B3: the Developer tab lists its eight domains by weight with the drill size
  // beside each ("20 of 66", or just "6" where the domain is smaller than 20).
  if (ccdvLive() && activeProduct === 'ccdv') {
    sel.innerHTML = CCDV_DRILL_DOMAINS.map(d => {
      const n = domainQuestionCount(d.key, 'ccdv');
      const size = n > DOMAIN_DRILL_QUESTIONS ? DOMAIN_DRILL_QUESTIONS + ' of ' + n : String(n);
      return `<option value="${d.slug}">${d.label} (${size})</option>`;
    }).join('');
    if (keep) sel.value = keep;
    updateDomainDrillMeta();
    return;
  }
  sel.innerHTML = DOMAIN_DRILL_DOMAINS.map(d => {
    const dom = progressDomain(d.key);
    const w   = dom ? dom.weight + '% of exam · ' : '';
    return `<option value="${d.slug}">${domainLabel(d.key)} — ${w}${domainQuestionCount(d.key)} questions</option>`;
  }).join('');
  if (keep) sel.value = keep;
  updateDomainDrillMeta();
}

// The card's meta line shows what the drill will actually draw, which is
// min(20, available) -- not the requested 20.
function updateDomainDrillMeta() {
  const sel  = document.getElementById('domain-drill-select');
  const meta = document.getElementById('domain-drill-meta');
  if (!sel || !meta || !sel.value) return;
  const cfg = getTestConfig('domain-' + sel.value);
  if (cfg) meta.textContent = cfg.questions + ' Questions';
  const mins = document.getElementById('domain-drill-minutes');
  if (cfg && mins) mins.textContent = cfg.minutes + ' Minutes';
}

// Card button. Routes through startTest() like every other mode, so the
// enrollment guard, the shuffle and the correct-index remap all still apply.
function startDomainDrill() {
  const sel = document.getElementById('domain-drill-select');
  if (!sel || !sel.value) return;
  startTest('domain-' + sel.value);
}

async function loadProgress() {
  const emptyEl   = document.getElementById('progress-empty');
  const contentEl = document.getElementById('progress-content');
  if (!emptyEl || !contentEl) return;
  if (!currentUser || !ownsAny()) {
    renderSeenLine(null);
    emptyEl.style.display = 'block';
    contentEl.style.display = 'none';
    return;
  }
  // B3: the view follows the dashboard's product; a visitor who owns only the
  // other product is switched to it. Attempts saved before B3 carry no product
  // field and are CCAR-F.
  if (ccdvLive() && !owns(activeProduct)) activeProduct = owns('ccdv') ? 'ccdv' : 'ccar';
  const product = ccdvLive() ? activeProduct : 'ccar';
  renderProgressProductTabs();
  renderSeenLine(product);   // the "questions seen" line; never awaited, never touches the view below
  try {
    await ensureFirestore();
    const fs = window.__fs;
    const attemptsQuery = fs.query(
      fs.collection(db, 'users', currentUser.uid, 'attempts'),
      fs.orderBy('takenAt', 'asc'),
      fs.limitToLast(50)
    );
    const snap = await fs.getDocs(attemptsQuery);
    if (snap.empty) {
      emptyEl.style.display = 'block';
      contentEl.style.display = 'none';
      return;
    }
    // The seen records of UNSEEN FIRST live in this folder under two fixed ids.
    // The query above cannot return them (they have no takenAt); they are
    // skipped here by id and by kind as well, so nothing below can count one.
    const attempts = snap.docs.filter(d => d.id !== 'seen-ccar' && d.id !== 'seen-ccdv').map(d => d.data()).filter(a => a && a.kind !== 'seen' && a.domainScores && ((a.product || 'ccar') === product));
    if (!attempts.length) {
      emptyEl.style.display = 'block';
      contentEl.style.display = 'none';
      return;
    }
    renderProgress(attempts, product);
    emptyEl.style.display = 'none';
    contentEl.style.display = 'block';
  } catch (e) {
    console.warn('[Progress] load failed:', e.message);
    // Don't show a broken/half-populated dashboard — fall back to the empty state.
    emptyEl.style.display = 'block';
    contentEl.style.display = 'none';
  }
}

// (Dec 2026) The "questions seen" line above the progress view, read from the
// seen record of UNSEEN FIRST: how many of the bank's questions the signed-in
// owner has answered in the current pass through the bank. One line of text,
// placed just above the empty state so it shows with or without attempts.
// Shown only to an owner of `product` and only once a question has been
// answered; removed in every other case (signed out, not an owner, no usable
// record). It reads the record the dashboard already loaded and changes
// nothing else in the view.
function renderSeenLine(product) {
  const drop = function () { const el = document.getElementById('progress-seen-line'); if (el) el.remove(); };
  try {
    const anchor = document.getElementById('progress-empty');
    if (!anchor || !product || !SEEN_ENABLED || !currentUser || !owns(product)) { drop(); return; }
    const uid = currentUser.uid, tag = uid + ':' + product;
    const cur = document.getElementById('progress-seen-line');
    if (cur && cur.getAttribute('data-for') !== tag) drop();   // another product or account: never show its number meanwhile
    loadSeen(product).then(function (st) {
      // The view may have moved on (other tab, sign-out) while the record loaded.
      if (!currentUser || currentUser.uid !== uid || !owns(product) || (ccdvLive() ? activeProduct : 'ccar') !== product) return;
      const def = productDef(product), total = def.items;
      const pass = st ? (st.bankPass || 0) : 0, n = st ? Math.min(st.bank.size, total) : 0;
      if (!st || (!st.server && !seenHasAny(st)) || (n === 0 && pass === 0)) { drop(); return; }
      let el = document.getElementById('progress-seen-line');
      if (!el) { el = document.createElement('p'); el.id = 'progress-seen-line'; el.style.cssText = 'margin:0 0 20px;font-size:.92rem;color:var(--text2)'; }
      el.setAttribute('data-for', tag);
      el.textContent = def.short + ' questions seen: ' + (pass > 0 ? 'all ' + total + '. Round ' + (pass + 1) + ': ' : '') + n + ' of ' + total;
      if (el.nextSibling !== anchor || el.parentNode !== anchor.parentNode) anchor.parentNode.insertBefore(el, anchor);
    }).catch(function () {});
  } catch (e) { drop(); }
}

// (B3) Product tabs above the progress view, mirroring the dashboard's.
function renderProgressProductTabs() {
  const sec = document.getElementById('progress-section');
  if (!sec) return;
  let host = document.getElementById('progress-product-tabs');
  if (!ccdvLive() || !(owns('ccar') && owns('ccdv'))) { if (host) host.remove(); return; }
  dashStylesOnce();
  const anchor = document.getElementById('progress-empty');
  if (!host) { host = document.createElement('div'); host.id = 'progress-product-tabs'; (anchor ? anchor.parentNode : sec).insertBefore(host, anchor || sec.firstChild); }
  const tab = (code, label) => '<button type="button" aria-pressed="' + (activeProduct === code) + '" onclick="setDashProduct(\'' + code + '\')">' + label + '</button>';
  host.innerHTML = '<div class="dash-product-tabs" role="group" aria-label="Choose the exam">' + tab('ccar', 'Architect (CCAR-F)') + tab('ccdv', 'Developer (CCDV-F)') + '</div>';
}

function renderProgress(attempts, product) {
  const DOMAINS = productDef(product).domains;
  // Aggregate correct/total per domain across every attempt, plus a
  // chronological per-attempt history (used for the "over time" trend bars).
  const agg = {};
  DOMAINS.forEach(d => { agg[d.key] = { correct: 0, total: 0, history: [] }; });

  attempts.forEach(a => {
    const ds = a.domainScores || {};
    Object.keys(ds).forEach(key => {
      if (!agg[key]) agg[key] = { correct: 0, total: 0, history: [] };
      const c = ds[key].correct || 0, t = ds[key].total || 0;
      agg[key].correct += c;
      agg[key].total += t;
      if (t > 0) agg[key].history.push(Math.round((c / t) * 100));
    });
  });

  // ── Readiness estimate ──
  // Weighted by each domain's real exam percentage, renormalized across only
  // the domains the user has actually attempted (never invents data for
  // domains with zero attempts — those are simply excluded from the average).
  let weightedSum = 0, coveredWeight = 0, coveredCount = 0;
  DOMAINS.forEach(d => {
    const s = agg[d.key];
    if (s.total > 0) {
      weightedSum += (s.correct / s.total) * d.weight;
      coveredWeight += d.weight;
      coveredCount++;
    }
  });
  const readinessScore = coveredWeight > 0 ? Math.round((weightedSum / coveredWeight) * 1000) : 0;
  const passScore = productDef(product).pass;
  const readinessCls = readinessScore >= passScore ? 'high' : readinessScore >= passScore * 0.85 ? 'mid' : 'low';

  document.getElementById('readiness-score').textContent = readinessScore.toLocaleString() + ' / 1,000';
  const bar = document.getElementById('readiness-bar');
  bar.style.width = Math.min(100, (readinessScore / 1000) * 100) + '%';
  bar.className = 'rc-bar-fill ' + readinessCls;
  document.getElementById('attempt-count').textContent = attempts.length;
  // (B3) The readiness sentence names the exam shown. index.html ships the
  // CCAR-F wording ("The official CCA exam uses a scaled 720 / 1,000 passing
  // standard ..."); on the Developer view the exam name becomes CCDV-F, whose
  // guide (Section 4 in version 1.1) states the same 100 to 1,000 scale and 720 pass mark.
  // Only the name changes; the Architect view keeps the shipped text.
  {
    const noteEl = document.getElementById('readiness-coverage-note');
    let tn = noteEl ? noteEl.nextSibling : null;
    while (tn && !(tn.nodeType === 3 && /official (CCA|CCDV-F) exam uses/.test(tn.nodeValue))) tn = tn.nextSibling;
    if (tn) tn.nodeValue = tn.nodeValue.replace(/official (CCA|CCDV-F) exam uses/, 'official ' + (product === 'ccdv' ? 'CCDV-F' : 'CCA') + ' exam uses');
  }
  document.getElementById('readiness-coverage-note').textContent = coveredCount < DOMAINS.length
    ? ` This estimate currently covers ${coveredCount} of ${DOMAINS.length} exam domains — keep practicing across all domains to sharpen it.`
    : '';

  // ── Weakest domain (lowest mastery among domains with attempts) ──
  let weakest = null;
  DOMAINS.forEach(d => {
    const s = agg[d.key];
    if (s.total > 0) {
      const pct = s.correct / s.total;
      if (!weakest || pct < weakest.pct) weakest = { label: d.label, weight: d.weight, pct };
    }
  });
  if (weakest) {
    const wPct = Math.round(weakest.pct * 100);
    const wCls = wPct >= 70 ? 'high' : wPct >= 50 ? 'mid' : 'low';
    document.getElementById('weakest-domain-name').textContent = weakest.label;
    document.getElementById('weakest-domain-weight').textContent = weakest.weight;
    const pctEl = document.getElementById('weakest-domain-pct');
    pctEl.textContent = wPct + '% mastery';
    pctEl.className = 'wc-pct ' + wCls;
  }

  renderDomainMasteryGrid(agg, DOMAINS);
  renderAttemptsList(attempts);
}

function renderDomainMasteryGrid(agg, DOMAINS) {
  const grid = document.getElementById('domain-mastery-grid');
  if (!grid) return;
  grid.innerHTML = (DOMAINS || PROGRESS_DOMAINS).map(d => {
    const s = agg[d.key];
    const hasData = s.total > 0;
    const pct = hasData ? Math.round((s.correct / s.total) * 100) : null;
    const cls = pct === null ? '' : pct >= 70 ? 'high' : pct >= 50 ? 'mid' : 'low';

    const trendHtml = hasData
      ? s.history.slice(-12).map(p => {
          const bcls = p >= 70 ? 'high' : p >= 50 ? 'mid' : 'low';
          return `<div class="dm-bar ${bcls}" style="height:${Math.max(p, 6)}%" title="${p}% on this attempt"></div>`;
        }).join('')
      : '<div class="dm-empty-trend">Not practiced yet</div>';

    return `
    <div class="domain-mastery-card">
      <div class="dm-top">
        <span class="dm-name">${d.label}</span>
        <span class="dm-weight">${d.weight}% of exam</span>
      </div>
      ${hasData
        ? `<div class="dm-pct ${cls}">${pct}% mastery</div><div class="dm-sub">${s.correct}/${s.total} correct across your attempts</div>`
        : `<div class="dm-pct dm-pct-empty">No attempts yet</div><div class="dm-sub">Take a session covering this domain to start tracking it</div>`}
      <div class="dm-trend">${trendHtml}</div>
    </div>`;
  }).join('');
}

function renderAttemptsList(attempts) {
  const list = document.getElementById('attempts-list');
  if (!list) return;
  const recent = attempts.slice(-12).slice().reverse(); // most recent first
  list.innerHTML = recent.map(a => {
    let dateStr = '—';
    if (a.takenAt && typeof a.takenAt.toDate === 'function') {
      dateStr = a.takenAt.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
    const pct = typeof a.pct === 'number' ? a.pct : (a.totalQuestions ? Math.round((a.correct / a.totalQuestions) * 100) : 0);
    const cls = pct >= 70 ? 'high' : pct >= 50 ? 'mid' : 'low';
    const typeLabel = (a.product === 'ccdv' && a.type === 'full') ? 'Full Mock Exam' : (PROGRESS_TYPE_LABELS[a.type] || a.type || 'Practice session');
    return `<div class="attempt-row">
      <span class="ar-type">${typeLabel}</span>
      <span class="ar-date">${dateStr}</span>
      <span class="ar-score ${cls}">${a.correct}/${a.totalQuestions} · ${pct}%</span>
    </div>`;
  }).join('');
}

// ═══════════════════════════════════════
// QUESTION BANK AND LESSONS
// ═══════════════════════════════════════
// Stage B2 (Oct 2026): the 500-item CCAR-F bank and the five lessons are no
// longer bundled here. They live in Firestore (bank_ccar, lessons_ccar), read
// by activeBank() above for enrolled accounts only; the source of truth is the
// private repository cca-question-banks (its README carries the editing and
// retirement rules that used to sit between the items here). The only question
// objects in this file are the 55 of FREE_POOL in the TEST ENGINE section.

// ═══════════════════════════════════════
// TEST ENGINE
// ═══════════════════════════════════════

// MR (multiple-response) support. MC questions carry no `type` field, so
// isMR(q) is false for all 401 existing questions and every helper below
// collapses to the original MC-only expression.
function isMR(q) { return q.type === 'mr'; }

function isAnswered(a) { return Array.isArray(a) ? a.length > 0 : a !== -1; }

// The free preview reveals an answer as soon as the question is answered, and
// isAnswered() is true at ONE selection — which graded and locked a two- or
// three-key MR item on the candidate's first click. Reveal an MR item only once
// the selection is COMPLETE. The required count comes from q.a.length, never a
// hardcoded 2 or 3 (31 MR items carry two keys, 12 carry three). An mr-typed
// item with a scalar q.a is a data anomaly that toggleAnswer()'s own
// Array.isArray(q.a) guard already refuses to touch, so fall through to
// isAnswered() and leave that path exactly as it is.
function isSelectionComplete(q, a) {
  if (!isMR(q) || !Array.isArray(q.a)) return isAnswered(a);
  return Array.isArray(a) && a.length === q.a.length;
}

function isCorrect(q, a) {
  if (!isMR(q)) return a === q.a;
  if (!Array.isArray(a) || a.length !== q.a.length) return false;
  const sortedA = [...a].sort((x, y) => x - y);
  const sortedCorrect = [...q.a].sort((x, y) => x - y);
  return sortedA.every((v, i) => v === sortedCorrect[i]);
}

function isOptionCorrect(q, i) { return isMR(q) ? q.a.includes(i) : i === q.a; }

let currentTest = null;
let timerInterval = null;

function getTestConfig(type, product) {
  const drill = domainDrillEntry(type);
  if (drill) {
    // Context Management holds the fewest questions, so take what the domain
    // actually has rather than assuming 20 exists everywhere. (B3: the drill's
    // product comes from its slug; a CCDV-F drill's time scales with its count.)
    const def = productDef(drill.product);
    const q = Math.min(DOMAIN_DRILL_QUESTIONS, domainQuestionCount(drill.key, drill.product));
    return {
      name: domainLabel(drill.key) + ' Drill',
      questions: q,
      minutes: def.drillMinutes(q),
      product: drill.product
    };
  }
  const def = productDef(productOf(product));
  const mode = def.modes[type];
  if (!mode) return undefined;
  return { name: mode.name, questions: mode.questions, minutes: mode.minutes, product: def.code };
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length -1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}

// -- FULL-EXAM STRATIFICATION ----------------------------------------------
// A uniform draw of 60 from a 500-item bank lands on the published weights
// only in expectation. Context Management averages 9 but runs +/- 2.6, so an
// individual attempt could serve 6 or 12 of it. These two functions make every
// attempt carry the blueprint exactly.
//
// The weights come from PROGRESS_DOMAINS, which already holds the guide figures
// beside the domain keys, so nothing here hardcodes a count. Change a weight
// there and the draw follows.

// Largest-remainder (Hare quota) allocation of `count` seats across the domains.
// 60 at 27/20/20/18/15 gives exact shares 16.20/12.00/12.00/10.80/9.00; the
// floors sum to 59, and the one leftover seat goes to the largest fractional
// part, which is Tool Design at 0.80 and is the only one above zero. Result:
// 16/12/12/11/9.
function domainQuota(count, domains) {
  const DOMAINS = domains || PROGRESS_DOMAINS;
  const total = DOMAINS.reduce((s, d) => s + d.weight, 0);
  const rows  = DOMAINS.map(d => {
    const exact = count * d.weight / total;
    return { key: d.key, n: Math.floor(exact), rem: exact - Math.floor(exact) };
  });
  let short = count - rows.reduce((s, r) => s + r.n, 0);
  // Sort a COPY so `rows` keeps blueprint order; the objects are shared, so
  // incrementing here updates the originals.
  rows.slice().sort((a, b) => b.rem - a.rem).forEach(r => { if (short > 0) { r.n++; short--; } });
  return rows;
}

// Shuffle within each domain, take that domain's seats, then shuffle the result
// so the paper is not served in domain blocks. This runs on the INPUT side of
// the option shuffle -- the same place the domain drill narrows -- so the
// correct-index remap, MR handling and the option cap downstream are untouched.
function stratifiedDraw(pool, count, domains) {
  const out = [];
  for (const row of domainQuota(count, domains)) {
    out.push(...shuffleArray(pool.filter(q => q.d === row.key)).slice(0, row.n));
  }
  // A domain holding fewer questions than its seats would leave the paper short.
  // It cannot happen today -- the smallest domain has 60 against 9 seats -- but a
  // future retirement must shrink that domain's share, never the exam.
  if (out.length < count) {
    const taken = new Set(out);
    out.push(...shuffleArray(pool.filter(q => !taken.has(q))).slice(0, count - out.length));
  }
  return shuffleArray(out);
}

// -- FREE-PREVIEW DRAW ------------------------------------------------------
// The draw for the two surfaces a logged-out visitor can run: the Focused
// Session preview (five questions) and the unenrolled Quick Sprint (ten). Both
// draw from FREE_POOL (below), a fixed sample of the bank, never from all 500.
// It draws ONE multiple-response item and count-1 single-select items, then
// shuffles them so the MR item's slot is uniform. Every paid mode, and an
// enrolled Quick Sprint, keeps the plain uniform draw over the whole bank in
// startTest.
//
// One MR item is excluded from this draw only: the one reproduced verbatim on
// the homepage sample cards (index.html, sample-q-section). A visitor who has
// just answered it there would otherwise meet it again as their "free"
// question. It is matched by stem text, never by index, because indices shift
// when an item is retired; if that stem is ever edited in QUESTIONS, edit it
// here in the same commit. scripts/build-pools.js reads this set and aborts if
// the stem no longer matches exactly one item, so the drift cannot ship silently.
//
// Falls back to the uniform draw if either subset is unexpectedly short -- a
// free preview must never fail to start.
const FREE_PREVIEW_MR_EXCLUDE = new Set([
  "A review prompt sets out in prose the four fields every finding must carry, and the model still returns findings that drop a field and change shape between runs. Which two changes address that most directly?",
]);

function freePreviewDraw(pool, count) {
  const mrPool = pool.filter(q => isMR(q) && !FREE_PREVIEW_MR_EXCLUDE.has(q.q));
  const scPool = pool.filter(q => !isMR(q));
  if (count < 2 || mrPool.length < 1 || scPool.length < count - 1) {
    return shuffleArray(pool).slice(0, count);
  }
  const picked = [shuffleArray(mrPool)[0], ...shuffleArray(scPool).slice(0, count - 1)];
  return shuffleArray(picked);
}

// -- FREE POOL --------------------------------------------------------------
// The two logged-out surfaces above draw from FREE_POOL, a fixed sample of the
// bank, never from the paid bank: eleven single-select items per domain (since
// 20 Dec 2026; until then ten and one multiple-response item), chosen with no
// key-longest option (this is the most-viewed question set on the property),
// disjoint from the diagnostic's 40 and from every item quoted on a page or in
// the nurture emails, except the one item shown as a homepage sample card
// (HOMEPAGE_FREE_SAMPLE in scripts/build-pools.js). Stage B2 (Oct 2026) made
// these 55 objects the only question content in this file.
// THE LITERAL BELOW IS GENERATED: edit FREE_STEMS in scripts/build-pools.js and
// run it. It reads the private JSON bank (../cca-question-banks), enforces the
// pool rules above and aborts on any breach, and stamps the objects here.
// cca:free-pool:start
const FREE_POOL = [
  // Agentic Architecture & Orchestration
  {"d":"Agentic Architecture & Orchestration","q":"You are building a CI/CD pipeline agent. The agent must run linting, then unit tests, then integration tests in strict order, with each step depending on the previous step's output. Which multi-agent pattern is most appropriate?","o":["Hub-and-spoke pattern","Debate pattern","Pipeline pattern","Broadcast pattern"],"a":2,"e":"The pipeline pattern is ideal when tasks must be executed in a strict sequential order where each step's output feeds into the next step's input. CI/CD workflows are a classic example of pipeline processing where ordering and dependencies matter."},
  {"d":"Agentic Architecture & Orchestration","q":"You notice your agent is spending excessive tokens reasoning about trivial decisions like which greeting to use. What is the most effective fix?","o":["Raise budget_tokens so the model has room to settle trivial decisions quickly instead of re-deriving them","Enable extended thinking on every step with a budget_tokens value near the 1,024-token minimum, so each decision gets a short bounded reasoning pass","Move trivial decisions out of the agent loop by hardcoding them or using templates, reserving agent reasoning for complex decisions","Switch to a larger model: capacity is what determines how much reasoning a trivial decision attracts"],"a":2,"e":"Trivial decisions that do not require AI reasoning should be moved out of the agent loop. Hardcoding greetings or using templates eliminates unnecessary token consumption and latency. Agent reasoning should be reserved for decisions that genuinely benefit from the model's intelligence."},
  {"d":"Agentic Architecture & Orchestration","q":"You are implementing a self-healing mechanism in your agent. The agent tried to read a file but received a permission denied error. What should the self-healing behavior look like?","o":["Retry the read with exponential backoff and a capped attempt count, escalating to the user only once the backoff budget is exhausted and the error has not changed","Reason about the error, consider alternative approaches like requesting elevated permissions or reading from a different source, and act on the best alternative","Write the permission error into the agent's memory file so later sessions skip the path, and carry on with the remaining files in the current run","Return the error to the model as a user message rather than a tool result, since a tool result carrying an error ends the loop"],"a":1,"e":"Self-healing in an agent means the agent reasons about the error and considers alternative approaches. For a permission denied error, the agent might request different permissions, try reading from a backup location, or ask the user for help. Simply retrying the same failed operation is not self-healing."},
  {"d":"Agentic Architecture & Orchestration","q":"A hook intercepts outgoing tool calls and blocks any process_refund call exceeding $500, redirecting to human escalation. Why is this preferred over a prompt instruction saying 'do not process refunds over $500'?","o":["Hooks execute before the model call rather than after it, so the refund policy adds no latency to the request path","Hooks provide deterministic compliance guarantees whereas prompt instructions are probabilistic: the model might occasionally ignore them","A hook is re-evaluated on every turn while a prompt instruction is read only once at the start, so the hook stays in force as the context fills up","A PostToolUse hook can inspect the refund call after it runs and roll it back when the amount is too high"],"a":1,"e":"The key distinction is deterministic vs probabilistic compliance. Hooks guarantee that the policy is enforced every single time. Prompt-based instructions rely on the model following them, which has a non-zero failure rate. For business rules requiring guaranteed compliance, hooks are the correct approach."},
  {"d":"Agentic Architecture & Orchestration","q":"When escalating a customer issue to a human agent, your AI agent sends the entire conversation transcript. Why is this suboptimal?","o":["Transcript handoffs are truncated to the most recent turns by the escalation channel itself, so the opening messages where the customer states the original problem are the ones the human agent never receives","The handoff should include a structured summary with customer ID, root cause analysis, refund amount, and recommended action: human agents may lack access to the full transcript","The handoff should carry the agent's own tool-call reasoning trace so the human can audit which lookups ran and in what order, rather than the customer-facing messages","Transcripts belong in the compliance retention store, so passing them into the escalation payload duplicates records already held there"],"a":1,"e":"Structured handoff protocols should include compiled summaries with key details (customer ID, root cause, refund amount, recommended action) rather than raw transcripts. Human agents receiving escalations may not have access to or time to read the full conversation transcript."},
  {"d":"Agentic Architecture & Orchestration","q":"When should you use prompt chaining (fixed sequential pipeline) versus dynamic adaptive decomposition for task breakdown?","o":["Choose by task length: prompt chaining for anything that fits in a single context window, dynamic decomposition once the work spans more turns than one window can hold","Use prompt chaining for predictable multi-aspect reviews; use dynamic decomposition for open-ended investigation tasks where subtasks emerge based on findings","Prompt chaining passes each step's full transcript to the next, so it is the choice whenever later steps need earlier reasoning; dynamic decomposition discards it between subtasks","Run both and keep whichever completes in fewer tool calls, since cost is what separates the two approaches"],"a":1,"e":"Prompt chaining works well for predictable workflows with known steps (multi-aspect code reviews, fixed processing pipelines). Dynamic adaptive decomposition suits open-ended investigation tasks where subtasks emerge based on intermediate findings and the plan must adapt."},
  {"d":"Agentic Architecture & Orchestration","q":"Why should all subagent communication be routed through the coordinator rather than allowing direct peer-to-peer communication?","o":["The SDK exposes no channel between sibling subagents, so a coordinator hop is the only path a message can take between them","Routing through the coordinator provides observability, consistent error handling, and controlled information flow throughout the system","Peer-to-peer messages would cut a hop from each exchange, and the coordinator relay latency is what dominates wall-clock time across a long multi-agent run","Subagents run without network access of their own, so any message between them has to be relayed by the process that spawned them"],"a":1,"e":"Routing all communication through the coordinator ensures observability (you can monitor all interactions), consistent error handling (one place to handle failures), and controlled information flow (the coordinator decides what context each subagent receives)."},
  {"d":"Agentic Architecture & Orchestration","q":"A customer explicitly says 'I want to speak to a human agent.' Your support agent has already identified the issue and knows it can resolve it in one step. What should the agent do?","o":["Resolve the issue first since it's a quick fix, then offer to connect to a human","Immediately honor the customer's request and escalate to a human agent","Ask the customer if they'd like the agent to try resolving it first before escalating","Offer the resolution but note that a human agent is available if preferred"],"a":1,"e":"When a customer explicitly requests a human agent, the agent should honor that request immediately without first attempting investigation or resolution. This is a core escalation principle: explicit customer requests for humans are always escalated, regardless of how simple the issue appears to the agent."},
  {"d":"Agentic Architecture & Orchestration","q":"An orchestrator spawns a subagent but never receives a response. The subagent is likely stuck in a retry loop on a failing tool. What timeout and fallback pattern handles this?","o":["Have the failing tool return an errorCategory of transient with an isRetryable flag, which classifies the failure for the subagent but leaves the orchestrator waiting","Set a maximum wall-clock timeout on the subagent call; if it expires, cancel the subagent and return a structured timeout error to the orchestrator","Rely on the orchestrator's own iteration limit, since a subagent call that has not returned still counts as an iteration and the loop ends on its own","Have the orchestrator poll the subagent for a progress update, which reports what it is doing without ending the call"],"a":1,"e":"A wall-clock timeout on subagent calls prevents the orchestrator from blocking indefinitely. When the timeout fires, cancel the subagent and return a structured error that tells the orchestrator what was attempted and that the operation timed out. The orchestrator can then decide to retry, use a fallback, or escalate — rather than hanging."},
  {"d":"Agentic Architecture & Orchestration","q":"Your orchestrator needs to decide at runtime whether to use a fast cheap model or a powerful expensive model for each subtask. What routing strategy is most effective?","o":["Send every subtask to the most powerful model and rely on prompt caching to hold the cost down: cached input tokens are billed at the cheaper model's rate regardless of the model","Route by task complexity: use heuristics or a lightweight classifier to assign simple tasks to cheaper models and escalate complex reasoning to powerful models","Expose the model tier as a parameter on each subtask so the calling application picks it, keeping the routing decision outside the orchestrator entirely","Route by subtask input length, sending anything under a token threshold to the cheap model and everything longer to the powerful one"],"a":1,"e":"Dynamic model routing by task complexity captures most of the quality benefit of powerful models while controlling cost. Simple tasks like formatting, classification, and extraction rarely need frontier models; complex reasoning, multi-step planning, and edge-case handling do. A lightweight classifier or rule-based router directs traffic accordingly."},
  {"d":"Agentic Architecture & Orchestration","q":"A customer writes one email that asks for a refund on a damaged item, a change to the delivery address of a second order, and an explanation of a loyalty points deduction. The agent answers the refund and forgets the rest. Each customer email gets exactly one reply. How should the agent handle an email like this?","o":["Answer the first concern, then ask the customer to send the remaining concerns as separate messages.","Handle the three concerns one after another in separate turns, confirming each with the customer before starting on the next one.","Escalate the message to a human, since a request with three concerns exceeds what a single agent turn can handle.","Work the three as separate items at once, each drawing on the same customer context, and answer all three in the one reply."],"a":3,"e":"The guide's skill is decomposing multi-concern customer requests into distinct items, investigating each in parallel using shared context, then synthesizing a unified resolution. The three concerns share the customer context, so they can be worked at once and answered together. Making the customer resend two concerns turns the agent's omission into their chore. Three ordinary concerns are not a reason to escalate. Serial handling with a confirmation after each needs exchanges that the one-reply channel does not allow."},
  // Claude Code Configuration
  {"d":"Claude Code Configuration","q":"Your agent applies changes through the file editing tools, and you want a formatting script to run every time one of those edits completes successfully. Which hook event should the script be registered on?","o":["PreToolUse, which runs before the edit is applied and so cannot examine a file that has not been written yet","PostToolUse, which runs once a tool call has completed successfully and can examine what the edit produced","A standing instruction in CLAUDE.md, which is loaded at session start rather than on tool completion","The allowed-tools frontmatter of a skill, which pre-approves the tools it lists rather than causing anything to run afterwards"],"a":1,"e":"PostToolUse is the event that fires after a tool call has completed, which is what a formatting script needs: the file has to exist before it can be formatted. PreToolUse is a real event and the guide's tool call interception mechanism, but it runs before the edit is applied, so the file it would format has not been written yet; blocking a call is a different job from acting on its result. A standing instruction in CLAUDE.md is Task 3.1 configuration that is loaded into context at the start of a session, so nothing about it is bound to the completion of a tool call. The allowed-tools frontmatter is Task 3.2 skill configuration that grants rather than narrows: it pre-approves the tools it lists for the turn that invokes the skill, so Claude may use them without a permission prompt, while tools it does not list stay available under the usual permission settings. Either way it is declarative configuration read when a skill is invoked, so nothing about it causes anything to run once an edit completes."},
  {"d":"Claude Code Configuration","q":"A Claude Code settings.json lists several specific Bash commands in the permissions allow array. In an interactive session in Manual mode (config value default), Claude proposes a Bash command that none of those entries covers and that is not one of the built-in read-only commands. What happens?","o":["Claude Code refuses to run the command, because adding any allow rule closes the session to the entries named on that list and blocks everything else","Claude Code stops and asks the developer to approve it, because an allow rule grants automatic approval and does not deny what it omits","Claude Code runs it without a prompt, because an allow entry for one Bash command grants automatic approval across that whole tool","Claude Code has the model judge whether it is close enough to an allowed command, and runs it whenever the model decides that it is"],"a":1,"e":"An allow rule is an automatic-approval rule rather than a boundary. It lets the command it names run without a prompt, and a command that no entry covers, unless it is one of the built-in read-only commands such as ls, falls through to the ordinary permission prompt, where the developer approves or declines it. The mode that denies whatever has not been pre-approved is dontAsk, and the rule that stops a command outright is a deny rule, evaluated ahead of ask and ahead of allow so that no later allow entry can reopen it. An allow entry also covers the pattern it names rather than the whole tool, so permitting one Bash command does not quietly permit the rest. Permission rules are enforced by Claude Code itself rather than by the model, so nothing is admitted on a judgment that it resembles something already allowed."},
  {"d":"Claude Code Configuration","q":"A developer is working out how request logging is wired through an unfamiliar service before adding a field to it. Reading the files involved would take up much of the session's context, and the change itself still has to be made in the same conversation. Which approach keeps room available for it?","o":["Run /compact once the reading is finished, so that everything gathered while working through the service is condensed before the change is attempted","Hand the reading to the Explore subagent, which works through the service in its own context and returns a summary to the main session","Open plan mode before the reading starts, since plan mode raises the session's context limit until an approach is agreed","Set context: fork on the skill being used, so its work is carried out by an isolated sub-agent rather than in the main conversation"],"a":1,"e":"The Explore subagent carries out a verbose discovery phase in its own context and returns a summary, so the files it opens never enter the main conversation and the room they would have taken stays available for the work that follows. Running /compact is a real mechanism aimed at the wrong point in the sequence: it reclaims context after the reading has already been spent, and what it condenses away is the detail the change still depends on. Plan mode holds back edits until a plan is approved and does not raise the session's context limit; where planning research does stay out of the main conversation, it is because that research is delegated to a subagent, which is the mechanism the keyed answer names. The context: fork setting isolates the output of a skill and belongs in SKILL.md frontmatter, and no skill is being invoked here."},
  {"d":"Claude Code Configuration","q":"A new team member reports that Claude Code isn't following the project's coding conventions. The conventions are defined in ~/.claude/CLAUDE.md. What's the likely issue?","o":["The conventions are loaded but truncated: a CLAUDE.md is read only to its first two hundred lines, so a long conventions file is cut off before the section the teammate needs is reached","User-level settings in ~/.claude/CLAUDE.md apply only to that user and are not shared with teammates via version control: the conventions should be in a project-level CLAUDE.md","Move the conventions into ~/.claude/rules/ as a path-scoped rule file, since rules with a paths pattern load ahead of any CLAUDE.md and apply across every project on the machine","CLAUDE.md is context rather than enforced configuration: an instruction that must hold every time belongs in a hook"],"a":1,"e":"The CLAUDE.md hierarchy has three levels: user-level (~/.claude/CLAUDE.md) for personal settings not shared with teammates, project-level (.claude/CLAUDE.md or root CLAUDE.md) shared via version control, and directory-level for subdirectory-specific rules. Team conventions belong at the project level."},
  {"d":"Claude Code Configuration","q":"A developer wants their own version of the team's /audit skill, carrying two extra checks that only they care about. The team's skill is checked into the repository and other contributors rely on it as it stands. What should the developer do?","o":["Add a variant under ~/.claude/skills/ under a name of its own, where it reaches that developer alone and the team's copy in the repository is untouched","Edit the team's SKILL.md in .claude/skills/ and leave that file permanently unstaged, so the two extra checks never reach a commit that other contributors pull","Set context: fork on the team's SKILL.md, so the two extra checks run in an isolated sub-agent and their output stays clear of other contributors' sessions","Copy the team's SKILL.md into the developer's own ~/.claude/CLAUDE.md, so the two extra checks load in each of their sessions without the repository changing"],"a":0,"e":"A personal variant belongs in the user-scoped skills directory under a name of its own: it applies to that developer, it is never committed, and the team's skill keeps working unchanged for everyone else. Leaving a tracked file permanently unstaged does not create a variant at all, it edits the shared skill and leaves the working tree permanently dirty, so any checkout or broad add undoes it. context: fork is a real frontmatter option aimed at a different problem, keeping a verbose skill's output out of the main conversation, and it governs where output goes rather than which people a skill reaches. CLAUDE.md holds instructions and context rather than skill definitions, so pasting a SKILL.md into it does not give the developer a skill they can invoke by name."},
  {"d":"Claude Code Configuration","q":"You need to choose between putting team conventions in CLAUDE.md (always loaded) versus a custom skill (on-demand). When should you use a skill?","o":["Use a skill when the convention must be enforced rather than suggested, since a skill runs deterministically and CLAUDE.md is advisory","Use skills for task-specific workflows invoked on-demand, and CLAUDE.md for universal standards that should always be active","Use a skill whenever the guidance is long, since a skill's body is summarised into the session while CLAUDE.md is loaded in full","Use a skill when the rule changes often, so edits do not disturb CLAUDE.md"],"a":1,"e":"CLAUDE.md is for always-loaded universal standards (naming conventions, code style rules). Skills are for task-specific workflows invoked on-demand (generating boilerplate, running specific analysis patterns). The distinction is always-active vs on-demand."},
  {"d":"Claude Code Configuration","q":"Your CI pipeline needs Claude Code to produce machine-parseable structured output for posting as inline PR comments. What flags should you use?","o":["--output-format json on its own, since the schema is taken from the shape of the first response and applied to every later response in the run","--output-format json with --json-schema to produce machine-parseable structured findings for automated posting as inline PR comments","--output-format text together with --json-schema, which wraps the free-form answer in the schema once the run completes","--json-schema on its own from an interactive session, so the run returns validated objects for the pipeline to post"],"a":1,"e":"The --output-format json and --json-schema CLI flags enforce structured output in CI contexts. This produces machine-parseable findings that can be automatically posted as inline PR comments, rather than free-form text that would be difficult to process programmatically."},
  {"d":"Claude Code Configuration","q":"A developer adds a /changelog entry point and it works for them every time. Another contributor on the same project does not see it at all. What best explains that?","o":["It was written into the project's CLAUDE.md, which supplies Claude Code with context and instructions rather than with definitions of this kind","The contributor's user-level CLAUDE.md takes precedence over the project's configuration and is holding the project-scoped entry out of their menu","It was created under ~/.claude/commands/, which is scoped to its author and is never carried to anyone else by the repository itself","It depends on a server declared in the project's .mcp.json which the contributor has not approved, so it stays unavailable on their machine"],"a":2,"e":"User-scoped entries live in the author's home directory and are never version-controlled, which is exactly the pattern described: the author holds the file locally so it works for them, and nothing carries it across to anybody else. The other three explanations all fail the part of the scenario that says it works for the author. Something written into CLAUDE.md would not be invocable for anyone, since that file carries context rather than definitions. Configuration precedence is real but it settles which instructions win, not what appears in a menu, and it would not spare the author either. MCP servers are configured in .mcp.json and supply tools, so one left unapproved is not what makes /changelog invisible."},
  {"d":"Claude Code Configuration","q":"A team asks Claude Code to normalise the postal addresses in a supplier catalogue, and each round comes back in a different shape. They rewrite the instruction at greater length and the output stays inconsistent. What should they supply instead?","o":["A fuller written specification of the address rule, on the grounds that the inconsistency shows the earlier wording still left too much room for interpretation","Two or three worked pairs showing a sample address exactly as supplied and exactly as it should come back, so the intended shape is unambiguous","The address rule recorded in CLAUDE.md, so that every later session loads it rather than depending on what was said in conversation","A round of questions from Claude Code about the awkward addresses, so the considerations behind the rule surface before the next attempt"],"a":1,"e":"Worked input and output pairs are the most effective way to communicate an expected transformation when a written description is being interpreted inconsistently, because they show the intended result rather than describing it. Lengthening the description is the move the scenario has already tried, and a longer wording carries the same ambiguity in more words. Recording the rule in CLAUDE.md changes when the instruction is loaded rather than how precisely it reads, and the instruction is already reaching the model. The interview pattern surfaces considerations nobody has anticipated in an unfamiliar domain, which is a different problem: here the required shape is already known and simply has to be stated without ambiguity."},
  {"d":"Claude Code Configuration","q":"A monorepo's standards have grown large enough that loading all of them at the start of every session measurably reduces the room left for the work itself. Which property of a .claude/rules/ file with a paths field addresses that?","o":["Running /compact once the standards are no longer being consulted reclaims the room they occupy, so a long session recovers the space partway through","Referencing each standards file from its own package's CLAUDE.md with @import, so that package's file carries only the standards its maintainers need","Splitting the standards into separate skills, so that each set is loaded at the point a developer invokes it by name and at no other time","Its rules are read in only while a file its glob matches is being edited, so a session that never opens such a file never carries them at all"],"a":3,"e":"A paths field makes a rule conditional on what is being edited, so the cost of a standards file is paid only in the sessions that touch the files it governs and a session working elsewhere carries none of it. The three wrong answers are all real mechanisms doing something else. /compact reduces context that has already accumulated, which recovers room after the cost has been paid rather than avoiding it. @import genuinely keeps a CLAUDE.md modular and is the right answer to a different task statement, but it divides the standards by package rather than making any of them conditional, and a package's own file still loads in full. Skills are invoked on demand, which is the wrong shape for standards that have to apply whether or not somebody remembers to ask for them."},
  {"d":"Claude Code Configuration","q":"A team wrote a Terraform convention as .claude/rules/terraform.md and put the line 'paths: terraform/**' at the top of the file. The rule loads in every session, including ones that never touch Terraform. Why, and what fixes it?","o":["Rules in .claude/rules/ always load at launch; to scope the convention, move it to a CLAUDE.md inside the terraform/ folder instead.","The pattern is wrong: terraform/** matches directories, not files, so the rule falls back to loading everywhere; change it to **/*.tf.","The line is plain text, not a YAML frontmatter field, so the rule has no paths scope and loads everywhere; wrap it in frontmatter.","Claude Code honors a paths pattern only in the root CLAUDE.md, not in rule files; move the Terraform convention and its pattern there."],"a":2,"e":"The guide describes rule files as scoped by YAML frontmatter with a paths field containing glob patterns, and a rule without that frontmatter applies to all files. A line that looks like the setting but is not inside the frontmatter block is just text in the body, so the rule is unconditional. Rules can be scoped, so the claim that they always load at launch is wrong, and a folder-level CLAUDE.md would also lose the by-type matching. The pattern itself would match everything under the folder once it sits in frontmatter, so rewriting it does not address the cause. Moving the pattern into the root CLAUDE.md does not help either: paths scoping is a feature of rule files, and the root CLAUDE.md loads in every session."},
  // Prompt Engineering & Structured Output
  {"d":"Prompt Engineering & Structured Output","q":"A legal document review system uses Claude to summarize long contracts in multi-turn conversations. After 20 turns, summaries become less accurate. What is the most effective strategy?","o":["Start a new conversation every five turns and re-paste the contract text at the top of each one, so the model always works from the source document rather than an accumulating history","Implement a summarization strategy where earlier conversation turns are progressively summarized while keeping the most recent turns and critical case facts in full","Enable context editing so the oldest turns are cleared once the input passes its trigger threshold: the cleared turns are summarized in place, so nothing is lost","Raise max_tokens on each request so the model has room to restate the full contract in every summary"],"a":1,"e":"Progressive summarization compresses older turns while keeping recent turns and critical facts in full detail. This manages the context window effectively without losing important information. Simply starting new conversations loses context, while trying to keep everything in full will eventually exceed the context window."},
  {"d":"Prompt Engineering & Structured Output","q":"Your extraction prompt says 'extract the relevant information.' Claude produces inconsistent output formats across different documents. What's the most effective fix?","o":["Add a validation step that checks each extraction against the schema and resends the document with the errors attached, leaving the vague instruction in place","Add 2-4 few-shot examples that demonstrate the exact desired output format, including handling of ambiguous cases and varied document structures","Expand the instruction into a detailed prose specification of the expected fields, their order and their formatting, without showing a worked example","Set tool_choice to any, since forcing a tool call is what makes the returned output conform to a fixed format"],"a":1,"e":"Few-shot examples are the most effective technique for achieving consistently formatted, actionable output when detailed instructions alone produce inconsistent results. Examples demonstrate the exact format and show how to handle edge cases like ambiguous inputs and varied document structures."},
  {"d":"Prompt Engineering & Structured Output","q":"Your pipeline has a pre-merge code check that blocks merging. Should you use the synchronous API or the Batches API?","o":["The Batches API, since most batches finish in under an hour and one that has not returned can be cancelled and re-sent synchronously without losing the fifty percent discount","Synchronous API: blocking workflows like pre-merge checks require guaranteed latency, which the batch API cannot provide with its up-to-24-hour processing window","The Batches API with the check moved to a scheduled nightly run, so the merge is gated on the previous night's result rather than on the diff actually being merged","Either, since batch results stay retrievable for twenty-nine days after creation and the check can read whichever result finished first"],"a":1,"e":"Blocking workflows like pre-merge checks need guaranteed latency — developers can't wait up to 24 hours for results. The synchronous API provides immediate responses. The Batches API is appropriate for non-blocking workloads (overnight reports, weekly audits, nightly test generation)."},
  {"d":"Prompt Engineering & Structured Output","q":"You are designing the review architecture for a service where a typical change touches several modules and also the data that moves between them. How should the review passes be arranged?","o":["Order the modules by how much of the change each one carries and review the largest first, so the closest reading lands where most of the edit sits","Run a local analysis pass over each module on its own, then a separate integration pass whose subject is the data crossing module boundaries","Run one pass per module and take the union of their findings as the finished review, since every line of the change is then read by exactly one pass","Have the session that wrote the change carry out the review, since it already holds the reasoning behind each module and needs no integration pass"],"a":1,"e":"Splitting the work into per-module local passes plus a separate pass for what crosses module boundaries is the architecture the guide describes, and it is the arrangement that gives each module a full reading while still leaving something responsible for the data flow between them. Ordering by size is a real triage habit that changes which module is read first and nothing about whether the boundaries are read at all. Taking the union of per-module passes covers every line and still misses every interaction, because an inconsistency between two modules belongs to neither pass on its own. Handing the review to the session that produced the change is the least effective option available: a session retains its own reasoning from writing the code and is correspondingly unlikely to question decisions it has already committed to."},
  {"d":"Prompt Engineering & Structured Output","q":"Your extraction pipeline encounters a document with inconsistent source formatting — dates appear as 'Jan 5', '01/05/2024', and '2024-01-05' in different sections. How should you handle this?","o":["Reject documents whose internal formatting is inconsistent and route them to manual entry, so the extraction schema only ever sees sources that already agree with it","Include format normalization rules in prompts alongside strict output schemas, so the model normalizes varied source formats into the schema's expected format","Extract the first date style encountered in each document and apply that pattern to the rest, so one document never yields more than one representation","Set a strict output schema and rely on it to coerce the varied source formats, since schema validation rejects any value that does not match the declared type"],"a":1,"e":"Including format normalization rules in prompts alongside strict output schemas handles the common reality of inconsistent source formatting. The model is instructed how to normalize varied formats (different date styles, measurement units) into the schema's expected consistent format."},
  {"d":"Prompt Engineering & Structured Output","q":"You design a self-correction validation flow that extracts both calculated_total and stated_total from invoices. Why extract both?","o":["Capturing both gives the extraction a second field to fall back on when one is missing from the document, so a torn or partially scanned invoice still yields a usable total for the ledger","Extracting both allows flagging discrepancies: adding a conflict_detected boolean identifies inconsistent source data where the stated total doesn't match calculated line items, preventing silent errors","Requiring two numeric fields makes the model recompute the arithmetic while generating, and that recomputation is what raises accuracy above a single-field extraction","Storing the stated and the derived figure separately preserves what the document said alongside what was computed from it, which is what an audit needs when a total is challenged months after the invoice was filed"],"a":1,"e":"Extracting calculated_total (sum of line items) alongside stated_total enables automatic detection of inconsistent source data. A conflict_detected boolean flags when they don't match, alerting downstream systems to potential errors in the source document rather than silently passing incorrect data."},
  {"d":"Prompt Engineering & Structured Output","q":"Your application instructs Claude in the system prompt to return only a JSON object. The model produces valid JSON but adds commentary after it. A migration to tool use is scheduled for a later release, so the fix has to work with the current prompt-based call. What additional technique should you use?","o":["Set max_tokens to limit the response length","Add stop_sequences to stop generation after the JSON closes (e.g., a trailing newline)","Add 'return only JSON' to the prompt","Switch the call to tool use with a JSON schema, so the object arrives without trailing commentary"],"a":1,"e":"Setting stop_sequences, for example a blank line after the JSON, precisely controls where Claude stops generating and prevents post-JSON commentary. It pairs with a system prompt format instruction for clean structured output extraction. Tool use with a JSON schema is the most reliable route to structured output and Task 4.3 names it as such, but it replaces the prompt-based call rather than adding to it, and the stem holds that migration to a later release. Capping max_tokens truncates at an arbitrary point and can cut the JSON itself, and restating the instruction in the prompt does not bound where generation stops."},
  {"d":"Prompt Engineering & Structured Output","q":"A support pipeline extracts a structured case record from each incoming ticket, and the returns policy is applied automatically from the purchase date the record carries. Many tickets never state a purchase date. Every field in the schema is required, and the model supplies a plausible date when the ticket is silent, placing some cases inside the returns window and others outside it. What is the correct fix?","o":["Add a validation step that checks the extracted purchase date against the order record and rejects the record when the two disagree","Change the purchase date to a free-text string so the model can record whatever the ticket says, including that no date was given","Make the purchase date field optional and nullable, and define null as the signal that the ticket did not state a date","Route any case record whose purchase date falls near the edge of the returns window to a human reviewer before the policy is applied"],"a":2,"e":"A required field pressures the model to produce a value where the source contains none, and here the invented value is not merely inaccurate data sitting in a record, it is the input a policy decision runs on. Making the field nullable and defining null as the absence signal removes the pressure and lets the pipeline see that the ticket was silent, which is the condition the policy step actually needs to branch on. Checking the extracted date against the order record is real validation work, but it repairs the output after fabrication has already happened and only catches cases where an order record exists to disagree with. Free text keeps a value flowing while removing the contract that makes the field usable downstream, so the policy step is left parsing prose. Routing edge cases to a human reviewer is a sound way to spend limited review capacity, and it addresses uncertainty about a date that was genuinely extracted rather than a date that was never in the ticket at all."},
  {"d":"Prompt Engineering & Structured Output","q":"You need Claude to extract up to five key claims from a document. Sometimes there are fewer than five claims. What output schema handles this correctly?","o":["A required array field with exactly 5 elements: fill with empty strings if fewer claims exist","An optional array field with a minimum of 0 and maximum of 5 elements","A single string field with claims separated by newlines","Five separate optional string fields: claim_1 through claim_5"],"a":1,"e":"An optional array with a bounded size (0–5 elements) is the semantically correct schema for 'up to N items.' It accommodates variable counts without forcing empty-value padding. Five separate named fields are awkward to iterate over; a string with newlines loses structure; a fixed 5-element array forces fabrication when fewer claims exist."},
  {"d":"Prompt Engineering & Structured Output","q":"You are extracting dates from documents in many different formats (14/05/2026, May 14 2026, 2026-05-14). Your output schema requires ISO 8601 format (YYYY-MM-DD). What prompt instruction ensures consistent normalization?","o":["Tighten the output schema and rely on strict mode to reject any value that is not already ISO 8601, on the assumption that a rejected date makes the model convert rather than restate it","Add an explicit normalization instruction: 'Extract all dates and convert them to ISO 8601 format (YYYY-MM-DD) regardless of the format they appear in the source'","Add a validation-retry loop that resends the document with the failed extraction and the specific format errors attached, so each local-format date costs a second call","Normalize after extraction in application code, with a parser covering each format the corpus has produced so far"],"a":1,"e":"An explicit normalization instruction tells the model what to do when it encounters any date format, not only the ones the corpus has produced so far. A parser applied after extraction handles the formats it was written for and breaks on new ones. Strict mode rejects nothing after the fact: it constrains sampling so the output fits the schema, so the rejection this option relies on never happens, and the guide pairs format normalization rules in the prompt with a strict output schema rather than letting the schema replace the instruction. A validation-retry loop corrects each document after the fact and leaves the prompt still saying nothing about the target format. The instruction approach generalises to all formats the model can parse."},
  {"d":"Prompt Engineering & Structured Output","q":"A contract extraction fails validation in two ways: sometimes the dates come back in the wrong format, and sometimes the governing law is absent because the clause is on a page that was never scanned. Retries cost money, and the budget allows retries for only one kind of failure. Which kind should be retried?","o":["The missing governing law, because a retry with the error attached gives the model a second chance to find the clause somewhere in the pages it was given.","The missing governing law, because a wrong date format can be fixed cheaply by a post-processing step in code, so the retry budget should go where code cannot help.","Neither, because a validation failure of either kind should go straight to a person.","The wrong date format, since the document the model already has contains the right date, while retrying cannot produce an absent clause."],"a":3,"e":"The guide separates failures a retry can fix, format and structural output errors, from failures it cannot, where the required information is simply absent from the source. A date in the wrong format is in the document and can be corrected with the error fed back. A governing-law clause on an unscanned page is not there, and no retry produces it; that case should be flagged rather than retried. Spending the budget on the absent clause because code could reformat dates ignores that no retry can produce text the model was never given; the retry would go to the one failure it cannot fix. Sending every failure to a person wastes the cheap correction the retry provides."},
  // Tool Design & MCP Integration
  {"d":"Tool Design & MCP Integration","q":"In a tool_result message, how should you handle a large result that might consume too many tokens?","o":["Return the full result with a summary of its key values placed at the start of the message, so that position effects do not bury the fields that matter","Trim or summarize the tool result to include only the most relevant information, potentially with a note that the full result was truncated","Return isError with a message that the payload was too large, since the model reads that as a signal to reissue a narrower query","Split the result across several tool_result blocks so that no single message carries all of it"],"a":1,"e":"Large tool results should be trimmed or summarized to include only the most relevant information. Returning full results for large data sets wastes context window space and can push important information out of the model's attention. Including a note about truncation helps the model know that more data exists if needed."},
  {"d":"Tool Design & MCP Integration","q":"A project configuration lists three MCP servers: one for Jira, one for an internal search index, and one for a metrics warehouse. A developer believes only one server can be attached at a time and writes a helper that rewrites the configuration before each task so a single server is left in place. What does that helper misunderstand?","o":["Server scope governs which developers a server reaches, so moving all three into the user-level configuration would attach them without any rewriting","Tools from every configured MCP server are discovered when the session connects, so all three servers offer their tools to the agent at once","Environment variable expansion supplies each server's credentials at connection time, so the rewriting is only needed to stop the three tokens colliding","Exposing the three servers' catalogs as MCP resources would show the agent what data exists without any of the servers needing to be attached"],"a":1,"e":"All configured MCP servers are discovered at connection time and their tools are available to the agent simultaneously, so nothing has to be swapped out and the helper is solving a problem that does not exist. Scope is a real distinction but it decides who receives a server, project-level for shared tooling against user-level for personal ones, not how many can be connected. Environment variable expansion is the documented way to keep credentials out of a committed file and has no bearing on how many servers attach. Resources do expose content catalogs to reduce exploratory tool calls, but they are served by a connected server rather than replacing the connection. Current Claude Code releases enable MCP tool search by default, loading only tool names and server instructions at session start and deferring the full tool definitions from each server until Claude needs them."},
  {"d":"Tool Design & MCP Integration","q":"A tool query returns zero results. The agent treats this as an error and retries repeatedly. How should the tool differentiate between 'no results found' and 'query failed'?","o":["Return isError: true for both cases and let the agent read the message text, since retry logic is driven by the message body rather than by the flag and an empty-result string will not trigger one","Return successful responses with empty results for valid queries with no matches, and error responses with isError: true for actual failures; this prevents wasted retry attempts","Include the number of matches in the response body and have the agent branch on it, so an empty set and a failure are told apart after the call rather than by the response type","State in the tool description that an empty list means no matches, so the model learns to stop retrying from the schema rather than from the response"],"a":1,"e":"Distinguishing between access failures (needing retry decisions) and valid empty results (representing successful queries with no matches) prevents the agent from wasting retries on successful-but-empty queries. The tool should return success with empty data vs error with failure details."},
  {"d":"Tool Design & MCP Integration","q":"You have a generic analyze_document tool that handles extraction, summarization, and fact-checking. It often produces mixed-quality results. What's the better design?","o":["Keep the single tool and add a line to its description asking the model to take particular care with whichever of the three jobs a call is doing, so the quality evens out","Split the generic tool into purpose-specific tools: extract_data_points, summarize_content, and verify_claim_against_source, each with defined input/output contracts","Register the tool through an MCP server so the three behaviors are exposed as separate resources: the model reads them before it calls anything","Raise the model's max_tokens for the tool's calls, since truncation is what degrades extraction and summarization output on longer documents"],"a":1,"e":"Splitting generic tools into purpose-specific tools with defined input/output contracts improves reliability. Each focused tool (extract_data_points, summarize_content, verify_claim_against_source) can have clear expectations, making selection more reliable and results more consistent. A line asking for more care leaves one generic interface serving three jobs with different inputs and outputs, which is what mixes the quality. MCP resources are application-driven, with the host application deciding how they enter context, so exposing the behaviors as resources neither makes the model read them first nor gives any job its own contract. Raising max_tokens only lifts the ceiling on output length and does not separate the three jobs."},
  {"d":"Tool Design & MCP Integration","q":"The Edit tool fails because the old_string you provided matches multiple locations in the file. What's the correct fallback?","o":["Re-issue the same edit with replace_all enabled, since that flag resolves the ambiguity by applying the change to the first match it encounters and leaving the remaining occurrences in the file untouched","Provide a larger string with more surrounding context to make it unique, or use Read to load the full file contents followed by Write as a fallback for reliable file modifications","Split the change into one edit per occurrence and apply them in sequence, so each call matches a single location and the ambiguity never arises","Read the file first to establish its current state and then re-run the identical edit, since the failure is a stale-file error rather than an ambiguous match"],"a":1,"e":"When Edit fails due to non-unique text matches, you have two options: provide a larger old_string with more surrounding context to make it unique, or fall back to Read (load full file) + Write (rewrite with changes) for reliable modifications."},
  {"d":"Tool Design & MCP Integration","q":"You need to provide a scoped cross-role tool to a synthesis agent — specifically a verify_fact tool — while keeping the agent focused on synthesis. How should you configure this?","o":["Give the synthesis agent the full tool set and rely on its system prompt to say which tools are in scope: the model then makes the selection itself at call time","Provide the synthesis agent with its core synthesis tools plus the verify_fact tool as a limited cross-role tool, while routing complex fact-checking cases through the coordinator","Keep the synthesis agent tool-free and have the coordinator verify each claim before the findings are handed over for synthesis","Spawn a dedicated verification subagent for every claim the synthesis agent produces, and have the coordinator merge the returned verdicts into the draft before the synthesis is handed back to the caller"],"a":1,"e":"Scoped cross-role tool access means giving agents their primary tools plus limited cross-role tools for specific high-frequency needs. The synthesis agent gets verify_fact for quick checks, while complex cases are still routed through the coordinator to the dedicated verification subagent."},
  {"d":"Tool Design & MCP Integration","q":"An agent is asked which parts of a service still depend on a legacy date utility. The utility is re-exported through two wrapper modules under different names, so a search for the original function name finds only a fraction of the call sites. Which approach locates all of them?","o":["Identify every name the utility is exported under, the wrapper aliases included, then search the codebase for each of those names in turn","Grep for import statements that name the utility's module path, on the basis that any file depending on the utility has to name that path where it imports","Glob for every file under the utility's module directory and read each one to see which of them call the function directly","Read the utility's source in full and follow the imports it declares outward until the modules that depend on it have been reached"],"a":0,"e":"Tracing usage across wrapper modules means first establishing the full set of exported names and then searching for each one, because a dependent that imports an alias never mentions the original name anywhere. Searching for the module path fails for the same reason: a file importing from a wrapper references the wrapper's path, not the utility's. Glob matches files by path pattern and the dependents are scattered outside that directory, so listing the module's own folder returns the wrong set. Following the utility's own imports runs the dependency the wrong way, since a module's imports are what it relies on rather than what relies on it. In Claude Code today, Grep and Glob are in the default tool set on Windows; on macOS, Linux, and WSL they are absent by default and Claude searches with grep and find through the Bash tool, and naming Grep or Glob in --tools or --allowedTools brings them back."},
  {"d":"Tool Design & MCP Integration","q":"You want to expose your team's Jira project data to Claude Code through MCP. Your team already uses a standard Jira workflow. Should you build a custom MCP server or use an existing community server?","o":["Always build custom for better control and security","Use an existing community MCP server for standard integrations like Jira; reserve custom servers for team-specific workflows","Expose Jira as an MCP prompt run from the slash menu, since prompts are discovered from connected servers and need no server of their own","Configure Jira access through CLAUDE.md instructions"],"a":1,"e":"For standard integrations like Jira, existing community MCP servers are preferred over custom implementations. They're battle-tested and maintained. Reserve custom MCP server development for team-specific workflows that don't have community solutions. MCP prompts are surfaced by servers that are already connected, so they cannot stand in for the server itself, and CLAUDE.md can't provide API access, so configuring access through it is also wrong."},
  {"d":"Tool Design & MCP Integration","q":"An MCP tool call to a downstream service fails. The tool currently returns the generic message 'Operation failed' with no further detail. What change to the error response most improves the agent's ability to recover?","o":["Set the MCP isError flag on the response and leave the message text exactly as it is, since the flag is what tells the agent a call failed and the text is only ever surfaced to the user","Return structured error metadata (an errorCategory of 'transient', an isRetryable: true flag, and a human-readable description) so the agent can decide whether to retry","Retry the call three times inside the tool before returning, so the agent sees a failure only when the service is genuinely down and the message it gets can stay as it is","Append the downstream service's HTTP status code to the message so the agent can look up what went wrong"],"a":1,"e":"Generic error messages like 'Operation failed' prevent the agent from making an appropriate recovery decision. Structured error metadata — categorizing the failure as transient, validation, business, or permission, with an isRetryable flag and a clear description — lets the agent decide whether to retry, fix its input, or escalate. Suppressing the error as an empty 'success' result hides the failure entirely and is a documented anti-pattern."},
  {"d":"Tool Design & MCP Integration","q":"You are designing a tool schema for a function that accepts a start date and end date for a report. What input validation should the schema enforce?","o":["Accept both dates as free-text strings and validate the ordering inside the tool implementation instead, returning an errorCategory of validation when end_date falls before start_date","Define both as ISO 8601 date strings with format validation, and add a constraint that end_date must be after start_date in the description or using schema constraints","Declare both as plain strings and rely on strict mode to reject a range whose end falls before its start, since strict validation covers semantic constraints as well as syntax","Take a single 'date_range' string such as '2026-01-01 to 2026-03-31' and split it inside the tool, keeping the parameter count down"],"a":1,"e":"Schema-level validation (ISO 8601 format) prevents format ambiguity and reduces parsing errors. Documenting the end > start constraint in the description gives the model the semantic rule it needs to call the tool correctly. Accepting free-text shifts validation burden to application code and allows the model to produce hard-to-handle edge cases."},
  {"d":"Tool Design & MCP Integration","q":"A team connects an MCP server whose search tool understands the company's code index and returns ranked, cross-repository results. The description they gave it reads 'search'. Claude Code keeps using its built-in Grep instead, and the results miss other repositories. What should the team do?","o":["Remove Grep from the agent's allowed tools so that the MCP search is the only search available.","Rename the tool to grep so that the model's existing habit of calling Grep routes to the server.","Move the server from the project .mcp.json to the user-level configuration, where a server's tools take priority over built-in ones.","Rewrite the tool's description to say what it searches, how results are ranked, and when to prefer it over a local text search."],"a":3,"e":"The guide's skill is enhancing MCP tool descriptions to explain capabilities and outputs in detail, which prevents the agent from preferring built-in tools such as Grep over a more capable MCP tool. A one-word description gives the model no reason to choose the server's search. Removing Grep does not make the MCP search the only search, since Claude can still search through a shell tool such as Bash, and it gives up a tool that remains right for local, exact-text searches. Configuration scope decides who gets the server, not which tool the model prefers. Renaming cannot route Grep calls to the server, since Claude Code gives an MCP tool the full name mcp__<server>__<tool>, and a near-duplicate name only invites confusion between two tools with different behavior. In Claude Code today, Grep and Glob are in the default tool set on Windows; on macOS, Linux, and WSL they are absent by default and Claude searches with grep and find through the Bash tool, and naming Grep or Glob in --tools or --allowedTools brings them back."},
  // Context Management & Reliability
  {"d":"Context Management & Reliability","q":"A SaaS platform uses Claude to serve multiple customers. How should they ensure that one customer's data never leaks into another customer's context?","o":["Rely on the system prompt to state that each request concerns a single named customer and that data about any other customer must not be referenced, so the boundary is enforced by instruction at the top of every call","Implement strict multi-tenant isolation: each customer's requests must be completely separate API calls with no shared conversation history, and validate that no cross-customer data is included in any context","Issue a separate API key per customer so requests are attributable and rate-limited per tenant, keeping billing and quota boundaries aligned with the customer boundary","Batch several customers' requests into one conversation and instruct the model to answer each in a separately labelled section, cutting per-call overhead"],"a":1,"e":"Multi-tenant isolation requires that each customer's API calls are completely separate with no shared conversation history or context. Each request should only contain data belonging to that specific customer. Input validation should verify no cross-customer data leaks into contexts. API key separation alone is insufficient without proper data isolation."},
  {"d":"Context Management & Reliability","q":"In Claude API pricing, output tokens are significantly more expensive than input tokens. How should this affect your design decisions?","o":["Shift the work to the input side: trim the system prompt, drop redundant few-shot examples and compress retrieved context before each call, since the prompt is where token volume actually accumulates and a trimmed prefix pays back on every request that reuses it","Design prompts and max_tokens settings to minimize unnecessary output. Use structured output formats that are concise, set appropriate max_tokens limits, and avoid prompts that encourage verbose responses for cost-sensitive applications.","Enable prompt caching so the cache discount applies to generated tokens as well as the prefix, which brings the output rate down to the cached input rate for any request shape that repeats often enough to stay warm","Route anything that tolerates delay through the Message Batches API, which processes non-urgent work at a reduced rate and is the standard lever for lowering spend on bulk workloads"],"a":1,"e":"Since output tokens cost more than input tokens, cost-optimized designs should minimize unnecessary output. Using concise structured formats (like JSON instead of verbose explanations), setting appropriate max_tokens limits, and designing prompts that encourage concise responses can significantly reduce costs without sacrificing quality."},
  {"d":"Context Management & Reliability","q":"Your production Claude application experiences intermittent failures. What observability setup should you have in place?","o":["Alert on 429 and 529 responses alone, since intermittent production failures are rate limiting by definition and any other error class points to a fault in your own application code rather than in the API itself","Implement comprehensive monitoring including API response times, error rates by type, token usage per request, cost tracking, model output quality metrics, and alerting for anomalies","Subscribe to the provider's status feed and alert on it, since intermittent failures originate upstream and surface there earlier than in your own error rates","Track monthly spend and request volume per environment, since a cost anomaly is the earliest visible symptom of an intermittent failure loop"],"a":1,"e":"Comprehensive observability should include API response times, error rates categorized by type (429s, 500s, timeouts), token usage per request, cost tracking, and output quality metrics. Alerting on anomalies enables rapid detection and response to issues like degraded model performance, rate limiting spikes, or unexpected cost increases."},
  {"d":"Context Management & Reliability","q":"A high-availability system using Claude needs to handle API outages gracefully. What pattern should be implemented?","o":["Wrap every call in exponential backoff with jitter and raise the maximum attempt count, so the system rides out the failure by retrying harder rather than by adding failure-handling machinery","Implement circuit breaker patterns with graceful degradation: stop sending requests once the API is detected down, and serve cached responses or fallback functionality until it recovers","Add a health-check endpoint that polls the API on a short interval and pages the on-call engineer when it fails, so a human decides whether to disable the feature for the duration","Route requests through a load balancer across regional endpoints, since regional failover absorbs provider outages transparently while the remaining regions continue serving normally"],"a":1,"e":"Circuit breaker patterns detect API failures and stop sending requests to prevent cascading failures. Graceful degradation provides fallback functionality (cached responses, simplified non-AI features) so users still get value during outages. Automatic recovery detection restores normal operation when the API comes back."},
  {"d":"Context Management & Reliability","q":"When handing off context between agents in a multi-agent system, what's the most important consideration?","o":["Subagents inherit the parent's conversation history automatically, so the handoff should trim that history to the last few turns and leave the subagent's context window free for its own work","Ensure all relevant context is explicitly included since non-fork subagents do not inherit parent context automatically: include findings, constraints, and quality criteria in the handoff","Pass a pointer to the shared workspace (the branch name, the file paths and the ticket) and let the subagent re-read what it needs and reconstruct the parent's conclusions itself","Give every agent in the chain the same model and sampling settings, since a handoff fails when the receiver reasons differently from the sender"],"a":1,"e":"Subagents operate with isolated context and do not inherit the parent agent's conversation history. The one exception in Claude Code and the Agent SDK is a fork, which copies the conversation so far; an ordinary subagent starts fresh. Every piece of relevant information — prior findings, constraints, quality criteria — must be explicitly included in the handoff prompt for the subagent to work effectively. Trimming an inherited history is not the task, because a subagent that is not a fork receives no history at all. A pointer to the shared workspace leaves the subagent to rebuild the parent's conclusions and drops any constraints and quality criteria that exist only in the parent's conversation. Matching model and sampling settings moves no information to the receiver."},
  {"d":"Context Management & Reliability","q":"Your agent processes customer requests but occasionally provides different responses to identical queries. What reliability technique helps ensure consistent behavior?","o":["Set temperature to 0, which makes the API return a deterministic response for identical inputs: the same request will produce a byte-identical completion on every call regardless of when it is made","Implement structured prompts with explicit decision criteria and few-shot examples, combined with validation checks that verify responses meet defined standards before returning them to users","Log every request and response with a trace identifier so divergent outputs can be found after the fact and replayed against a revised prompt version","Route all of a customer's requests through a single long-lived conversation so the model can see how it answered earlier and match its own precedent"],"a":1,"e":"Consistency requires structured prompts with clear decision criteria (so the model reasons the same way each time), few-shot examples (so it follows established patterns), and validation checks (so inconsistent responses are caught before reaching users). Temperature alone doesn't guarantee consistency."},
  {"d":"Context Management & Reliability","q":"Your multi-agent system has no centralized logging. When errors occur in production, you cannot determine which agent failed or why. What should you implement?","o":["Wrap every tool call in a try/except that writes the exception and a stack trace to that agent's own local log file, so each agent keeps a complete record of the failures it hit during its own portion of the run","Implement observability through centralized logging at the coordinator level: all agent interactions, tool calls, and results should be logged for debugging and monitoring production issues","Have each agent return a structured status field alongside its result and surface a failure summary at the end of the run, so the person who hit the error can report which stage broke","Move orchestration to a larger model with stronger instruction following, since most multi-agent failures come from agents mis-reading their own task briefs"],"a":1,"e":"Agent observability requires centralized logging of all interactions, tool calls, and results. Routing all communication through the coordinator (which logs everything) provides a single point for monitoring, debugging, and auditing the multi-agent system in production."},
  {"d":"Context Management & Reliability","q":"Your production system processes 1000 requests per hour during peak times. What should you plan for regarding Claude API reliability?","o":["Request a rate limit increase ahead of the peak, since an approved limit reserves that capacity for your organisation and guarantees requests inside it are served even during a provider-side incident","Implement graceful degradation: have fallback responses or cached results for when the API is unavailable or rate-limited, and design the system to continue functioning with reduced capabilities","Benchmark end-to-end latency for a single request at peak concurrency and size the worker pool from that figure, so queue depth stays bounded while throughput is held at target","Submit the hour's requests through the Message Batches API instead, so peak load is absorbed asynchronously rather than served inline"],"a":1,"e":"Production systems should implement graceful degradation for API unavailability or rate limiting. Fallback responses, cached results, and the ability to continue with reduced capabilities ensure the system doesn't completely fail during API issues, maintaining a baseline level of service."},
  {"d":"Context Management & Reliability","q":"Your customer support agent handles multi-issue sessions. After 20+ turns, it starts confusing Order #1234's refund amount with Order #5678's details. What context management strategy addresses this?","o":["Summarise the transcript every ten turns and keep only the summaries, since progressive summarisation preserves exact figures such as order numbers while compressing the prose","Extract transactional facts (order numbers, amounts, dates, statuses) into a persistent 'case facts' block included in each prompt, outside summarized history","Have the agent write each order's details to a scratchpad file and consult it on the turns where it notices a figure is missing rather than wrong","Open a separate session for each order so that no single transcript ever holds more than one case's figures"],"a":1,"e":"Persistent case facts blocks extract critical transactional details into a structured block that is never summarized. Progressive summarization would condense these exact details into vague summaries, losing the precision needed. The facts block persists key figures, timestamps, and statuses across the entire session."},
  {"d":"Context Management & Reliability","q":"An agent exploring an unfamiliar codebase runs a content search that returns every matching line across 60 files, and the full match bodies accumulate in context across a long session. Its next step is to open the most promising files and follow their imports. Which way of trimming the search result keeps it useful?","o":["Keep one representative matched line from each file and drop the paths, since the line text is what shows whether a file is worth opening at all","Leave the result intact and have the agent record its key findings in a scratchpad file that it consults on later questions","Replace the result with a short prose summary of what the search found, written before any of it enters the conversation","Keep the file path and line number for each match and drop the matched line bodies, since the next step opens the files themselves"],"a":3,"e":"Trimming a verbose tool result means keeping the fields the next step consumes, and here the next step is opening files and following imports, so what has to survive is the address of each match rather than its text. Paths and line numbers are small, and they are the part the agent cannot reconstruct once the result is gone. Keeping a representative line per file inverts this, discarding the addresses and retaining content that will be read again anyway the moment the file is opened. A prose summary compresses hardest of all and leaves the agent knowing that something was found without knowing where, which is the one thing it needed. The scratchpad file is a real way to carry findings across a long exploration and it is the right tool when context degrades over many turns, but it records what the agent has concluded rather than stopping the raw result from accumulating, so the tokens this question is about are still spent."},
  {"d":"Context Management & Reliability","q":"A nightly pricing run has a coordinator and a scraping subagent that visits ten competitor sites. On three sites the scraper is blocked by a login wall. The next morning's report must let the pricing team decide what to do about the three sites. What should the subagent return for them?","o":["Empty price lists for the three sites, so that the run completes and the report shows no change for them.","An abort of the whole run, since a report built on seven of ten sites could mislead the pricing team.","For each blocked site, the kind of block, what was tried, anything retrieved and what could be tried next, beside the seven full sets.","A retry of the three sites every ten minutes until the login wall clears, so that the morning report is complete when the team arrives."],"a":2,"e":"The exam guide calls both silently suppressing errors, returning empty results as success, and terminating an entire workflow on a single failure anti-patterns, and it asks subagents to return structured error context, the failure type, what was attempted, partial results and potential alternatives, so the coordinator can recover intelligently. Empty lists would make the report say nothing changed on sites that were never read. Aborting throws away seven usable sets. Retrying a login wall every ten minutes does not clear it and delays the report. The structured context lets the team see exactly which sites failed, why, and what could be tried."},
];
// cca:free-pool:end
// B3: the CCDV-F free sample, 28 items with three multiple-response items,
// listed by id in cca-question-banks/ccdv-f/free-sample.txt and stamped here
// by scripts/build-pools.js in the same key order as FREE_POOL. The logged-out
// Quick Sprint and Focused preview on the Developer tab draw from it.
// cca:free-pool-ccdv:start
const FREE_POOL_CCDV = [
  {"d":"Applications and Integration","q":"A developer builds a support chat on the Messages API. The code stores a conversation_id in the request metadata and sends only the user's newest message on each turn, expecting the API to recall the earlier turns from that id. Users complain that Claude forgets details they gave two messages earlier and asks for them again. What is the cause?","o":["The Messages API is stateless, so every request must carry the full conversation history for Claude to see it.","Earlier turns are retained server-side for as long as the HTTP connection stays open, so the client must keep it alive.","Earlier turns expire from the server-side conversation store after a few minutes, so the id must be refreshed each turn.","The stored conversation grew past the model's context window, so the API silently dropped its oldest turns."],"a":0,"e":"The Using the Messages API documentation says the Messages API is stateless, which means that you always send the full conversational history to the API, and that you use this pattern to build up a conversation over time. The Messages API reference describes metadata as an object describing metadata about the request whose user_id is an opaque identifier Anthropic may use to help detect abuse, not a key to stored turns. Why the open-connection explanation is wrong: a stateless API holds nothing between requests, so keeping the connection open cannot make earlier turns visible. Why the expiring-store explanation is wrong: there is no server-side conversation store to expire from; the page says the full history is sent with every request. Why the silent-drop explanation is wrong: the context windows page says that if the input already exceeds the model's context window the API returns a 400 invalid_request_error, so turns are never dropped silently, and in any case the request here carried only one turn."},
  {"d":"Applications and Integration","q":"A customer-support assistant receives requests every few seconds. Each sends a large static policy document followed by one block holding the current timestamp and the user's question, with cache_control on that final block. The usage field reports cache_creation_input_tokens on every request and cache_read_input_tokens is always zero. What is the fix?","o":["Add a second cache_control marker on the user question block so that the system has two entries to compare.","Switch to the one-hour cache lifetime, because entries are expiring between consecutive requests.","Move cache_control to the last block that is identical across requests, the end of the policy text.","Shorten the policy document, because the cache skips any prefix above the maximum cacheable length."],"a":2,"e":"The prompt caching documentation describes exactly this common mistake: a breakpoint on content that changes every request produces a different prefix hash each time, so you pay for a fresh cache write and never get a read, and the fix it gives is to move cache_control to the last block that stays the same across requests. Why adding a marker on the question block is wrong: the page says cache writes happen only at your breakpoint, and a breakpoint on a block that changes every request never matches a prior write. Why the one-hour lifetime is wrong: the page says the cache has a 5-minute lifetime by default and is refreshed each time the cached content is used, and with requests arriving every few seconds an entry cannot be expiring; the symptom is a prefix mismatch. Why shortening the document is wrong: the page documents a minimum cacheable length, not a maximum, and lists large amounts of context as a use the feature is for."},
  {"d":"Model Selection and Optimization","q":"A legal-summary service enables thinking and keeps max_tokens at the value it used before. Since the change, long summaries are cut off mid-sentence with a stop_reason of max_tokens, even though the visible answers are shorter than they used to be. Why is the answer being truncated?","o":["The thinking block is returned after the answer, so the answer is what gets cut when the limit is reached first.","Thinking tokens are charged against the context window twice, once as input and once as output, halving the room for the reply.","Enabling thinking lowers the maximum output the model is allowed to produce, so the old max_tokens is no longer reachable.","Thinking tokens are a subset of max_tokens, so the reasoning consumes part of the limit before the visible answer is written."],"a":3,"e":"The context windows page says thinking tokens are a subset of your max_tokens parameter, are billed as output tokens and count toward rate limits, and that with adaptive thinking Claude determines its thinking allocation dynamically, so thinking token usage varies from request to request; the extended thinking page says Claude thinks against its budget before it starts its final answer. Why thinking after the answer is wrong: the extended thinking page says the thinking happens before the final answer starts. Why charged twice is wrong: the context windows page says thinking tokens are billed as output tokens, once. Why a lowered cap is wrong: the page says the thinking tokens are a subset of max_tokens, so the limit is unchanged and the share left for the visible answer is what shrinks."},
  {"d":"Eval, Testing, and Debugging","q":"A team evaluates a booking agent by checking whether its final message says the reservation was made, running each test case once. Several tasks pass although no reservation exists in the test database, and a task that passed yesterday fails today with no code change. What does the engineering article on agent evals say about these two problems?","o":["Grade the transcript more strictly by requiring the exact confirmation wording, and treat a flip between runs as a regression to bisect.","Fix the sampling so each task gives the same result every run, and keep grading the final message since it is the agent's authoritative claim about the task.","Grade the outcome, the final environment state such as whether a reservation exists, rather than the transcript, and run several trials per task.","Replace the database check with an LLM judge reading the transcript, since the article says environment state is too noisy to grade."],"a":2,"e":"The engineering article on evals for AI agents defines a task as a single test with inputs and success criteria, a trial as each attempt at a task, says that because model outputs vary between runs multiple trials are run to produce more consistent results, defines a grader as logic that scores an aspect of performance, a transcript as the complete record of a trial, and the outcome as the final state in the environment at the end of the trial, giving the example that a flight-booking agent might say the flight has been booked but the outcome is whether a reservation exists in the environment's database. Why stricter transcript grading is wrong: the article distinguishes the transcript's claim from the outcome. Why fixing the sampling is wrong: the article's answer to variation is multiple trials, and grading the message still misses the outcome. Why replacing the state check is wrong: the article makes environment state the outcome to grade."},
  {"d":"Model Selection and Optimization","q":"A product team measures its streaming chat assistant by the total time from sending a prompt to the last token, and reports that users still feel the assistant is slow even after that figure improved. Which metric does the glossary say governs that feeling?","o":["Throughput in tokens per second, since users judge speed by how fast the text scrolls once it starts to appear.","Model latency measured at the server, since network conditions are outside the application's control.","The number of thinking tokens, since users wait longest while the model reasons before it answers.","Time to first token, the wait before the first output token, the measure of how quickly a reply starts."],"a":3,"e":"The glossary defines time to first token as a performance metric that measures the time it takes for a model to generate the first token of its output after receiving a prompt, and calls it an important indicator of responsiveness, particularly relevant for interactive applications, chatbots and real-time systems where users expect quick initial feedback; latency, by contrast, is the delay between submitting a prompt and receiving the generated output as a whole. Why throughput is wrong: the glossary ties the user's sense of responsiveness to the first token, not to the scroll rate. Why server-side latency is wrong: the glossary lists network conditions among the factors that affect what the user experiences. Why thinking tokens is wrong: they are one contributor to the wait, not the metric the glossary names."},
  {"d":"Applications and Integration","q":"A document question-answering app builds each prompt by concatenating the operator's instructions, three worked examples and the retrieved documents into one block of text. Claude sometimes treats an example as the question and sometimes answers a question that appears inside a retrieved document. What change addresses this?","o":["Separate the parts with markdown horizontal rules, since Claude treats a rule as a hard boundary between sections.","Wrap the instructions, the examples and each document in their own XML tags so that Claude tells every part apart.","Lower the temperature so that the model follows the instructions and ignores any text found inside the documents.","Cut the examples down to a single one, so that there is less example text for the model to confuse with the question."],"a":1,"e":"The prompting best practices page says XML tags help Claude parse complex prompts unambiguously, especially when a prompt mixes instructions, context, examples and variable inputs, that wrapping each type of content in its own tag reduces misinterpretation, and that examples should be wrapped in example tags so Claude can distinguish them from instructions. Why horizontal rules are wrong: the page's guidance for separating content types is descriptive XML tags, and a rule carries no label saying what the section is. Why temperature is wrong: sampling settings govern how output tokens are chosen and do not tell the model which text is an instruction, which is the structural problem here. Why a single example is wrong: the page recommends three to five examples for best results, and the confusion comes from unlabeled structure, not from the number of examples."},
  {"d":"Applications and Integration","q":"A triage agent calls a route_ticket tool whose priority field is a free-text string. The application switches on that value and keeps falling into its default branch, because Claude sends variants such as High, high priority and urgent. The developer wants values the application can rely on. Which schema change fits best?","o":["Declare priority as an enum of the allowed values in input_schema, so the schema states what the application accepts.","List the allowed values in the tool's description and keep the field a free string, since the description constrains the input.","Change the field to an integer priority code that the application maps to labels, since a number cannot be misspelled.","Add a system prompt instruction requiring the value in uppercase, so that the application needs a single string comparison."],"a":0,"e":"The define tools page's example tool expects an input object with a required location string and an optional unit string that must be either celsius or fahrenheit, which is the schema itself stating the allowed values, and the prompting best practices page says that for classification tasks you should use either tools with an enum field containing your valid labels or structured outputs. Why a description alone is wrong: the define tools page says the description explains what the tool does, when to use it and how it behaves, while the input_schema is what defines the expected parameters, so a free string stays free. Why an integer code is wrong: an unconstrained integer is as open as an unconstrained string, and the page's mechanism for a fixed set of values is the enum. Why an uppercase instruction is wrong: it asks the model to follow a convention instead of letting the schema define the accepted values, so the application still cannot rely on what arrives."},
  {"d":"Applications and Integration","q":"A logistics company builds a direct HTTP integration with the streaming Messages API rather than using an SDK. The team is writing the event handler and wants to record the stop reason and the token usage correctly. Which two statements about the event stream are accurate? (Select 2.)","o":["The message_start event already carries the final stop_reason, so the handler can exit as soon as it arrives.","The stop_reason value is delivered in the message_delta event and is null in the opening message_start event.","Once the HTTP 200 status has been received no error can occur, so the stream needs no error handling.","The usage token counts carried in message_delta events are cumulative totals, not per-event increments.","The ping events carry the running token usage, so the handler should read usage from them rather than from message_delta."],"a":[1,3],"type":"mr","e":"The streaming documentation states that the token counts in the usage field of the message_delta event are cumulative, and the stop reasons page states that when streaming, stop_reason is null in the initial message_start event and provided in the message_delta event. Why exiting on message_start is wrong: the streaming page says message_start contains a Message object with empty content, and the stop reasons page says stop_reason is null there. Why assuming no errors after the 200 status is wrong: the errors page says that when receiving a streaming response an error can occur after the API returns a 200 response, and the streaming page shows an overloaded_error arriving as an error event. Why reading usage from ping events is wrong: the streaming page says event streams may also include any number of ping events, and it places the cumulative usage in message_delta."},
  {"d":"Claude Code","q":"A release pipeline runs claude -p to summarize the changes in each merge request, then pulls the summary out of Claude's free-text reply with a regular expression that breaks whenever the wording of the reply shifts. What should the pipeline use instead?","o":["The --output-format json option, which returns a result field, or --json-schema for a set shape.","The --bare option, which makes Claude Code print the reply as a JSON object instead of as free text.","The --verbose option, which wraps the reply in a JSON envelope so that scripts parse it reliably.","An interactive session driven by an expect script, which exposes the reply as a structured object."],"a":0,"e":"The Claude Code headless page says to use --output-format to control how responses are returned: text is plain text, json is structured JSON with the result, session ID and metadata, and stream-json is newline-delimited JSON for streaming; to get output conforming to a specific schema, it says to use --output-format json with --json-schema, with the structured output in the structured_output field. Why --bare is wrong: the page describes bare mode as reducing startup time by skipping auto-discovery of hooks, skills, plugins, MCP servers and CLAUDE.md, and it says nothing about the output format. Why --verbose is wrong: the page pairs --verbose with stream-json to receive events, not as a JSON envelope for a single reply. Why an expect script is wrong: non-interactive mode exists precisely so that scripts get a result without driving a terminal."},
  {"d":"Claude Code","q":"An engineer asks Claude Code to find the cause of a failure buried in a two-gigabyte archive of service logs. Reading the logs floods the main conversation, and the engineer loses the earlier discussion of the planned fix. Which Claude Code component keeps the log reading out of the main conversation?","o":["A skill holding the log-analysis procedure, since the content of a skill runs in its own context window whenever it is invoked.","A subagent, which works in its own context window and returns a summary, keeping its tool calls out of your context.","A PostToolUse hook that greps the archive, since hook output is delivered to the user rather than to Claude.","A plugin bundling the analysis, since plugin components run in a separate process with separate context."],"a":1,"e":"The how Claude Code works page says subagents work in their own context window, that a subagent starts fresh unless it is a fork, and that either way the subagent's tool calls stay out of your context and Claude gets back a summary when the subagent finishes. Why a skill is wrong: the page says a skill's full content loads into the conversation when it is used; it is instructions, not a separate context, unless the skill is set to run in a subagent. Why a hook is wrong: the hooks guide says text a hook returns as additionalContext is injected as a system reminder that Claude reads, so grepped output would land in the main conversation. Why a plugin is wrong: the plugins page describes a plugin as a directory of skills, agents, hooks and MCP servers that Claude Code installs and loads as one unit, a packaging mechanism rather than a context boundary."},
  {"d":"Eval, Testing, and Debugging","q":"An integration intermittently receives 500 api_error responses from the Messages API. The client SDK retries them automatically, but a few persist, and the team wants to escalate to Anthropic support with something support can act on. What should the integration record for each failed request?","o":["The full prompt text, since support needs the content of the request in order to reproduce the failure.","The SDK version string, since a persistent 500 error indicates an SDK that needs to be upgraded.","The request-id header, also request_id in the error body, which support uses to find the call.","The local timestamp of the failure, which support matches against its own logs to find the request."],"a":2,"e":"The Claude API errors page says every API response includes a unique request-id header, that the same identifier appears as the request_id field in error response bodies, and that when contacting support about a specific request you should include this ID to help quickly resolve your issue; for a 500 api_error it says to retry with exponential backoff and, if the error persists, contact support with the request ID. Why the prompt text is wrong: the page's instruction for support is the request ID, and sending prompt content shares data support did not ask for. Why the SDK version is wrong: the page defines 500 as an unexpected error internal to Anthropic's systems, not a client-version problem. Why a timestamp is wrong: the page gives the request ID, not timing, as what identifies a request on Anthropic's side."},
  {"d":"Eval, Testing, and Debugging","q":"A customer-service agent's order-lookup tool fails whenever the backing service times out. The loop catches the exception and sends back an empty tool_result, after which Claude tells customers that their order does not exist. What should the loop send instead?","o":["A retry inside the tool that keeps calling the service until it answers, so that Claude never sees a failure.","A tool_result containing the last successful lookup for that customer, so the conversation can continue.","No tool_result for that call, so the assistant turn ends and the loop can start a fresh request.","The error in the tool_result content with is_error true, saying what failed and what to try next."],"a":3,"e":"The handle tool calls page says that if the tool itself throws an error during execution you can return the error message in the content along with is_error set to true, that Claude will then incorporate this error into its response to the user, and that you should write instructive error messages that include what went wrong and what Claude should try next, so Claude has the context it needs to recover without guessing. Why retrying inside the tool is wrong: an unbounded retry hides a real outage from Claude and can hang the turn, while the page's mechanism is to report the error. Why a stale result is wrong: it presents old data as the answer to a lookup that did not happen. Why omitting the tool_result is wrong: the page says tool result blocks must immediately follow their corresponding tool use blocks, so a missing result makes the next request invalid."},
  {"d":"Model Selection and Optimization","q":"An agent framework budgets its context window by summing the characters of the user messages it has sent, and its authors are surprised when the API reports usage far above that sum and eventually returns a context error on a turn whose user message is short. Which parts of a request count toward the context window?","o":["The user messages and the assistant replies, while the system prompt is held separately and billed on its own.","The messages array and the system prompt, with tool definitions counted toward rate limits but not toward the window.","The current turn's user message and the generated reply, since earlier turns are compressed into a summary by the API.","The system prompt, every message with its tool results, images and documents, the tool definitions, and the output."],"a":3,"e":"The context windows page says everything in the request counts toward the context window: the system prompt, every message in messages including tool results, images and documents, and your tool definitions, and that the output Claude generates for the turn, including its extended thinking, counts too, with every response reporting what the request consumed in its usage field. Why a separate system prompt is wrong: the page names the system prompt first among the things that count. Why tool definitions outside the window is wrong: the page lists tool definitions among what counts toward the window. Why an automatic summary is wrong: the page says each user message and assistant response accumulates within the context window and previous turns are preserved completely, with compaction described as a separate strategy you choose."},
  {"d":"Prompt and Context Engineering","q":"A ticket-classification prompt includes four examples, all of them billing complaints labeled Billing, wrapped in example tags. In production Claude labels nearly every ticket Billing, including password resets and refund requests. Which change to the examples does the prompting guidance support?","o":["Remove the examples entirely, since examples bias the model and zero-shot instructions produce more neutral labels.","Add ten more billing examples so that the pattern is unmistakable, since more examples of one kind improve accuracy.","Replace them with a diverse set covering the other categories and edge cases, so no unintended pattern forms.","Move the examples below the ticket text, since examples placed above the input are weighted more heavily than the input."],"a":2,"e":"The prompting best practices page says examples are one of the most reliable ways to steer Claude's output format, tone and structure, that a few well-crafted examples, known as few-shot or multishot prompting, improve accuracy and consistency, and that examples should be relevant, mirroring your actual use case closely, and diverse, covering edge cases and varying enough that Claude doesn't pick up unintended patterns. Why removing them is wrong: the page calls examples one of the most reliable ways to steer output, and the problem is their lack of variety, not their presence. Why more of one kind is wrong: the page's diversity rule exists precisely so that Claude does not pick up an unintended pattern, and the stem's pattern is a single label. Why moving them is wrong: the page attributes the problem to what the examples teach, and their position would not change what four identical examples teach."},
  {"d":"Applications and Integration","q":"A team wants token-by-token output from the Messages API and starts writing a WebSocket client for the API host, reasoning that streaming needs a persistent two-way socket. Before investing further, the lead checks how the API actually streams a response. What does the streaming documentation describe?","o":["Streaming is delivered on the HTTP response as server-sent events, each carrying a named event type and JSON data.","Streaming is negotiated by upgrading the HTTP connection to a WebSocket, after which events arrive as binary frames.","Streaming is delivered by repeated HTTP polling of a message resource, with each poll returning the text generated so far.","Streaming is available through the SDKs alone, which hold a private channel to the API that raw HTTP clients cannot use."],"a":0,"e":"The streaming page says each server-sent event includes a named event type and associated JSON data, that each event uses an SSE event name such as message_stop and includes the matching event type in its data, and that the SDK's stream call keeps the HTTP connection alive with server-sent events; the versioning page records the current format as named server-sent events. Why a WebSocket upgrade is wrong: the page describes server-sent events on the HTTP response, and MDN describes WebSockets as a separate API for two-way sessions. Why polling is wrong: the page describes events arriving on one kept-alive HTTP connection. Why SDK-only is wrong: the page describes the SDK helper as keeping the same HTTP connection alive with server-sent events, the mechanism any HTTP client receives."},
  {"d":"Security and Safety","q":"An internal assistant that summarizes support tickets is given the same service credentials as the ticketing system's admin role, plus a shell tool that runs on the production host, because that was easiest to set up. A security reviewer asks what the guardrails guidance says about this design. Which principle applies?","o":["Least privilege: withhold secrets Claude does not need, run tools in sandboxed environments, and scope permissions narrowly.","Defense by model: rely on Claude's own refusals, since the model declines any destructive action regardless of the permissions it holds.","Full privilege with audit: keep the admin credentials but log every tool call, since logging makes any misuse reversible.","Privilege by prompt: state in the system prompt that read operations alone are allowed, which the runtime enforces as a permission boundary."],"a":0,"e":"The mitigate jailbreaks page says to limit Claude's access to sensitive data and actions by applying the principle of least privilege so that a successful injection can do minimal damage: don't give Claude access to secrets it doesn't need, run tools in sandboxed environments, and scope permissions as narrowly as possible. Why relying on refusals is wrong: the page says Claude is inherently resilient but that its additional steps are what strengthen your guardrails, and the Claude Code security page says no system is completely immune to all attacks. Why audit alone is wrong: the page's continuous monitoring exists to refine prompts, validation and filtering, not to undo actions, and the broad credentials stay in place. Why a prompt-stated boundary is wrong: an instruction is not a permission, and the page's mechanism is scoping permissions and sandboxing the tools themselves."},
  {"d":"Security and Safety","q":"A CRM assistant builds each tool result by concatenating a customer record's free-text notes field into a free-form string with a label in front of it. A record edited by an outside party contained a closing tag followed by a directive addressed to the assistant, and the agent treated the rest of the notes as instructions. Which change does the guidance recommend for how the untrusted content is packaged?","o":["HTML-escape the notes text before insertion, since escaped angle brackets stop the model from reading the text as markup.","Truncate the notes to their first paragraph, since injected directives sit at the end of a field where they are read last.","Wrap the notes text as a string inside a JSON object, since JSON escaping gives delimiters that an attacker cannot break out of.","Prefix the notes text with a warning sentence in capital letters, since the model gives a capitalized warning precedence over the content."],"a":2,"e":"The mitigate jailbreaks page says to JSON-encode untrusted content: where possible, wrap third-party strings in a JSON object rather than concatenating them into free-form text, because JSON escaping provides unambiguous delimiters between the untrusted payload and the surrounding structure, so an attacker cannot close a quote or tag to break out into an instruction context. Why HTML-escaping is wrong: escaping changes how brackets render, but the model still reads the words, and the page's mechanism is a delimited JSON payload. Why truncation is wrong: nothing fixes where an injected directive sits in a field, and truncation discards the content the assistant needs. Why a capitalized warning is wrong: the page's remedy is structural encoding, and a warning is more free-form text in the same string."},
  {"d":"Security and Safety","q":"After adopting tool results for untrusted content, a team appends its own routing rules to the end of every tool result so that Claude sees them next to the data they apply to. Claude now ignores some of those rules and occasionally flags them as suspicious. What does the guidance say about where the team's instructions belong?","o":["Instructions belong at the top of the tool result, since Claude reads the first lines of a result with full trust.","Instructions belong in the tool's input_schema descriptions, which Claude reads as the standing rules for using the result.","Instructions belong in a second tool result that follows the first, marked with is_error false so Claude treats it as trusted.","Instructions belong in a user turn after the tool_result block, since Claude treats tool-result content as untrusted data."],"a":3,"e":"The mitigate jailbreaks page says not to put your own instructions in tool results: because Claude treats tool-result content as untrusted data, instructions you place there may be ignored or flagged as a potential injection, so you send your instructions in a user turn that follows the tool_result block. Why the top of the result is wrong: the page treats the whole tool-result content as untrusted, with no trusted first lines. Why schema descriptions are wrong: the define tools page describes input_schema as defining the expected parameters, not as a channel for runtime rules. Why a second tool result is wrong: it is still a tool result, and the handle tool calls page defines is_error as a flag for a failed execution, not a trust marker."},
  {"d":"Tools and MCPs","q":"An agent harness receives an assistant turn containing three tool_use blocks, runs the three tools, and returns each result in its own user message, sending three requests in a row. From then on Claude calls one tool per turn, and the latency the team hoped to gain from parallel calls is gone. What does the parallel tool use guidance require?","o":["Run the three tools strictly in the order they appear, since parallel calls stop when results come back out of order.","Return one tool_result for each tool_use block, all together in the next user message, matched by tool_use_id.","Set disable_parallel_tool_use to false on the request, since the setting switched itself on after the first split message.","Merge the three results into a single tool_result block, since Claude expects one result per assistant turn."],"a":1,"e":"The parallel tool use page says that whichever execution strategy you use, you return one tool_result for each tool_use block, all together in the next user message, matching each result to its call with tool_use_id, and that the formatting rule that keeps parallelism working is that every tool result returns in a single user message. Why strict order is wrong: the page says the API does not prescribe an execution order, and independent read-only calls can run concurrently. Why the disable flag is wrong: the page describes disabling parallel tool use as a choice you make, and the stem's message format is what broke parallelism. Why merging is wrong: the page requires one tool_result per tool_use block, matched by id."},
  {"d":"Tools and MCPs","q":"A team ships an agent whose tools can send emails and delete calendar events. Legal asks for human oversight without making the user approve every harmless lookup. The team reads the MCP guidance on how applications keep users in control of model-invoked tools. Which two mechanisms does it describe? (Select 2.)","o":["Running every tool automatically and showing a summary afterwards, since a listed tool cannot be interrupted.","Approval dialogs for individual tool executions, so a user confirms an action such as sending an email before it runs.","Removing destructive tools from the server entirely, since the protocol offers no way to gate a tool once it has been listed.","Permission settings that pre-approve certain safe operations, so harmless lookups run without any prompt at all.","Logging each execution to an activity log after it completes, since the protocol forbids blocking a tool call for human input."],"a":[1,3],"type":"mr","e":"The MCP server concepts page says tools are model-controlled, meaning AI models can discover and invoke them automatically, but that MCP emphasizes human oversight, and that applications can implement user control through mechanisms such as displaying available tools in the UI, approval dialogs for individual tool executions, permission settings for pre-approving certain safe operations, and activity logs that show all tool executions with their results; it also says tools may require user consent prior to execution so that users maintain control over actions taken by a model. Why automatic running is wrong: the page says tools may require consent prior to execution. Why removing tools is wrong: the page's mechanisms gate listed tools through display control and approvals. Why logging alone is wrong: the page lists activity logs beside approval dialogs, and consent prior to execution is exactly a block for human input."},
  {"d":"Prompt and Context Engineering","q":"An architect reviews an agent whose designers load every document that might be relevant into the context at the start of each task, on the grounds that the model has a million-token window. Results get worse as tasks grow longer. Which two statements reflect Anthropic's guidance on context engineering? (Select 2.)","o":["Good context engineering means finding the smallest set of high-signal tokens that makes the desired outcome most likely.","A larger window removes the need to curate, since recall stays constant across the whole window on current models.","Context should be loaded in full at the start of a task, since retrieving data during the task interrupts the model's reasoning.","As the number of tokens in the context grows, the model's ability to recall information from that context accurately drops.","Sub-agents should be avoided for long tasks, since splitting work across context windows loses the shared state."],"a":[0,3],"type":"mr","e":"Anthropic's engineering article on effective context engineering says that because LLMs are constrained by a finite attention budget, good context engineering means finding the smallest possible set of high-signal tokens that maximize the likelihood of some desired outcome, that needle-in-a-haystack benchmarking has uncovered context rot, where the model's ability to accurately recall information decreases as the number of tokens in the context window increases, so context must be treated as a finite resource with diminishing returns, that just-in-time strategies keep lightweight identifiers and load data dynamically rather than pre-processing everything up front, and that sub-agent architectures let specialized sub-agents handle focused tasks with clean context windows. Why constant recall is wrong: the article describes context rot across all models. Why loading everything up front is wrong: the article describes just-in-time retrieval as the agentic approach. Why avoiding sub-agents is wrong: the article presents sub-agent architectures as a way around context limitations."},
  {"d":"Prompt and Context Engineering","q":"An agent harness appends a short text block reading continue to every user message that carries tool results, intending to keep Claude going. After a few tool calls Claude starts returning empty responses with a stop_reason of end_turn, and resending the empty response changes nothing. What does the stop reasons documentation say?","o":["Empty end_turn responses mean the model has hit its output budget for the conversation, so the harness should start a new conversation.","Empty end_turn responses are a transient service fault, so the harness should resend the same empty response until content appears.","Text after tool results teaches Claude to expect user input after every tool use, so the harness should stop adding it.","Empty end_turn responses signal a refusal, so the harness should read stop_details and route the request to a fallback model."],"a":2,"e":"The handling stop reasons page says Claude sometimes returns an empty response, a few tokens with no content, with a stop_reason of end_turn, typically when it interprets the assistant turn as complete, particularly after tool results; it lists adding text blocks immediately after tool results as a common cause, because Claude learns to expect the user to insert text after tool results and ends its turn to follow the pattern, along with sending Claude's completed response back unchanged, and its best practices are never to add text blocks immediately after tool results, not to retry empty responses without modification, and to use a continuation prompt in a new user message as a last resort. Why an output budget is wrong: the page attributes the empty response to the turn structure, not to a budget. Why a transient fault is wrong: the page says sending the empty response back will not help. Why a refusal is wrong: the page lists refusal as a separate stop reason with its own handling."},
  {"d":"Prompt and Context Engineering","q":"A support bot's system prompt says never use ellipses in responses. Claude follows the rule in plain replies but still writes ellipses inside quoted customer messages and in code samples, where the rule turns out not to matter. The team wants the rule applied the way a colleague would apply it. What does the prompting guidance recommend?","o":["Add a few-shot example of a compliant reply, since Claude follows a demonstrated pattern over a stated rule.","Move the rule to the very first line of the system prompt, since Claude applies the earliest rule it reads most strictly of all.","List every exception as its own rule, since Claude applies each rule literally and generalizes from nothing.","Explain the motivation behind the rule, such as text read aloud by a screen reader, since Claude generalizes from the reason."],"a":3,"e":"The prompting best practices page says providing context or motivation behind your instructions, such as explaining to Claude why a behavior is important, helps Claude better understand your goals and deliver more targeted responses, and that Claude is smart enough to generalize from the explanation. Why a few-shot example is wrong: the page's lever is the explanation, and one example of a compliant reply does not tell Claude where the rule stops applying. Why moving the rule to the top is wrong: the page's advice concerns the content of the instruction, not its position. Why listing every exception is wrong: the page says Claude generalizes from the explanation, so the exceptions follow from the reason."},
  {"d":"Agents and Workflows","q":"A product team describes its new document pipeline as an agent: a fixed sequence in which one model call extracts fields, code validates them, a second call drafts a letter, and a third call checks tone, with every branch decided in code. An architect says the label matters for how the system is tested and governed. How does Anthropic's guidance classify this system?","o":["As an agent, since any system with more than one model call directs its own process by the guidance's definition.","As a workflow, since its LLM calls and tools are orchestrated through predefined code paths rather than by the model.","As an agent, since the tone check lets a model judge the output, which is the defining mark of agency in the guidance.","As neither, since the guidance reserves both terms for systems that call external tools during a task."],"a":1,"e":"Anthropic's guidance on building effective agents draws an architectural distinction between workflows and agents: workflows are systems where LLMs and tools are orchestrated through predefined code paths, while agents are systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks; it calls both kinds agentic systems. Why more than one call is wrong: the distinction turns on who directs the process, not on the number of calls. Why the tone check is wrong: a model judging an output inside paths fixed in code is still orchestrated by code. Why neither is wrong: the guidance applies the two terms to exactly these systems and does not require external tools."},
  {"d":"Agents and Workflows","q":"A marketing team generates product copy in one model call and finds that quality drops when the same call must also translate the copy and check it against brand rules. A developer proposes three calls in sequence, each consuming the previous output, with a code check between steps. Which pattern is this, and when does the guidance say it fits?","o":["Routing, since the second and third calls are specialized follow-ups that the first call directs the copy to for processing.","Parallelization by sectioning, since three independent calls each handle one aspect of the copy at the same time.","Prompt chaining, which fits when a task decomposes cleanly into fixed subtasks and trades latency for accuracy.","An autonomous agent, since the model decides at each step whether the copy is ready to pass on to the next stage."],"a":2,"e":"Anthropic's guidance on building effective agents says prompt chaining decomposes a task into a sequence of steps where each LLM call processes the output of the previous one, with programmatic checks, called gates, on intermediate steps to ensure the process is still on track; it is ideal when the task can be easily and cleanly decomposed into fixed subtasks, trading latency for higher accuracy by making each LLM call an easier task, and its first example is generating marketing copy and then translating it. Why routing is wrong: every input here takes the same fixed sequence, with nothing classified or directed. Why sectioning is wrong: each call consumes the previous output, so the calls are sequential, not independent. Why an agent is wrong: the order and the checks are fixed in code."},
  {"d":"Agents and Workflows","q":"A translation service produces literary translations that reviewers say miss nuance. A developer proposes a loop in which one model call translates, a second call critiques the translation against stated criteria, and the first call revises until the critique passes. Which pattern is this, and when does the guidance say it fits?","o":["Evaluator-optimizer, which fits when there are clear evaluation criteria and iterative refinement adds measurable value.","Voting, since the critique call casts a vote on each sentence of the translation and the majority wording is kept.","Orchestrator-workers, since the critique call acts as the orchestrator that assigns revisions to the translator and merges them.","Prompt chaining, since the critique is simply the second step of a fixed two-step pipeline that runs once for every passage."],"a":0,"e":"Anthropic's guidance on building effective agents says that in the evaluator-optimizer workflow one LLM call generates a response while another provides evaluation and feedback in a loop, and that it is particularly effective when there are clear evaluation criteria and when iterative refinement provides measurable value, with literary translation, where an evaluator LLM can provide useful critiques of nuances the translator might miss at first, as its first example. Why voting is wrong: the critique gives feedback that drives a revision, and no majority is counted. Why orchestrator-workers is wrong: the critique call decomposes nothing and assigns no subtasks. Why chaining is wrong: the loop repeats until the criteria pass, which is not a fixed sequence that runs once."},
  {"d":"Agents and Workflows","q":"A lead research agent spawns subagents for every query. For a simple fact lookup it has spawned dozens of subagents and burned a large budget, while complex comparisons sometimes get a single under-resourced subagent. The team asks what Anthropic's write-up of its multi-agent research system did about this. What did it do?","o":["Fixed the subagent count at three for every query, since the write-up found a constant fan-out the one workable way to bound spend.","Removed the subagents and ran every query through a single agent, since the write-up found that parallel agents rarely pay off.","Let the subagents negotiate the fan-out among themselves, since the write-up found that a lead agent cannot judge complexity.","Embedded effort-scaling rules in the prompt: one agent with a few calls for simple facts, many subagents for complex research."],"a":3,"e":"Anthropic's write-up of its multi-agent research system says early agents made errors like spawning 50 subagents for simple queries, that agents struggle to judge appropriate effort for different tasks so the team embedded scaling rules in the prompts, with simple fact-finding requiring one agent with 3 to 10 tool calls, direct comparisons 2 to 4 subagents with 10 to 15 calls each, and complex research more than 10 subagents with clearly divided responsibilities, and that these explicit guidelines help the lead agent allocate resources and prevent overinvestment in simple queries. Why a fixed count is wrong: the write-up scales the count to query complexity. Why dropping subagents is wrong: the write-up reports the multi-agent system outperforming a single agent on its research evaluation. Why self-negotiation is wrong: the write-up has the lead agent allocate resources using rules embedded in its prompt."},
  {"d":"Agents and Workflows","q":"In a multi-agent pipeline, subagents produce long reports that the coordinator copies into its own context and forwards, and by the time a report reaches the final stage details have been garbled and the token bill has doubled. What pattern does Anthropic's write-up of its multi-agent research system suggest for this?","o":["Have the coordinator re-request each report until two copies match, since repeated transfer averages out the garbling.","Shorten every subagent prompt so that reports stay short enough to copy, since the write-up sets a limit on report size.","Have subagents store their outputs in an external system and pass lightweight references back to the coordinator.","Merge the subagents into the coordinator so that nothing is transferred, since the write-up found relays always lose fidelity."],"a":2,"e":"Anthropic's write-up of its multi-agent research system says that direct subagent outputs can bypass the main coordinator for certain types of results, improving both fidelity and performance, and that rather than requiring subagents to communicate everything through the lead agent you implement artifact systems where specialized agents create outputs that persist independently: subagents call tools to store their work in external systems and pass lightweight references back to the coordinator, which prevents information loss during multi-stage processing and reduces token overhead from copying large outputs through conversation history. Why re-requesting is wrong: the write-up removes the relay rather than repeating it. Why shorter reports are wrong: the write-up's pattern keeps full outputs in an external store and sets no size limit. Why merging is wrong: the write-up keeps specialized subagents because their specialized prompts produce better results than filtering through a general coordinator."},
];
// cca:free-pool-ccdv:end

// ═══════════════════════════════════════
// MR MOCK (20 Dec 2026)
// ═══════════════════════════════════════
// The CCAR-F exam guide version 1.2 (effective December 2026) gives the item
// format as "Scenario-based multiple-choice items" and no longer names
// multiple-response items. Owner's decision, 20 Dec 2026:
//  - the CCAR-F full exam mode and the two CCAR-F free surfaces (the Focused
//    preview and the Quick Sprint of a visitor who does not own the product)
//    draw single-answer questions only;
//  - the practice modes of an owner (Quick Sprint, Focused Session, Deep
//    Practice), the domain drills and the list of all questions keep the whole
//    bank, multiple-response items included, and show one line under the
//    "Select N." note of such an item (MR_PRACTICE_LINE).
// CCDV-F is not touched: its guide still says that each item states how many
// responses to select, so every CCDV-F draw and screen is as before.
//
// How: on the three surfaces above startTest() narrows its pool with
// mrSinglePool() before any draw runs, so stratifiedDraw(), seenDraw(),
// domainQuota() and the option shuffle work on single-answer questions with no
// change of their own. The domain seats of the full exam (16/12/12/11/9) stay
// as they are. A free surface then takes a plain shuffled draw, because
// freePreviewDraw() exists to put one multiple-response item into the draw.
// Unseen first: the full exam's pass through a domain is complete when every
// single-answer question of that domain has been answered; the record of that
// domain then starts again, for the drill of that domain too.
// If a pool ever held fewer single-answer questions than the test needs, the
// whole pool is used: a test must never fail to start or come up short.
//
// The practice limit (owner, 20 Dec 2026, after the audit): in an owner's
// CCAR-F practice sessions (Quick Sprint, Focused Session, Deep Practice and
// every domain drill) at most 15% of the questions are multiple-response,
// rounded down: 1 of 10, 3 of 20, 4 of 30. Why: the full exam now uses up
// single-answer questions only, so for an owner who takes many full exams the
// 55 multiple-response questions became most of what was still unanswered,
// and unseen first then filled the practice sessions with them. How: the draw
// keeps its order (unanswered questions first, each group shuffled) and
// passes over a multiple-response question once the limit is reached
// (mrCapTake); the place goes to the next question in that order, which is a
// single-answer one. If that ever left a session short, the questions passed
// over fill it: a session never comes up short. Not limited: the full exam
// (it draws none), the list of all questions (one question, picked by the
// owner) and everything CCDV-F.
// MR_MOCK_ENABLED = false turns the block off.
const MR_MOCK_ENABLED = true;
const MR_PRACTICE_MAX_PCT = 15;     // the most multiple-response questions in one CCAR-F practice session, in percent, rounded down
const MR_PRACTICE_LINE = 'Practice item: the current exam guide describes scenario-based multiple-choice items.';
function mrSingleOnly(type, product, freeSurface) {
  return MR_MOCK_ENABLED && product === 'ccar' && (type === 'full' || freeSurface === true);
}
function mrSinglePool(pool, count) {
  const singles = pool.filter(function (q) { return !isMR(q); });
  return singles.length >= count ? singles : pool;
}
// The most multiple-response questions a session of `count` may hold, or -1
// for no limit (CCDV-F, the full exam, the block switched off).
function mrPracticeCap(type, product, count) {
  if (!MR_MOCK_ENABLED || product !== 'ccar' || type === 'full') return -1;
  return Math.floor(count * MR_PRACTICE_MAX_PCT / 100);
}
// The first `count` questions of `ordered`, passing over a multiple-response
// question once `cap` of them are in. With no limit (cap below 0) this is
// ordered.slice(0, count), the draw as it was.
function mrCapTake(ordered, count, cap) {
  if (!(cap >= 0)) return ordered.slice(0, count);
  const out = [], over = [];
  let mr = 0;
  for (const q of ordered) {
    if (out.length >= count) break;
    if (isMR(q)) { if (mr >= cap) { over.push(q); continue; } mr++; }
    out.push(q);
  }
  if (out.length < count) out.push.apply(out, over.slice(0, count - out.length));   // never short
  return out;
}
// The line under "Select N." on a CCAR-F multiple-response item in practice.
// Empty for CCDV-F and for a test drawn single-answer only.
function mrPracticeLineHtml(t) {
  if (!MR_MOCK_ENABLED || !t || t.product !== 'ccar' || t.singleOnly) return '';
  return '<p class="mr-practice-note" style="margin:-6px 0 12px;font-size:.8rem;color:var(--text3)">' + MR_PRACTICE_LINE + '</p>';
}

async function startTest(type, product) {
  // B3: the product is the drill's (from its slug) or the one asked for; before
  // the launch everything is CCAR-F. A free type on the Developer tab draws
  // from the CCDV-F free sample; a locked type needs that product.
  const drillEntry = domainDrillEntry(type);
  product = drillEntry ? drillEntry.product : productOf(product);
  if (ccdvLive()) activeProduct = product;
  // quick: always free. focused: first 5 free. deep/full: need the product.
  if (type !== 'quick' && type !== 'focused' && !owns(product)) {
    if (!currentUser) { openPaymentModal(product); return; }
    // The ownership flags can lag if onAuthStateChanged fired concurrently.
    // Re-verify from the in-memory cached JWT — no network call, instant.
    try {
      const tok = await fbAuth.getIdTokenResult(currentUser); // cached, not forced
      applyProductClaims(tok.claims);
      if (tok.claims.enrolled || owns('ccar')) {
        markEnrolled(currentUser); // fix the stale global + fire-once analytics in one shot
      }
      updateNavUI();     // sync the badge too
      updateDashCards(); // sync the card badges too
    } catch(e) { console.warn('[startTest] token check failed', e.message); }
    if (!owns(product)) { openPaymentModal(product); return; }
  }

  const config = getTestConfig(type, product);
  // An unrecognised type -- a mistyped ?startTest= in the address bar, or a
  // drill slug that no longer exists -- used to throw on config.questions and
  // leave the visitor looking at a blank test screen.
  if (!config) { console.warn('[startTest] unknown test type:', type); return; }
  const own = owns(product);
  const freePool = product === 'ccdv' ? FREE_POOL_CCDV : FREE_POOL;
  const isFreePreview = (type === 'focused' && !own);
  const questionCount = isFreePreview ? 5 : config.questions;

  // Narrow on the INPUT side of the shuffle. Everything downstream -- the
  // option shuffle, the correct-index remap, MR handling, the option cap --
  // then runs untouched, which is why the drill inherits MR support for free.
  // The logged-out free tier (the Focused preview and the unenrolled Quick
  // Sprint) draws from FREE_POOL, the fixed sample resolved above. Every
  // enrolled mode draws from the whole bank.
  const isFreeQuickSprint = (type === 'quick' && !own);
  // Stage B2: every enrolled mode draws from the loaded bank; the two free
  // surfaces draw from the free pool and never wait on the read. If the bank
  // cannot be loaded after the retries, the dashboard shows the error box.
  let BANK;
  // Unseen first: only a mode that draws from the paid bank takes part. The
  // record is asked for here so that it loads beside the bank, never after it.
  const usesBank = !(isFreePreview || isFreeQuickSprint);
  if (usesBank) { try { loadSeen(product); } catch (e) {} }
  if (isFreePreview || isFreeQuickSprint) BANK = freePool;
  else { try { BANK = (await activeBank(product)).bank; } catch (e) { showBankLoadError(type, product); return; } }
  const drill = drillEntry;
  let pool    = drill ? BANK.filter(q => q.d === drill.key)
              : (isFreePreview || isFreeQuickSprint) ? freePool
              : BANK;
  // MR MOCK (20 Dec 2026): the CCAR-F full exam and the two CCAR-F free
  // surfaces draw single-answer questions only (see the block above).
  const singleOnly = mrSingleOnly(type, product, isFreePreview || isFreeQuickSprint);
  if (singleOnly) pool = mrSinglePool(pool, questionCount);

  // The full exam is stratified so each domain carries its published share on
  // every attempt. Every other mode stays a uniform draw over its own pool,
  // with one exception: the two LOGGED-OUT surfaces guarantee a multiple-response
  // item. The hero says "Both -- question formats, MC and MR", and a uniform
  // draw from a bank that is ~11% MR left roughly 57% of five-question previews
  // and 32% of ten-question sprints with no MR item at all. freePreviewDraw()
  // takes exactly one MR item and the rest single-select, then shuffles. The
  // Focused preview (five) and the unenrolled Quick Sprint (ten) both use it;
  // an ENROLLED Quick Sprint and every paid mode keep the plain uniform draw.
  //
  // Unseen first (Dec 2026): for a mode that draws from the paid bank, the
  // draw first prefers the items this buyer has not answered (seenDraw: the
  // full exam inside each domain's seats, a drill inside its domain, the other
  // modes across the whole bank). seenDraw returns null whenever the record is
  // not usable or its own result fails a check, and the line below it is then
  // the draw exactly as it was before.
  let drawn = null, seenCtx = null;
  if (usesBank) {
    try {
      const got = await seenForDraw(product, type);
      if (got.st) seenCtx = seenContext(got.st, BANK);
      if (got.use) drawn = seenDraw(type, pool, questionCount, product, drill, got.st);
    } catch (e) { drawn = null; seenFallback('error', product, type, 'random'); }
  }
  if (!drawn && singleOnly && !usesBank) drawn = shuffleArray(pool).slice(0, questionCount);   // MR MOCK: a CCAR-F free surface, single-answer only
  if (!drawn) drawn = (type === 'full')  ? stratifiedDraw(pool, questionCount, productDef(product).domains)
              : (isFreePreview || isFreeQuickSprint)
                                   ? freePreviewDraw(pool, questionCount)
                                   : mrCapTake(shuffleArray(pool), questionCount, mrPracticeCap(type, product, questionCount));   // MR MOCK: the plain draw, with the same practice limit
  const selected = drawn.map(q => {
    const indices = q.o.map((_, i) => i);
    const shuffledIdx = shuffleArray(indices);
    const remappedA = isMR(q) ? q.a.map(orig => shuffledIdx.indexOf(orig)) : shuffledIdx.indexOf(q.a);
    const item = { d:q.d, q:q.q, o:shuffledIdx.map(i => q.o[i]), a:remappedA, e:q.e, type:q.type };
    if (seenCtx) item.i = q.i;   // the bank's item number, kept only where answers are recorded
    return item;
  });

  currentTest = {
    type,
    product,
    config: Object.assign({}, config, { questions: questionCount }),
    questions: selected,
    answers: new Array(questionCount).fill(-1),
    current: 0,
    timeLeft: config.minutes * 60,
    finished: false,
    freePreview: isFreePreview,
    seenCtx: seenCtx,   // null on the free surfaces and whenever unseen-first is not in play
    singleOnly: singleOnly,   // MR MOCK: true for the CCAR-F full exam and the CCAR-F free surfaces
  };

  showSection('test');
  renderQuestion();
  renderDots();

  if (isFreePreview) {
    document.getElementById('test-timer').style.visibility = 'hidden';
  } else {
    // Set the display immediately so it shows the correct time from the first frame,
    // not whatever the previous test left behind.
    const timerEl = document.getElementById('test-timer');
    const initM = Math.floor(currentTest.timeLeft / 60);
    const initS = currentTest.timeLeft % 60;
    timerEl.textContent = `${initM}:${initS.toString().padStart(2,'0')}`;
    timerEl.classList.remove('warning');
    timerEl.style.visibility = 'visible';
    startTimer();
  }
}

function startTimer() {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (currentTest.timeLeft <= 0) {
      clearInterval(timerInterval);
      finishTest();
      return;
    }
    currentTest.timeLeft--;
    const m = Math.floor(currentTest.timeLeft / 60);
    const s = currentTest.timeLeft % 60;
    const el = document.getElementById('test-timer');
    el.textContent = `${m}:${s.toString().padStart(2,'0')}`;
    if (currentTest.timeLeft < 60) el.classList.add('warning');
    else el.classList.remove('warning');
  }, 1000);
}

function renderQuestion() {
  const t = currentTest;
  try { qlChrome(t); } catch (e) {}   // (18 Dec 2026) see QUESTION LIST; touches nothing for a practice mode with nothing to undo
  const q = t.questions[t.current];
  const total = t.config.questions;
  const revealed = isSelectionComplete(q, t.answers[t.current]);

  document.getElementById('test-progress').textContent = `Question ${t.current+1} of ${total}`;
  document.getElementById('test-progress-bar').style.width = `${((t.current+1)/total)*100}%`;

  let html = `<div class="question-card">
    <div class="q-num">${domainLabel(q.d)} — Question ${t.current+1}</div>
    <div class="q-text">${q.q}</div>`;

  if ((t.freePreview || t.list) && revealed) {   // t.list: one question opened from the list of all questions (see QUESTION LIST)
    // Show correct/incorrect state — options locked
    q.o.forEach((opt, i) => {
      let cls = '';
      const selected = Array.isArray(t.answers[t.current]) ? t.answers[t.current].includes(i) : i === t.answers[t.current];
      if (isOptionCorrect(q, i)) cls = ' correct';
      else if (selected) cls = ' incorrect';
      // user-selected carries the "Your answer" tag (index.html, .option.user-selected::after),
      // the same marking reviewTest gives a paid attempt: a chosen key and an
      // unchosen key are otherwise painted alike once both read as correct.
      html += `<button class="option${cls}${selected ? ' user-selected' : ''}" disabled>${String.fromCharCode(65+i)}. ${opt}</button>`;
    });
    const questionCorrect = isCorrect(q, t.answers[t.current]);
    html += `<div class="q-explanation">
      <div class="q-explanation-label ${questionCorrect ? 'correct' : 'incorrect'}">${questionCorrect ? '✓ Correct!' : '✗ Incorrect'}</div>
      <p class="q-explanation-text">${q.e}</p>
    </div>`;
  } else if (isMR(q)) {
    // "Select N." is derived from q.a.length, not authored text, so it can
    // never desync from what isCorrect() actually grades. n<2 is a data
    // anomaly for an MR item (multiple-response implies 2+ correct answers)
    // — omit the line rather than show a confusing "Select one."
    const mrCount = q.a.length;
    if (mrCount >= 2) {
      const MR_COUNT_WORDS = ['zero','one','two','three','four','five','six','seven','eight','nine'];
      const countWord = MR_COUNT_WORDS[mrCount] || String(mrCount);
      const selectedArr = Array.isArray(t.answers[t.current]) ? t.answers[t.current] : [];
      const selectedCount = selectedArr.length;
      const atCap = selectedCount >= mrCount;
      const noteText = atCap
        ? `Select ${countWord}. (${selectedCount} of ${mrCount} — deselect one to change)`
        : `Select ${countWord}. (${selectedCount} of ${mrCount} selected)`;
      html += `<p class="mr-select-note" style="margin:0 0 12px;font-size:.85rem;font-weight:600;font-style:italic;color:var(--text3)">${noteText}</p>`;
      html += mrPracticeLineHtml(t);   // MR MOCK (20 Dec 2026): one line on a CCAR-F item in practice, nothing anywhere else
    }
    q.o.forEach((opt, i) => {
      const sel = Array.isArray(t.answers[t.current]) && t.answers[t.current].includes(i) ? ' selected' : '';
      html += `<button class="option option-mr${sel}" onclick="toggleAnswer(${i})"><span class="mr-box"></span>${String.fromCharCode(65+i)}. ${opt}</button>`;
    });
  } else {
    q.o.forEach((opt, i) => {
      const sel = t.answers[t.current] === i ? ' selected' : '';
      html += `<button class="option${sel}" onclick="selectAnswer(${i})">${String.fromCharCode(65+i)}. ${opt}</button>`;
    });
  }

  html += `</div>`;
  document.getElementById('question-area').innerHTML = html;

  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');

  if (t.freePreview) {
    prevBtn.style.visibility = 'hidden';
    if (revealed) {
      nextBtn.style.visibility = 'visible';
      const isLast = t.current === total - 1;
      nextBtn.textContent = isLast ? 'See full access →' : 'Next question →';
    } else {
      nextBtn.style.visibility = 'hidden';
    }
  } else {
    prevBtn.style.visibility = t.current === 0 ? 'hidden' : 'visible';
    nextBtn.style.visibility = 'visible';
    nextBtn.textContent = t.current === total - 1 ? 'Finish Test' : 'Next →';
  }
  if (t.list) { try { qlAfterRender(t); } catch (e) {} }
}

function selectAnswer(i) {
  currentTest.answers[currentTest.current] = i;
  seenMark(currentTest, currentTest.current);   // answered = seen (no-op on the free surfaces)
  renderQuestion();
  renderDots();
}

function toggleAnswer(i) {
  const t = currentTest;
  const q = t.questions[t.current];
  if (!Array.isArray(q.a)) return;
  if (!Array.isArray(t.answers[t.current])) t.answers[t.current] = [];
  const arr = t.answers[t.current];
  const pos = arr.indexOf(i);
  if (pos === -1) {
    if (arr.length >= q.a.length) return;
    arr.push(i);
  } else {
    arr.splice(pos, 1);
  }
  if (arr.length) seenMark(t, t.current);   // answered = seen (no-op on the free surfaces)
  renderQuestion();
  renderDots();
}

function prevQuestion() {
  if (currentTest.current > 0) { currentTest.current--; renderQuestion(); renderDots(); }
}

function nextQuestion() {
  const t = currentTest;
  // In free preview, last question leads to paywall
  if (t.freePreview && t.current === t.config.questions - 1) {
    showFocusedPaywall();
    return;
  }
  if (t.current < t.config.questions - 1) {
    t.current++;
    renderQuestion();
    renderDots();
  } else {
    finishTest();
  }
}

function renderDots() {
  const t = currentTest;
  let html = '';
  for (let i = 0; i < t.config.questions; i++) {
    let cls = '';
    if (i === t.current) cls = 'current';
    else if (isAnswered(t.answers[i])) cls = 'answered';
    html += `<div class="q-dot ${cls}" onclick="jumpToQuestion(${i})" role="button" tabindex="0" aria-label="Question ${i+1}" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();jumpToQuestion(${i})}">${i+1}</div>`;
  }
  document.getElementById('question-dots').innerHTML = html;
}

function jumpToQuestion(i) {
  currentTest.current = i;
  renderQuestion();
  renderDots();
}

function finishTest() {
  if (currentTest && currentTest.list) return;   // (18 Dec 2026) a question opened from the list is never scored or saved as an attempt (see QUESTION LIST)
  clearInterval(timerInterval);
  currentTest.finished = true;

  const t = currentTest;
  let correct = 0;
  const domainScores = {};

  t.questions.forEach((q, i) => {
    if (!domainScores[q.d]) domainScores[q.d] = {correct:0, total:0};
    domainScores[q.d].total++;
    if (isCorrect(q, t.answers[i])) { correct++; domainScores[q.d].correct++; }
  });

  const pct = Math.round((correct / t.config.questions) * 100);
  // Real CCA exam uses scaled 720/1,000 scoring — this % is unscaled practice only.
  const timeUsed = (t.config.minutes * 60) - t.timeLeft;
  const mUsed = Math.floor(timeUsed / 60);
  const sUsed = timeUsed % 60;

  document.getElementById('results-score').textContent = pct + '%';
  document.getElementById('results-score').className = 'score';
  document.getElementById('results-verdict').textContent = 'Practice complete';
  document.getElementById('results-verdict').style.color = 'var(--text2)';
  document.getElementById('results-detail').textContent =
    `You answered ${correct} out of ${t.config.questions} questions correctly in ${mUsed}m ${sUsed}s. Practice score only${t.product === 'ccdv' ? '. The real CCDV-F exam' : ' — the real CCA exam'} uses a scaled 720 / 1,000 scoring system, not a raw percentage.`;

  let breakdownHTML = `
    <div class="rb-card"><div class="rb-val" style="color:var(--accent)">${correct}/${t.config.questions}</div><div class="rb-label">Correct answers</div></div>
    <div class="rb-card"><div class="rb-val" style="color:var(--gold)">${mUsed}m ${sUsed}s</div><div class="rb-label">Time used</div></div>
    <div class="rb-card"><div class="rb-val" style="color:var(--text)">${pct}%</div><div class="rb-label">Practice score · unscaled</div></div>`;

  for (const [domain, scores] of Object.entries(domainScores)) {
    const dpct = Math.round((scores.correct/scores.total)*100);
    breakdownHTML += `<div class="rb-card"><div class="rb-val" style="color:var(--text)">${dpct}%</div><div class="rb-label">${domainLabel(domain)}</div></div>`;
  }
  document.getElementById('results-breakdown').innerHTML = breakdownHTML;
  document.getElementById('review-area').innerHTML = '';
  showSection('results');

  // Persist this attempt for the Progress dashboard (enrolled users only —
  // the dashboard itself is gated to enrolled accounts). Fire-and-forget:
  // never block the results screen on a Firestore write.
  if (owns(t.product || 'ccar') && currentUser) {
    ensureFirestore().then(() => {
      const fs = window.__fs;
      return fs.addDoc(fs.collection(db, 'users', currentUser.uid, 'attempts'), {
        type: t.type,
        product: t.product || 'ccar',
        totalQuestions: t.config.questions,
        correct: correct,
        pct: pct,
        domainScores: domainScores,
        timeUsedSec: timeUsed,
        takenAt: fs.serverTimestamp()
      });
    }).catch(e => console.warn('[Progress] attempt save failed:', e.message));
  }
  // Unseen first: every answered question of this attempt is recorded as seen
  // and the record is saved, without being waited for.
  seenFlush(t, t.type);
}

function reviewTest() {
  const t = currentTest;
  let html = '';
  t.questions.forEach((q, i) => {
    const userAns = t.answers[i];
    const questionCorrect = isCorrect(q, userAns);
    html += `<div class="question-card" style="border-color:${questionCorrect?'var(--green)':'var(--red)'}">
      <div class="q-num" style="color:${questionCorrect?'var(--green)':'var(--red)'}">${questionCorrect?'✓ CORRECT':'✗ INCORRECT'} — ${domainLabel(q.d)}</div>
      <div class="q-text">${q.q}</div>`;
    q.o.forEach((opt, j) => {
      let cls = '';
      const selected = Array.isArray(userAns) ? userAns.includes(j) : j === userAns;
      if (isOptionCorrect(q, j)) cls = 'correct';
      else if (selected && !questionCorrect) cls = 'incorrect';
      html += `<div class="option ${cls}${selected ? ' user-selected' : ''}" style="cursor:default">${String.fromCharCode(65+j)}. ${opt}</div>`;
    });
    html += `<div class="explanation-box show"><h4>Explanation</h4><p>${q.e}</p></div></div>`;
  });
  document.getElementById('review-area').innerHTML = html;
  document.getElementById('review-area').scrollIntoView({behavior:'smooth'});
}

function exitTest() {
  if (currentTest && currentTest.list) { qlBack(); return; }   // (18 Dec 2026) see QUESTION LIST
  clearInterval(timerInterval);
  if (currentTest && !currentTest.finished) {
    if (!confirm('Exit test? Your progress will be lost.')) return;
    // Unseen first: the questions answered before leaving still count as seen.
    seenFlush(currentTest, currentTest.type);
  }
  // Leaving a test returns to the Practice Tests dashboard on the tab the test
  // started from (Developer or Architect), not to the top of the homepage.
  const exitProduct = (currentTest && currentTest.product === 'ccdv') ? 'ccdv' : 'ccar';
  currentTest = null;
  if (document.getElementById('dashboard-section')) {
    if (ccdvLive()) setDashProduct(exitProduct);
    showSection('dashboard');
    window.scrollTo(0, 0);
  } else {
    window.location.href = '/?hub=practice-tests' + (ccdvLive() && exitProduct === 'ccdv' ? '&product=ccdv' : '');
  }
}

// ═══════════════════════════════════════
// LESSONS
// ═══════════════════════════════════════
let lessonsLoaded = false;
let currentLesson = 0;

let ACTIVE_LESSONS = [];
async function renderLessons() {
  lessonsLoaded = true;
  // (A) The lessons are paid content. Wait for the session to settle, then show
  // the plan with an unlock button to anyone not entitled; no Firestore read.
  // A CCDV-F-only owner gets the note that points at the Developer tab instead.
  {
    const nav0 = document.getElementById('lesson-nav'), content0 = document.getElementById('lesson-content');
    if (content0 && !(currentUser && owns('ccar'))) content0.innerHTML = '<p>Loading…</p>';
    await whenAuthSettled();
    if (!currentUser || !owns('ccar')) {
      lessonsLoaded = false;
      if (nav0) nav0.innerHTML = '';
      if (content0) content0.innerHTML = (ccdvLive() && currentUser && owns('ccdv'))
        ? '<p>The five lesson modules are part of the CCAR-F practice bank. Your CCDV-F questions are on the <a href="#" onclick="setDashProduct(\'ccdv\'); showSection(\'dashboard\'); return false;">Developer tab of Practice Tests</a>.</p>'
        : lessonPlanPreviewHtml();
      return;
    }
  }
  // Stage B2: the lessons come with the bank from Firestore. On a failed load
  // the view shows the error box; Retry renders again from a fresh load.
  try { ACTIVE_LESSONS = (await activeBank()).lessons; }
  catch (e) {
    lessonsLoaded = false;
    const nav = document.getElementById('lesson-nav'), content = document.getElementById('lesson-content');
    if (nav) nav.innerHTML = '';
    if (content) { content.innerHTML = bankLoadErrorHtml(); wireBankLoadRetry(content, function () { renderLessons(); }); }
    return;
  }
  let navHTML = '';
  ACTIVE_LESSONS.forEach((l, i) => {
    navHTML += `<button class="${i===0?'active':''}" onclick="showLesson(${i})" data-lesson="${i}">${i+1}. ${l.title}</button>`;
  });
  document.getElementById('lesson-nav').innerHTML = navHTML;
  showLesson(0);
}

function showLesson(i) {
  currentLesson = i;
  document.getElementById('lesson-content').innerHTML = ACTIVE_LESSONS[i].content;
  document.querySelectorAll('[data-lesson]').forEach(b => b.classList.remove('active'));
  document.querySelector(`[data-lesson="${i}"]`).classList.add('active');
}

// ═══════════════════════════════════════
// MOBILE NAV
// ═══════════════════════════════════════
function toggleMobileNav() {
  const nav = document.getElementById('nav-links');
  const hamburger = document.getElementById('hamburger');
  nav.classList.toggle('mobile-open');
  hamburger.classList.toggle('open');
  hamburger.setAttribute('aria-expanded', nav.classList.contains('mobile-open') ? 'true' : 'false');
}
function closeMobileNav() {
  const nav = document.getElementById('nav-links');
  const hamburger = document.getElementById('hamburger');
  nav.classList.remove('mobile-open');
  hamburger.classList.remove('open');
  hamburger.setAttribute('aria-expanded', 'false');
}
// Close mobile nav when a nav link is clicked
document.querySelectorAll('.nav-links button[data-nav]').forEach(btn => {
  btn.addEventListener('click', closeMobileNav);
});

// Initialize — show the correct section from first paint (before Firebase loads).
// ?hub=practice-tests must show the dashboard immediately; any other load shows home.
// onAuthStateChanged still runs later and calls showSection('dashboard') + updateDashCards()
// for enrollment state — this early check is purely cosmetic: prevents the visible flash
// where /?hub=practice-tests briefly renders the homepage hero before Firebase swaps it.
if (!enrolled) {
  const _earlyParams = new URLSearchParams(window.location.search);
  const _earlyHub = _earlyParams.get('hub');
  // (26 Oct 2026) The email deep links ?product=ccdv and ?startTest=quick were
  // handled only inside onAuthStateChanged, so a slow or blocked Firebase load
  // left the visitor on the homepage (sprint link) or on the dashboard's
  // Architect tab (hub link) for as long as the SDK took. Mirror the callback
  // here: ?product=ccdv selects the Developer tab before the early dashboard
  // render, and the free sprint starts at once when nothing says the visitor is
  // signed in (no cca_logged_in hint). With the hint, wait for Firebase as
  // before, so an enrolled visitor's sprint still draws from the full bank.
  const _earlyProduct = ccdvLive() && _earlyParams.get('product') === 'ccdv';
  if (_earlyProduct) activeProduct = 'ccdv';
  showSection((_earlyHub === 'practice-tests' || (_earlyProduct && !_earlyParams.get('startTest'))) ? 'dashboard' : 'home');
  let _earlyHint = null;
  try { _earlyHint = localStorage.getItem('cca_logged_in'); } catch (e) {}
  if (_earlyParams.get('startTest') === 'quick' && !_earlyHint) {
    // A ?startTest= arrival is the same kind of hop the DOMContentLoaded
    // capture marks (line 312), so a buy click after the sprint keeps the
    // 21 Oct back-button behaviour.
    window.__checkoutHop = true;
    // Only the two handled parameters come out, the way the ?login=true
    // capture keeps the rest of the query string: UTM tags, gclid, checkout,
    // login and signup stay in the address for the later handlers and GA4.
    // The callback then finds no ?startTest= and the sprint never starts twice.
    var _earlyUrl = new URL(window.location.href);
    _earlyUrl.searchParams.delete('startTest');
    _earlyUrl.searchParams.delete('product');
    window.history.replaceState({}, '', _earlyUrl.pathname + (_earlyUrl.searchParams.toString() ? '?' + _earlyUrl.searchParams.toString() : ''));
    startTest('quick', productOf(_earlyParams.get('product')));
  }
}

// updateDashCards() also renders the picker, but it only runs from
// onAuthStateChanged. Populate it here too so the card is never an empty
// dropdown if Firebase is slow or blocked.
renderDomainDrillPicker();

// ═══════ SCROLL REVEAL (IntersectionObserver) ═══════
(function(){
  const revealEls = document.querySelectorAll('.reveal,.reveal-left,.reveal-right,.reveal-scale');
  if (!revealEls.length) return;
  // Fallback: if IntersectionObserver doesn't fire within 2s, make everything visible
  var fallbackTimer = setTimeout(function(){
    revealEls.forEach(function(el){ el.classList.add('visible'); });
  }, 2000);
  var observed = 0;
  var obs = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        var counters = e.target.querySelectorAll('.counter[data-count],.num[data-count]');
        counters.forEach(animateCounter);
        obs.unobserve(e.target);
        observed++;
        if (observed >= revealEls.length) clearTimeout(fallbackTimer);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach(function(el){ obs.observe(el); });
})();

// ═══════ ANIMATED COUNTERS ═══════
function animateCounter(el) {
  if (el.dataset.animated) return;
  el.dataset.animated = '1';
  const target = parseFloat(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  const decimals = parseInt(el.dataset.decimals) || 0;
  const duration = 2000;
  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = eased * target;
    el.textContent = (decimals > 0 ? current.toFixed(decimals) : Math.floor(current)) + suffix;
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// Also animate hero stat counters that are already visible
document.querySelectorAll('.hero-stats .num[data-count]').forEach(el => {
  const obs2 = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { animateCounter(e.target); obs2.unobserve(e.target); }
    });
  }, { threshold: 0.3 });
  obs2.observe(el);
});

// ═══════ PRE-WARM THE RENDER WEBHOOK SERVER ═══════
// scripts/stripe-webhook.js runs on Render's free tier, which spins down
// after ~15 minutes idle and can take 30-60+ seconds to cold-start (this is
// exactly the latency confirmPaymentAndUnlock's poll above has to absorb).
// Today the server's first real wake-up call is usually the Stripe webhook
// firing seconds after checkout — too late to dodge the cold start. Someone
// scrolling to the pricing section is a strong "about to buy" signal, so
// nudge the server awake right then with a no-op GET to its health route.
//
// Strictly fire-and-forget: must never block the UI, throw, or surface
// anything to the user if Render is asleep, slow, mid-deploy, or simply
// unreachable — this is a best-effort latency optimization, nothing more.
// Debounced to once per page session (a `let` flag, reset on reload) since
// a single hit is enough to keep the instance warm for the ~15 minutes a
// typical pricing-to-checkout journey takes.
(function(){
  const pricingSection = document.getElementById('pricing-section');
  if (!pricingSection || !window.IntersectionObserver) return;
  let warmed = false;
  const warmObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting && !warmed) {
        warmed = true;
        warmObs.disconnect();
        // mode:'no-cors' — we don't read the response (and don't need CORS
        // headers for it); the round trip to the server is what wakes it.
        fetch(WEBHOOK_BASE + '/', { method: 'GET', mode: 'no-cors', cache: 'no-store' })
          .catch(() => { /* swallow — purely best-effort */ });
      }
    });
  }, { threshold: 0.2 });
  warmObs.observe(pricingSection);
})();

// ═══════ HERO ANIMATION (safe for iOS) ═══════
(function(){
  var hero = document.querySelector('.hero');
  if (!hero) return;
  // Only animate if user hasn't disabled motion
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (mq && mq.matches) return;
  // Trigger animations after paint to ensure elements are rendered visible first
  requestAnimationFrame(function(){ hero.classList.add('hero-animated'); });
})();

// ═══════ HERO PARTICLES ═══════
(function(){
  const container = document.getElementById('particles');
  if (!container) return;
  const count = 25;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.animationDuration = (8 + Math.random() * 12) + 's';
    p.style.animationDelay = (Math.random() * 10) + 's';
    p.style.width = p.style.height = (1 + Math.random() * 2.5) + 'px';
    if (Math.random() > 0.6) p.style.background = 'var(--gold)';
    container.appendChild(p);
  }
})();

// ═══════ TESTIMONIALS ═══════
// The auto-scrolling testimonial carousel that lived here has been removed. It
// hardcoded a five-star rating and a "PASSED FIRST ATTEMPT" badge into every
// card, neither of which this site can stand behind, and it advanced on a timer,
// which hides cards from anyone who does not wait. Real customer quotes are
// published as a plain static grid in index.html's #customer-quotes-section.

// ═══════ NAV SCROLL EFFECT ═══════
(function(){
  let ticking = false;
  const nav = document.querySelector('nav');
  window.addEventListener('scroll', function() {
    if (!ticking) {
      requestAnimationFrame(function() {
        if (window.scrollY > 60) {
          nav.style.background = 'rgba(245,243,234,.98)';
          nav.style.boxShadow = '0 1px 8px rgba(0,0,0,.06)';
        } else {
          nav.style.background = 'rgba(245,243,234,.92)';
          nav.style.boxShadow = 'none';
        }
        ticking = false;
      });
      ticking = true;
    }
  });
})();

// ═══════ SMOOTH SECTION TRANSITIONS ═══════
(function(){
  const origShowSection = window.showSection;
  if (!origShowSection) return;
  window.showSection = function(section) {
    // Find currently visible section content
    const targets = document.querySelectorAll('.hero, .dashboard, .test-view, .results-view, .lessons-view, #pricing-section');
    targets.forEach(t => { t.style.transition = 'opacity .25s ease'; });
    origShowSection(section);
    // Trigger reveal animations in the newly shown section
    setTimeout(() => {
      document.querySelectorAll('.reveal:not(.visible),.reveal-left:not(.visible),.reveal-right:not(.visible),.reveal-scale:not(.visible)').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          el.classList.add('visible');
          el.querySelectorAll('.counter[data-count],.num[data-count]').forEach(animateCounter);
        }
      });
    }, 100);
  };
})();

// Sample question answer reveal
function toggleSampleQ(btn) {
  var card = btn.closest('.sq-card');
  var answer = card.querySelector('.sq-answer');
  var textEl = btn.querySelector('.sq-toggle-text');
  var open = answer.classList.contains('sq-visible');
  if (!open) {
    // Every card is graded here, on request, never on a click: the engine
    // grades at finishTest, and Show answer is the sample's equivalent.
    var need = parseInt(card.getAttribute('data-select') || '1', 10);
    if (!card.classList.contains('sq-answered')) gradeSampleAnswerMulti(card, need);
    // Update result label if user already made a guess
    var label = card.querySelector('.sq-answer-label');
    var result = card.getAttribute('data-result');
    if (result === 'correct') {
      label.innerHTML = '&#x2713;&nbsp;Correct — well done!';
      label.style.color = 'var(--green)';
    } else if (result === 'wrong') {
      label.innerHTML = card.getAttribute('data-select')
        ? '&#x2715;&nbsp;Incorrect — correct answers highlighted above.'
        : '&#x2715;&nbsp;Incorrect — correct answer highlighted above.';
      label.style.color = 'var(--red)';
    }
    // sq-revealed is permanent once set (keeps correct option green)
    card.classList.add('sq-revealed', 'sq-answered');
  }
  answer.classList.toggle('sq-visible', !open);
  if (!open) {
    // The panel opens below the button, which on a phone is often the last thing
    // on screen. 'nearest' brings it in without moving a panel already in view,
    // but a panel taller than the space under the fixed header ends up with its
    // top behind the header (nearest aligns the bottom edge). In that case align
    // the top instead; .sq-answer's scroll-margin-top (index.html) carries the
    // header height from --banner-h and --nav-h, so the verdict lands just under it.
    answer.scrollIntoView({ block: 'nearest' });
    var rootStyle = getComputedStyle(document.documentElement);
    var headerH = (parseFloat(rootStyle.getPropertyValue('--banner-h')) || 0) + (parseFloat(rootStyle.getPropertyValue('--nav-h')) || 64);
    if (answer.getBoundingClientRect().top < headerH) answer.scrollIntoView({ block: 'start' });
  }
  btn.classList.toggle('open', !open);
  btn.setAttribute('aria-expanded', String(!open));
  answer.setAttribute('aria-hidden', String(open));
  textEl.textContent = open ? 'Show answer' : 'Hide answer';
}

// Click an option to attempt answer.
// data-select="N" on the card is the cap, 1 when absent. Every card stays open
// until Show answer: pick, change or clear, then it is graded on reveal, as the
// engine allows changes until a test is finished.
function selectSampleAnswer(li) {
  var card = li.closest('.sq-card');
  if (card.classList.contains('sq-answered')) return;
  selectSampleAnswerMulti(card, li, parseInt(card.getAttribute('data-select') || '1', 10));
}

// Sample selection, on the engine's convention (toggleAnswer, above): add
// until `need` are chosen, remove at any time. At the cap a single-select
// card MOVES the selection to the clicked option; a multiple-response card
// refuses the add and says so in the engine's own words, "deselect one to
// change". Nothing is graded here. gradeSampleAnswerMulti() runs from Show
// answer, and the card locks there.
function selectSampleAnswerMulti(card, li, need) {
  var chosen = card.querySelectorAll('.sq-options li.sq-chosen');
  if (!li.classList.contains('sq-chosen') && chosen.length >= need) {
    if (need > 1) return;
    Array.prototype.forEach.call(chosen, function (el) { el.classList.remove('sq-chosen'); });
  }
  li.classList.toggle('sq-chosen');
  chosen = card.querySelectorAll('.sq-options li.sq-chosen');
  var note = card.querySelector('.sq-mr-note');
  if (!note) return;
  if (!chosen.length) {
    note.textContent = need === 1 ? 'Select one answer' : 'Select ' + (need === 2 ? 'two' : need) + ' answers';
  } else if (need === 1) {
    note.textContent = 'Answer selected. Click another to change it, or Show answer to check.';
  } else if (chosen.length < need) {
    note.textContent = chosen.length + ' of ' + need + ' selected. Click a selected answer again to deselect it.';
  } else {
    note.textContent = need + ' of ' + need + ' selected. Deselect one to change, or click Show answer to check.';
  }
}

// Grades a sample card when the reader asks for the answer. No pick means no
// verdict. A partial pick is graded wrong, matching isCorrect(): the count
// must equal the key count. The note nearest the options carries the verdict;
// the label inside the answer panel carries it too.
function gradeSampleAnswerMulti(card, need) {
  var chosen = card.querySelectorAll('.sq-options li.sq-chosen');
  if (!chosen.length) return;
  var allCorrect = chosen.length === need, wrongPick = false;
  Array.prototype.forEach.call(chosen, function (el) {
    if (!el.classList.contains('sq-correct')) { el.classList.add('sq-selected'); allCorrect = false; wrongPick = true; }
  });
  card.setAttribute('data-result', allCorrect ? 'correct' : 'wrong');
  var note = card.querySelector('.sq-mr-note');
  // Wrong with no wrong pick means fewer picks than the cap, which only a
  // multiple-response card can reach: a single-select card holds at most one
  // chosen option, and one chosen option is either the key or a wrong pick.
  if (note) note.textContent = allCorrect ? 'Correct.'
    : !wrongPick ? 'Incorrect. The correct answers are highlighted in green. You selected fewer than the question asks for.'
    : need > 1 ? 'Incorrect. The correct answers are highlighted in green, yours in pink.'
    : 'Incorrect. The correct answer is highlighted in green, yours in pink.';
}

// Shuffle sample question cards on every page load
(function() {
  var grid = document.getElementById('sample-q-grid');
  if (!grid) return;
  var cards = Array.from(grid.children);
  for (var i = cards.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    grid.appendChild(cards[j]);
    cards.splice(j, 1);
  }
})();

function showFocusedPaywall() {
  clearInterval(timerInterval);
  const product = (currentTest && currentTest.product === 'ccdv') ? 'ccdv' : 'ccar';
  if (product === 'ccdv') {
    // B3: the Developer preview's paywall. A CCAR-F owner sees the upgrade price.
    const label = owns('ccar') ? 'Add CCDV-F: $30' : 'Unlock full access: $49';
    document.getElementById('question-area').innerHTML = `
    <div class="q-paywall">
      <div class="q-paywall-icon">🔓</div>
      <h2>You've seen the first 5. Unlock all 500 CCDV-F questions and timed exams for ${owns('ccar') ? '$30' : '$49'}</h2>
      <p>All 500 scenario-based questions across the eight CCDV-F domains, five timed modes including the 70-question mock exam, each explaining the correct answer and why every other option is wrong.</p>
      <button class="btn-primary" onclick="openPaymentModal('ccdv')">${label}</button>
      <div class="q-paywall-sub">One-time payment · Lifetime access · 10-day money-back guarantee</div>
    </div>`;
  } else {
  document.getElementById('question-area').innerHTML = `
    <div class="q-paywall">
      <div class="q-paywall-icon">🔓</div>
      <h2>You've seen the first 5. Unlock all 500 questions and timed exams for $49</h2>
      <p>All 500 scenario-based questions across five CCAR-F domains, four timed exam modes, and every answer fully explained.</p>
      <button class="btn-primary" onclick="openPaymentModal()">Unlock full access: $49</button>
      <p class="q-paywall-altlink">Not sure yet? <a href="/diagnostic/">Take the free diagnostic</a> to see your weakest domain first</p>
      <div class="q-paywall-sub">One-time payment · Lifetime access · 10-day money-back guarantee</div>
    </div>`;
  }
  syncUpgradeLabels();   // (9 Dec 2026) upgrade label and price for a CCDV-F owner on the CCAR-F paywall
  document.getElementById('question-dots').innerHTML = '';
  document.getElementById('test-progress').textContent = '';
  document.getElementById('test-progress-bar').style.width = '100%';
  document.getElementById('prev-btn').style.visibility = 'hidden';
  document.getElementById('next-btn').style.visibility = 'hidden';
  document.getElementById('test-timer').style.visibility = 'hidden';
}

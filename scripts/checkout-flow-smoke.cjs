const { chromium } = require('../.tools/browser/node_modules/playwright-core');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve('dist-checkout');
const fixtures = Object.fromEntries(['categories', 'products', 'labs', 'tests', 'lab-offerings'].map(name => [name, JSON.parse(fs.readFileSync(`src/data/${name}.json`, 'utf8'))]));
const customerId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const memberId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const member = { id: memberId, name: 'Asha Test', relationship: 'Mother', phone: '', age: 65, dateOfBirth: '1961-01-01', gender: 'Female' };
const account = { user: { id: customerId, name: 'Flow Tester', firstName: 'Flow', lastName: 'Tester', phone: '9876543210', email: 'flow@example.com', dateOfBirth: '1990-01-01', gender: 'Other', profileCompleted: true }, identities: [], members: [member], addresses: [] };
const location = { provider: 'locationiq', placeId: 'fixture-1', displayName: 'Baner Road, Pune, Maharashtra, 411045, India', latitude: 18.56, longitude: 73.78, city: 'Pune', state: 'Maharashtra', postalCode: '411045', address: { road: 'Baner Road', city: 'Pune', state: 'Maharashtra', postcode: '411045', country_code: 'in' } };
let savedBody, bookingBody, booking;
const requests = [];
const server = http.createServer((req, res) => {
  let file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
  if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end();
  if (file === root) file = path.join(root, 'index.html');
  if (!fs.existsSync(file)) return res.writeHead(404).end();
  res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'application/javascript', '.png': 'image/png', '.ttf': 'font/ttf' })[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
(async () => {
  await new Promise(resolve => server.listen(4175, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(({ customerId }) => localStorage.setItem('merabetta-demo-v1', JSON.stringify({ user: { id: customerId }, cart: { l1: 1, p1: 2 }, wishlist: [], orders: [], recipients: [], addresses: [] })), { customerId });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      const pathname = url.pathname;
      const json = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
      if (pathname.includes('/api/app/')) {
        const endpoint = pathname.split('/api/app')[1]; requests.push(endpoint);
        if (endpoint === '/auth/me') return json(account);
        if (endpoint === '/lab-slots') {
          const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
          return json({ data: Array.from({ length: 7 }, (_, i) => ({ date: new Date(Date.parse(today + 'T00:00:00Z') + i * 86400000).toISOString().slice(0, 10), slots: [{ id: '07-09', label: '7–9 AM', available: i > 0 }, { id: '09-11', label: '9–11 AM', available: i > 0 }, { id: '11-13', label: '11 AM–1 PM', available: i > 0 }, { id: '14-16', label: '2–4 PM', available: i > 0 }] })) });
        }
        if (endpoint === '/locations/search') return json({ data: [location] });
        if (endpoint === '/locations/reverse') return json({ ...location, latitude: Number(url.searchParams.get('lat')), longitude: Number(url.searchParams.get('lon')) });
        if (endpoint === '/locations/map') return json({ uri: 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#e6ebdf"/><path d="M0 180H600M250 0V400M0 70H600M470 0V400" stroke="#fff" stroke-width="20"/><text x="20" y="350" font-size="18">Map fixture (interaction test)</text></svg>').toString('base64') });
        if (endpoint.startsWith('/customers/me/addresses')) {
          savedBody = route.request().postDataJSON();
          account.addresses = [{ ...savedBody, id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', ownerId: customerId }];
          return json(account, 201);
        }
        if (endpoint === '/lab-bookings' && route.request().method() === 'POST') {
          bookingBody = route.request().postDataJSON();
          booking = { id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', kind: 'labs', status: 'Booking created', date: new Date().toISOString(), total: 999, items: bookingBody.items.map(item => ({ ...item, snapshot: { ...fixtures.tests[0], ...fixtures['lab-offerings'][0], lab: true, labName: 'Redcliffe Labs' } })), recipient: { ...member, address: bookingBody.address, notes: '' }, address: [bookingBody.address.line1, bookingBody.address.location.displayName].join(', '), slot: bookingBody.collectionDate + ' · 7–9 AM', collectionDate: bookingBody.collectionDate, slotId: bookingBody.slotId };
          return json(booking, 201);
        }
        if (endpoint === '/lab-bookings') return json({ data: booking ? [booking] : [] });
        return json({ error: 'Unexpected endpoint: ' + endpoint }, 404);
      }
      const name = pathname.split('/').pop();
      if (fixtures[name]) return json({ data: fixtures[name] });
      if (url.hostname !== '127.0.0.1' && /\.png$/.test(pathname)) {
        const imagePath = path.resolve('assets/images', name);
        if (fs.existsSync(imagePath)) return route.fulfill({ contentType: 'image/png', body: fs.readFileSync(imagePath) });
      }
      return route.continue();
    });
    await page.goto('http://127.0.0.1:4175');
    await page.waitForTimeout(1500);
    if (!await page.getByRole('tab', { name: /^Cart/ }).count()) throw new Error('App did not reach home: ' + (await page.locator('body').innerText()).slice(0, 1000) + '; errors=' + errors.join(';'));
    await page.getByRole('tab', { name: /^Cart/ }).click();
    await page.getByRole('tab', { name: 'Products', exact: true }).waitFor();
    await page.getByRole('tab', { name: 'Labs', exact: true }).first().click();
    await page.getByRole('button', { name: 'Proceed to booking' }).click();
    await page.getByText('Your selected tests', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Continue to family member' }).click();
    await page.getByRole('radio', { name: 'Book tests for Asha Test' }).click();
    await page.getByRole('button', { name: 'Continue to address & slot' }).click();
    await page.getByText('Where and when?', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Add address', exact: true }).click();
    await page.getByLabel('Search address', { exact: true }).fill('Baner');
    await page.getByRole('button', { name: /Baner Road, Pune/ }).click();
    await page.getByText('Selected location', { exact: true }).waitFor();
    await page.getByLabel('House / flat number *', { exact: true }).fill('12');
    await page.getByLabel('Apartment / building name', { exact: true }).fill('Garden');
    await page.getByLabel('Landmark (optional)', { exact: true }).fill('Gate 2');
    const map = page.getByLabel('Map: tap or drag to adjust pin');
    await map.click({ position: { x: 200, y: 100 } });
    await page.getByText('Finding the full address…').waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Save address', exact: true }).click();
    await page.getByRole('radio', { name: /Use Flat/ }).waitFor();
    assert.equal(savedBody.houseNumber, '12'); assert.equal(savedBody.buildingName, 'Garden');
    assert.equal(savedBody.location.address.city, 'Pune'); assert.notEqual(savedBody.location.longitude, location.longitude);
    const dates = page.getByRole('radio').filter({ hasText: /Today|Mon|Tue|Wed|Thu|Fri|Sat|Sun/ });
    assert.equal(await dates.count(), 7);
    await dates.nth(1).click();
    await page.getByRole('radio', { name: '7–9 AM', exact: true }).click();
    fs.mkdirSync('verification', { recursive: true });
    await page.screenshot({ path: 'verification/lab-checkout-slots.png', fullPage: true });
    await page.getByRole('button', { name: 'Review booking', exact: true }).click();
    await page.getByText('Review your booking', { exact: true }).waitFor();
    fs.mkdirSync('verification', { recursive: true });
    await page.screenshot({ path: 'verification/lab-checkout-review.png', fullPage: true });
    await page.getByRole('button', { name: 'Change visit' }).click();
    await page.getByRole('radio', { name: '7–9 AM', exact: true }).waitFor();
    assert.equal(await page.getByRole('radio', { name: '7–9 AM', exact: true }).getAttribute('aria-checked'), 'true');
    await page.getByRole('button', { name: 'Review booking', exact: true }).click();
    await page.getByRole('button', { name: 'Create booking', exact: true }).click();
    await page.getByText('Booking created!', { exact: true }).waitFor();
    await page.screenshot({ path: 'verification/lab-booking-success.png', fullPage: true });
    assert.equal(bookingBody.memberId, memberId); assert.equal(bookingBody.slotId, '07-09');
    assert.equal(bookingBody.address.houseNumber, '12'); assert.equal(bookingBody.items[0].areaId, undefined);
    assert.equal(requests.some(request => request.includes('lab-areas')), false);
    const cart = await page.evaluate(() => JSON.parse(localStorage.getItem('merabetta-demo-v1')).cart);
    assert.equal(cart.l1, undefined); assert.equal(cart.p1, 2);
    assert.deepEqual(errors, []);
    account.user.profileCompleted = false;
    await page.reload();
    await page.getByText('Complete your profile', { exact: true }).waitFor();
    assert.equal(await page.getByText('Add address', { exact: true }).count(), 0);
    await page.getByRole('button', { name: 'Save & continue', exact: true }).waitFor();
    console.log('PASS: four-step mobile checkout, member selection, LocationIQ address/pin fixtures, seven dates, slot selection, review editing, success, no serviceability request, product cart preserved.');
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });

const { chromium } = require('../.tools/browser/node_modules/playwright-core');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve('dist-ui-review');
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

(async()=>{
 await new Promise(r=>server.listen(4178,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const tests=Array.from({length:36},(_,i)=>({...fixtures.tests[i%fixtures.tests.length],id:'redcliffe:'+i,lab:true,labId:'redcliffe',labName:'Redcliffe Labs',catalogType:i<24?'test':'package',packageCode:String(i),price:199+i*80,mrp:399+i*90,reportHours:24,sampleType:'Blood',fasting:'No fasting required',specimenInstructions:'Follow the collection instructions provided by your lab.'}));
 await page.route('**/*',async route=>{const url=new URL(route.request().url());const p=url.pathname;const json=data=>route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
 if(p.includes('/api/app/')){const e=p.split('/api/app')[1];if(e==='/auth/me')return json(account);if(e==='/labs/lablisting')return json({data:fixtures.labs});if(e==='/redcliffe/catalog')return json({data:tests,sync:{status:'complete'}});if(e==='/redcliffe/dates')return json({dates:['2026-10-17','2026-10-18']});if(e==='/cart')return json({data:[]});return json({data:[]});}
 const name=p.split('/').pop();if(fixtures[name])return json({data:fixtures[name]});
 if(url.hostname!=='127.0.0.1'){const file=path.resolve('assets/images',name);if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({body:fs.readFileSync(file)});return route.fulfill({status:404,body:''});}return route.continue();});
 await page.goto('http://127.0.0.1:4178');await page.getByRole('tab',{name:'Home',exact:true}).waitFor();await page.waitForTimeout(800);
 fs.mkdirSync('verification/ui-review',{recursive:true});
 async function shot(name){await page.screenshot({path:'verification/ui-review/'+name+'.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow '+name);}
 await page.getByRole('img', { name: /Care for them/ }).waitFor(); await shot('home-390');await page.waitForTimeout(5300);assert.equal(await page.getByText('2 / 3',{exact:true}).count(),1);await page.getByRole('tab',{name:'Labs',exact:true}).click();await shot('labs-390');assert.equal(await page.getByText(/From price:|From ?/).count(),0);await page.getByRole('button',{name:'Select Redcliffe Labs',exact:true}).click();await shot('categories-390');await page.getByRole('button',{name:/View all .* tests/}).click();await shot('tests-390');assert.equal(await page.getByRole('button',{name:/Save test|Remove from saved tests/}).count(),0);const searchBox=await page.getByRole('textbox',{name:'Search tests and health packages...'}).boundingBox();const provider=await page.getByRole('heading',{name:'Redcliffe Labs',exact:true}).boundingBox();assert.ok(provider.y>searchBox.y+searchBox.height,'provider banner follows search');await page.getByRole('button',{name:/View details for/}).first().click();await shot('details-390');assert.equal(await page.getByRole('button',{name:/Save test|Remove from saved tests/}).count(),0);await page.getByRole('button',{name:/^Add .* to cart$/}).first().click();
 await page.getByRole('tab',{name:/Cart/}).click();await page.getByRole('tab',{name:'Labs',exact:true}).first().click();await shot('cart-390');await page.getByRole('button',{name:'Proceed to booking'}).click();await shot('booking-390');await page.getByRole('button',{name:'Continue to family member'}).click();await shot('family-390');await page.getByRole('tab',{name:'Profile',exact:true}).click();await shot('profile-390');
 for (const destination of ['My Orders', 'Wishlist', 'Offers & Coupons', 'Family & Addresses', 'FAQs', 'Customer Support', 'Privacy Policy', 'Terms & Conditions', 'Return & Refund Policy']) {
   await page.getByRole('button', {name: destination, exact: destination === 'My Orders' || destination === 'Wishlist' || destination === 'Offers & Coupons'}).last().click();
   await shot('account-' + destination.toLowerCase().replace(/[^a-z]+/g, '-') + '-390');
   await page.getByRole('tab', {name:'Profile', exact:true}).click();
 }

 for(const width of [320,360,768]){await page.setViewportSize({width,height:844});await page.getByRole('tab',{name:'Home',exact:true}).click();await shot('home-'+width);await page.getByRole('tab',{name:'Labs',exact:true}).click();await page.getByRole('button',{name:'Select Redcliffe Labs',exact:true}).click();await shot('categories-'+width);await page.getByRole('tab',{name:'Profile',exact:true}).click();await shot('profile-'+width);await page.getByRole('tab',{name:'Categories',exact:true}).click();await shot('products-categories-'+width);}
 assert.deepEqual(errors,[]);console.log('PASS: home, labs, categories, tests, details, cart, profile; 320/360/390/768 widths; no runtime errors. Mock API fixtures.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

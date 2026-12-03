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
 const paidOrder={id:'MB12345678901',orderNumber:'MB2026113001',kind:'products',date:'2026-11-30T10:30:00Z',status:'Delivered',paymentMethod:'online',paymentStatus:'Paid',items:[{id:fixtures.products[0].id,quantity:1,snapshot:fixtures.products[0]}],subtotal:fixtures.products[0].price,total:fixtures.products[0].price+40,delivery:40,address:'Baner Road, Pune, Maharashtra 411045',slot:''};
 const pendingOrder={...paidOrder,id:'MB12345678902',orderNumber:'MB2026112902',date:'2026-11-29T09:00:00Z',status:'Processing',paymentMethod:'cod',paymentStatus:'Cash on Delivery',items:fixtures.products.slice(0,3).map(product=>({id:product.id,quantity:1,snapshot:product})),subtotal:fixtures.products.slice(0,3).reduce((sum,p)=>sum+p.price,0),total:fixtures.products.slice(0,3).reduce((sum,p)=>sum+p.price,40)};
 const labOrder={id:'lab-order-preview',providerBookingId:'RB000123',kind:'labs',date:'2026-12-01T05:30:00Z',status:'Booking created',paymentStatus:'Payment to Redcliffe',items:[{id:tests[0].id,quantity:1,snapshot:tests[0]}],subtotal:199,collection:150,total:349,address:'Baner Road, Pune, Maharashtra 411045',slot:'Wed, 2 Dec, 10:00 AM - 11:00 AM',collectionDate:'2026-12-02',recipient:{...member,phone:'9876543210',notes:'',address:{line1:'Baner Road',city:'Pune',state:'Maharashtra',postalCode:'411045'}},canManageBooking:true};
 await page.route('**/*',async route=>{const url=new URL(route.request().url());const p=url.pathname;const json=data=>route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
 if(p.includes('/api/app/')){const e=p.split('/api/app')[1];if(e==='/orders')return json({data:[paidOrder,pendingOrder]});if(e==='/lab-bookings')return json({data:[labOrder]});if(e.endsWith('/shipment'))return json({orderId:paidOrder.id,state:'booked',awb:'TEST-AWB',courierName:'Test courier',tracking:{status:'delivered',deliveredAt:'2026-11-30T12:30:00Z',history:[]}});if(e.endsWith('/return'))return json({data:null});if(e==='/products/catalog')return json({data:{...fixtures,offerings:fixtures['lab-offerings']}});if(e==='/auth/me')return json(account);if(e==='/labs/lablisting')return json({data:fixtures.labs});if(e==='/redcliffe/catalog')return json({data:tests,sync:{status:'complete'}});if(e==='/redcliffe/dates')return json({dates:['2026-10-17','2026-10-18']});if(e==='/cart')return json({data:[]});return json({data:[]});}
 const name=p.split('/').pop();if(fixtures[name])return json({data:fixtures[name]});
 if(url.hostname!=='127.0.0.1'){const file=path.resolve('assets/images',name);if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({body:fs.readFileSync(file)});return route.fulfill({status:404,body:''});}return route.continue();});
 await page.goto('http://127.0.0.1:4178');await page.getByRole('tab',{name:'Home',exact:true}).waitFor();await page.waitForTimeout(800);
 fs.mkdirSync('verification/ui-review',{recursive:true});
 async function shot(name){await page.waitForTimeout(500);await page.screenshot({path:'verification/ui-review/'+name+'.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow '+name);}
 if (process.env.UI_HOME_ONLY === '1') {
   for (const width of [320, 360, 390, 768]) {
     await page.setViewportSize({width,height:844});
     await page.getByRole('tab',{name:'Home',exact:true}).click();
     await page.getByRole('button',{name:'Notifications',exact:true}).scrollIntoViewIfNeeded();
     await shot('home-'+width);
     await page.getByRole('button',{name:'Choose delivery address',exact:true}).click();
     await page.getByRole('button',{name:'Close addresses',exact:true}).click();
     const search = page.getByRole('textbox',{name:'Search products, tests, services, packages...'});
     await search.fill(fixtures.products[0].name);
     await page.getByRole('button',{name:`View ${fixtures.products[0].name}`,exact:true}).waitFor();
     await page.getByRole('button',{name:'Clear search',exact:true}).click();
     await page.getByRole('button',{name:`View ${fixtures.products[0].name}`,exact:true}).waitFor({state:'hidden'});
     await shot('home-'+width);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS: home layout, delivery picker and search at 320/360/390/768; no runtime errors.');
   return;
 }
 await shot('home-390');await page.getByRole('button',{name:'Chat with support on WhatsApp',exact:true}).scrollIntoViewIfNeeded();await shot('home-explore-390');await page.getByRole('button',{name:'Notifications',exact:true}).click();await page.getByRole('heading',{name:'Notifications',exact:true}).waitFor();await page.getByRole('button',{name:'Go back',exact:true}).click();await page.getByRole('button',{name:'Wishlist',exact:true}).click();await page.getByRole('heading',{name:'Wishlist',exact:true}).waitFor();await page.getByRole('button',{name:'Go back',exact:true}).click();await page.getByRole('tab',{name:'Labs',exact:true}).click();await shot('labs-390');assert.equal(await page.getByText(/From price:|From ?/).count(),0);await page.getByRole('button',{name:'Select Merabetta',exact:true}).click();await shot('categories-390');await page.getByRole('button',{name:/View all .* tests/}).click();await shot('tests-390');assert.equal(await page.getByRole('button',{name:/Save test|Remove from saved tests/}).count(),0);await page.getByRole('button',{name:/View details for/}).first().click();await shot('details-390');assert.equal(await page.getByRole('button',{name:/Save test|Remove from saved tests/}).count(),0);await page.getByRole('button',{name:/^Add .* to cart$/}).first().click();
 await page.getByRole('tab',{name:/Cart/}).click();await page.getByRole('tab',{name:'Labs',exact:true}).first().click();await shot('cart-390');await page.getByRole('button',{name:'Proceed to booking'}).click();await shot('booking-390');await page.getByRole('button',{name:'Continue to family member'}).click();await shot('family-390');await page.getByRole('tab',{name:'Profile',exact:true}).click();await shot('profile-390');
 for (const destination of ['My Orders', 'Wishlist', 'Offers & Coupons', 'Family & Addresses', 'FAQs', 'Customer Support', 'Privacy Policy', 'Terms & Conditions', 'Return & Refund Policy']) {
   await page.getByRole('button', {name: destination, exact: destination === 'My Orders' || destination === 'Wishlist' || destination === 'Offers & Coupons'}).last().click();
   await shot('account-' + destination.toLowerCase().replace(/[^a-z]+/g, '-') + '-390');
   if(destination==='My Orders'){
     assert.equal(await page.getByRole('button',{name:/^View details for Order/}).count(),2);
     await page.getByRole('button',{name:'Delivered',exact:true}).click();
     assert.equal(await page.getByRole('button',{name:/^View details for Order/}).count(),1);
     await page.getByRole('button',{name:'All Orders',exact:true}).click();
     await page.getByRole('button',{name:'View all 3 items',exact:true}).click();
     await page.getByRole('button',{name:'Show fewer items',exact:true}).click();
     await page.getByRole('button',{name:'View details for Order #MB2026113001',exact:true}).click();
     await page.getByRole('button',{name:'View payment receipt',exact:true}).waitFor();
     await shot('orders-product-details-390');
     await page.getByRole('button',{name:'Hide details for Order #MB2026113001',exact:true}).click();
     await page.getByRole('tab',{name:'Labs',exact:true}).first().click();
     await page.getByRole('button',{name:'View details for Booking #RB000123',exact:true}).waitFor();
     await shot('orders-labs-390');
     await page.getByRole('button',{name:'View details for Booking #RB000123',exact:true}).click();
     await page.getByRole('button',{name:'Cancel booking',exact:true}).click();
     assert.equal(await page.getByRole('button',{name:'Confirm cancellation',exact:true}).isDisabled(),true);
     await page.getByRole('textbox',{name:'Cancellation reason',exact:true}).fill('Collection no longer needed');
     assert.equal(await page.getByRole('button',{name:'Confirm cancellation',exact:true}).isEnabled(),true);
     await page.getByRole('button',{name:'Keep booking',exact:true}).click();
     await page.getByRole('button',{name:'Price summary',exact:true}).click();
     await page.getByText('Collection charges',{exact:true}).waitFor();
     await shot('orders-lab-details-390');
   }
   await page.getByRole('tab', {name:'Profile', exact:true}).click();
 }

 await page.getByRole('tab',{name:'Categories',exact:true}).click();
 await page.getByRole('button',{name:fixtures.categories[0].name,exact:true}).click();
 await shot('products-390');
 await page.getByRole('button',{name:/View details for/}).first().click();
 await shot('product-details-390');
 for(const width of [320,360,768]){await page.setViewportSize({width,height:844});await page.getByRole('tab',{name:'Home',exact:true}).click();await shot('home-'+width);await page.getByRole('tab',{name:'Labs',exact:true}).click();await page.getByRole('button',{name:'Select Merabetta',exact:true}).click();await shot('categories-'+width);await page.getByRole('tab',{name:'Profile',exact:true}).click();await shot('profile-'+width);await page.getByRole('tab',{name:'Categories',exact:true}).click();await shot('products-categories-'+width);await page.getByRole('button',{name:fixtures.categories[0].name,exact:true}).click();await shot('products-'+width);await page.getByRole('button',{name:/View details for/}).first().click();await shot('product-details-'+width);await page.getByRole('tab',{name:'Profile',exact:true}).click();await page.getByRole('button',{name:'My Orders',exact:true}).last().click();await page.getByRole('tab',{name:'Products',exact:true}).first().click();await shot('orders-'+width);}
 assert.deepEqual(errors,[]);console.log('PASS: home, labs, categories, tests, details, cart, profile; 320/360/390/768 widths; no runtime errors. Mock API fixtures.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

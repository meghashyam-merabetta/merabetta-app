const {chromium}=require('../.tools/browser/node_modules/playwright-core');
const http=require('node:http');const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const root=path.resolve('.tools/api-preview');const seen=new Set();let phase='error';
const names=['categories','products','labs','tests','lab-offerings'];
const data=Object.fromEntries(names.map(n=>[n,JSON.parse(fs.readFileSync(`src/data/${n}.json`,'utf8'))]));
data.categories[0].name='API Medicines';data.products[0].price=67;data.labs[0].name='API Redcliffe Lab';data.tests[0].name='API Full Body Check';data.tests[0].groups=['API blood count'];data['lab-offerings'][0].price=1234;
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:4173');
 if(url.pathname.startsWith('/api/')){const key=url.pathname.slice(5);seen.add(key);res.setHeader('Content-Type','application/json');if(phase==='error')return res.writeHead(503).end('{}');return res.end(JSON.stringify({data:phase==='empty'?[]:data[key]}));}
 let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(file!==root&&!file.startsWith(root+path.sep))return res.writeHead(403).end();if(file===root)file=path.join(root,'index.html');if(!fs.existsSync(file))return res.writeHead(404).end();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.png':'image/png','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{await new Promise(r=>server.listen(4173,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome',headless:true});
try{const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Unexpected text node/.test(m.text()))errors.push(m.text());});
await page.goto('http://127.0.0.1:4173');await page.getByLabel('Full name',{exact:true}).fill('API Tester');await page.getByLabel('Email address',{exact:true}).fill('tester@example.com');await page.getByRole('button',{name:'Continue with email'}).click();await page.getByLabel('Six digit verification code').fill('123456');await page.getByRole('button',{name:'Verify & continue'}).click();await page.getByText('Unable to load catalogue',{exact:true}).waitFor();
phase='success';await page.getByRole('button',{name:'Try again',exact:true}).click();await page.getByRole('tab',{name:'Categories',exact:true}).click();await page.getByRole('button',{name:'API Medicines',exact:true}).click();await page.getByText('₹67',{exact:true}).waitFor();
await page.getByRole('tab',{name:'Labs',exact:true}).click();await page.getByRole('button',{name:'Select API Redcliffe Lab',exact:true}).click();await page.getByRole('button',{name:'View API Full Body Check',exact:true}).click();await page.getByText('₹1234',{exact:true}).waitFor();await page.getByRole('button',{name:'Included Tests',exact:true}).click();await page.getByText('API blood count',{exact:true}).waitFor();
assert.deepEqual([...seen].sort(),names.sort());phase='empty';await page.reload();await page.getByRole('tab',{name:'Labs',exact:true}).click();await page.getByText('No labs found',{exact:true}).waitFor();assert.deepEqual(errors,[]);
fs.writeFileSync('verification/api-smoke-result.json',JSON.stringify({passed:true,checks:['API failure shows retry','Retry reloads all five endpoints','API category label and product price','API lab and test names','Lab-specific API price','API test groups','Empty API catalogue'],browserErrors:errors},null,2));console.log('PASS: API adapter, retry, dynamic prices and empty catalogue.');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

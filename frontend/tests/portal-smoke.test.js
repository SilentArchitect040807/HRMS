import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const dist = new URL('../dist/', import.meta.url);
const buildFile = fs.readdirSync(new URL('assets/', dist)).find(f=>f.endsWith('.js'));
if(!buildFile) throw new Error('Run npm run build before npm test.');
const js=fs.readFileSync(new URL('assets/'+buildFile,dist),'utf8');
const html=fs.readFileSync(new URL('index.html',dist),'utf8');
const wait = () => new Promise(resolve=>setTimeout(resolve,25));

test('built React app renders every sidebar module for all three roles', async () => {
  const dom = new JSDOM(html,{url:'http://localhost/',runScripts:'outside-only',pretendToBeVisual:true});
  const {window:w}=dom;
  w.scrollTo=()=>{};
  w.ResizeObserver ||= class{observe(){} disconnect(){} unobserve(){}};
  w.matchMedia ||= ()=>({matches:false,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
  let browserErrors=[];
  w.addEventListener('error',e=>browserErrors.push(e.error?.message||e.message));
  try{
    w.eval(js);
    assert.match(w.document.querySelector('.workspace h1').textContent,/Good morning/);
    for(const [role,expected] of [['Employee','Good morning'],['Manager','Manager overview'],['HR','HR overview']]){
      const switcher=w.document.getElementById('role-switch');
      switcher.click();
      const option=w.document.querySelector('[data-act="switch-portal:'+role+'"]');
      option.click();
      await wait();
      assert.ok(w.document.querySelector('.workspace h1').textContent.includes(expected),role);
      if(role==='Employee'){
        const update=w.document.querySelector('[data-act="update-task-progress:TS1"]');
        assert.ok(update); update.click();
        w.document.querySelector('#task-progress-value').value='63';
        w.document.querySelector('#task-progress-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
        await wait();
        assert.match(w.document.querySelector('.workspace').textContent,/63% complete/);
      }
      const routes=Array.from(w.document.querySelectorAll('.nav-group .nav-btn')).map(x=>x.dataset.act);
      assert.ok(routes.includes('go:attendance'));
      for(const route of routes){
        w.document.querySelector('[data-act="'+route+'"]').click();
        await wait();
        assert.ok(w.document.querySelector('.workspace h1')?.textContent,role+' '+route);
        assert.equal(w.document.documentElement.dataset.theme,'midnight');
        assert.equal(w.location.hash,'#'+role.toLowerCase()+'/'+route.slice(3));
        if(role==='Employee' && route==='go:salary'){
          w.document.querySelector('[data-act="payslip:November 2026"]').click();
          assert.ok(w.document.querySelector('[data-act="download-payslip:November 2026"]'));
          w.document.querySelector('.modal [data-act="close-modal"]').click();
        }
        if(role==='Manager' && route==='go:tasks'){
          assert.match(w.document.querySelector('.workspace').textContent,/63%/);
        }
        if(role==='HR' && route==='go:hr-reports'){
          assert.ok(w.document.querySelector('.recharts-pie'));
          const filter=w.document.querySelector('#report-type');
          filter.value='Leave report';
          filter.dispatchEvent(new w.Event('change',{bubbles:true}));
          await wait();
          assert.equal(w.document.querySelector('.report-section-heading h2').textContent,'Leave report');
          assert.ok(!w.document.querySelector('#hr-report-content').textContent.includes('Attendance records'));
        }
      }
    }
    assert.deepEqual(browserErrors,[]);
  } finally { w.close(); }
});

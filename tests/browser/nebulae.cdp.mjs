import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const endpoint=process.env.CDP_URL??'http://localhost:9319',url=process.env.NEBULA_TEST_URL??'http://localhost:5178/tests/browser/nebulae.html';
const targets=await(await fetch(endpoint+'/json/list')).json(),target=targets.find(t=>t.type==='page'),socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});let serial=0;const calls=new Map();socket.onmessage=e=>{const message=JSON.parse(e.data);if(message.id){const call=calls.get(message.id);if(call){clearTimeout(call.timer);calls.delete(message.id);message.error?call.reject(Error(JSON.stringify(message.error))):call.resolve(message.result);}}};
function call(method,params={}){return new Promise((resolve,reject)=>{const id=++serial,timer=setTimeout(()=>{calls.delete(id);reject(Error('CDP timeout: '+method));},10000);calls.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const result=await call('Runtime.evaluate',{expression,returnByValue:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value;}
try {
  for(const mobile of [false,true]){
    await call('Emulation.setDeviceMetricsOverride',{width:mobile?360:800,height:mobile?800:600,deviceScaleFactor:1,mobile});
    await call('Page.navigate',{url});
    for(let i=0;i<80;i++){
      if(await evaluate("typeof nebulaProbe==='function'"))break;
      await new Promise(resolve=>setTimeout(resolve,150));
    }
    for(const profile of ['Eco','Balanced','Ultra'])for(const inside of [false,true]){
      const result=await evaluate(`nebulaProbe('${profile}',${inside})`);
      assert.deepEqual(result.errors,[]);
      assert.ok(result.lit>0&&result.instances>0,JSON.stringify(result));
      if(process.env.NEBULA_SCREENSHOTS&&profile==='Ultra'){
        const folder=process.env.NEBULA_SCREENSHOTS;
        mkdirSync(folder,{recursive:true});
        const screenshot=await call('Page.captureScreenshot',{format:'png'});
        writeFileSync(folder+'/'+(mobile?'mobile':'desktop')+'-'+(inside?'inside':'outside')+'.png',Buffer.from(screenshot.data,'base64'));
      }
      assert.equal((await evaluate(`nebulaProbe('${profile}',${inside},false)`)).lit,0);
      console.log({mobile,profile,inside,...result});
    }
  }
} finally {socket.close();}

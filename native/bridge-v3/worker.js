const api={prepare:g6Prepare,restore:g6Restore,inspect:g6Inspect,apply:g6Apply,cancel:g6Cancel,save:g6Save,view:g6View};
let queue=Promise.resolve();
globalThis.onmessage=e=>{const {id,method,arg}=e.data;queue=queue.then(async()=>{try{g6Check(Object.hasOwn(api,method),'Unknown operation');globalThis.postMessage({id,ok:true,value:await api[method](arg)});}catch(err){globalThis.postMessage({id,ok:false,error:String(err.message||err)});}});};

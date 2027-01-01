const api={start:bStart,dispatch:bDispatch,restore:bRestore,inspect:bInspect,apply:bApply,cancel:bCancel,save:bSave,view:bView};
let queue=Promise.resolve();
globalThis.onmessage=e=>{const {id,method,arg}=e.data;queue=queue.then(async()=>{try{bCheck(Object.hasOwn(api,method),'Unknown operation');globalThis.postMessage({id,ok:true,value:await api[method](arg)});}catch(err){globalThis.postMessage({id,ok:false,error:String(err.message||err)});}});};

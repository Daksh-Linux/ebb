'use strict';
const builtIn=[
  {name:'Low Tide',src:'low-tide.mp3',duration:55.584},
  {name:'Glass Harbor',src:'glass-harbor.mp3',duration:46.8},
  {name:'After Hours',src:'after-hours.mp3',duration:65.052}
];
function lastState(){
  let snapshot={};
  try{snapshot=JSON.parse(localStorage.getItem('audio'))||{}}catch{}
  return {queue:builtIn,index:0,seconds:0,volume:52,muted:false,loop:false,...snapshot,playing:false};
}
const channel=new BroadcastChannel('ebb-audio');
function library(action,key,value){
  return new Promise((resolve,reject)=>{
    const db=indexedDB.open('ebb-music',1);
    db.onupgradeneeded=()=>db.result.createObjectStore('tracks');
    db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{
      const tx=db.result.transaction('tracks',action==='get'?'readonly':'readwrite');
      const table=tx.objectStore('tracks');
      const request=action==='put'?table.put(value,key):table[action](key);
      tx.oncomplete=()=>{db.result.close();resolve(request.result)};
      tx.onabort=()=>{db.result.close();reject(tx.error)};
    };
  });
}

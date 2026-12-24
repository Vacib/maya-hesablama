const {contextBridge,ipcRenderer:i}=require('electron');
contextBridge.exposeInMainWorld('maya',{all:()=>i.invoke('all'),set:(k,v)=>i.invoke('set',k,v),del:k=>i.invoke('del',k),save:(n,b)=>i.invoke('save',n,b)});

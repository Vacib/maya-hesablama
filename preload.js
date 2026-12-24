const {contextBridge,ipcRenderer:i}=require('electron');
const api={};for(const k of ['all','set','del','save','cbar','template','pdf','bkInfo','bkPick','bkNow','bkOff','lic','licSet','licCreate','licMake','licExport','licImport'])api[k]=(...a)=>i.invoke(k,...a);
contextBridge.exposeInMainWorld('maya',api);

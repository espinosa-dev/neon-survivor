(() => {
    'use strict';
    const onLab=location.pathname==='/admin/lab';
    const secure=location.protocol==='https:';
    const fixture=location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
    if(!onLab||!(secure||fixture))return;
    function volatileStorage(){
        const data=new Map(),api=Object.create(null);
        Object.defineProperties(api,{
            length:{get:()=>data.size,configurable:true},
            key:{value:i=>[...data.keys()][Number(i)]??null},
            getItem:{value:key=>data.get(String(key))??null},
            setItem:{value:(key,value)=>data.set(String(key),String(value))&&undefined},
            removeItem:{value:key=>{data.delete(String(key));}},
            clear:{value:()=>data.clear()}
        });
        return new Proxy(api,{
            get:(target,key)=>Reflect.has(target,key)?Reflect.get(target,key):data.get(String(key)),
            set:(target,key,value)=>{if(Reflect.has(target,key))return false;data.set(String(key),String(value));return true;},
            deleteProperty:(target,key)=>{if(Reflect.has(target,key))return false;return data.delete(String(key));},
            has:(target,key)=>Reflect.has(target,key)||data.has(String(key))
        });
    }
    const local=volatileStorage(),session=volatileStorage();
    try{
        Object.defineProperties(window,{
            localStorage:{value:local,configurable:false,writable:false},
            sessionStorage:{value:session,configurable:false,writable:false}
        });
        if(window.localStorage!==local||window.sessionStorage!==session)throw new Error('Storage isolation failed');
    }catch(_err){ location.replace('/admin/panel');return; }
    window.addEventListener('storage',e=>e.stopImmediatePropagation(),true);
    Object.defineProperties(window,{
        NeonAdminLocal:{value:true,writable:false,configurable:false},
        NeonAdminHosted:{value:true,writable:false,configurable:false},
        NeonOnlineDisabled:{value:true,writable:false,configurable:false}
    });
    window.addEventListener('DOMContentLoaded',()=>{
        for(const id of ['localBtn','networkBtn']){
            const button=document.getElementById(id);
            if(button){button.disabled=true;button.hidden=true;button.style.display='none';}
        }
        for(const selector of ['[data-panel="account"]','[data-panel="ranking"]'])document.querySelectorAll(selector).forEach(button=>button.hidden=true);
    });
})();

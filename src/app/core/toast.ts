export function toast(message: string, type: 'success'|'error'|'warning'|'info'='info') {
 if (!message) return;
 const host = document.getElementById('fabbid-toasts') || document.body.appendChild(Object.assign(document.createElement('div'),{id:'fabbid-toasts'}));
 host.setAttribute('aria-live','polite');
 const item=document.createElement('div'); item.className='fab-toast '+type;
 const text=document.createElement('span');text.textContent=message;item.append(text);
 const close=document.createElement('button');close.textContent='×';close.setAttribute('aria-label','Dismiss notification');close.onclick=()=>item.remove();item.append(close);host.append(item);setTimeout(()=>item.remove(),5500);
}

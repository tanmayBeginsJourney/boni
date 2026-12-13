import {useState,useEffect} from 'react';
import {Wifi,Signal,BatteryFull} from 'lucide-react';
import { Screen } from './Lock';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { ShopRail } from './ShopRail';
import { STAGE } from './store';

function fitPhone(){
  const scale=Math.min(1,(window.innerHeight-56)/932,(window.innerWidth-68)/430);
  document.documentElement.style.setProperty('--phone-scale',String(scale));
}
fitPhone();
window.addEventListener('resize',fitPhone);
function StatusBar(){
  const clock=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  const [now,setNow]=useState(clock);
  useEffect(()=>{const id=setInterval(()=>setNow(clock()),10000);return ()=>clearInterval(id)},[]);
  return <div className="phone-status" aria-hidden="true"><b>{now}</b><span><Signal size={18}/><Wifi size={18}/><BatteryFull size={23}/></span></div>;
}
const root = document.getElementById('root');
if (root) createRoot(root).render(<><Screen><App /></Screen><StatusBar/>{STAGE&&<ShopRail/>}</>);

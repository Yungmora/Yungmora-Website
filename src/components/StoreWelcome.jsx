import { Link } from 'react-router-dom'
import './StoreWelcome.css'

const choices = [
  { title: 'Create Account', text: 'New to the store? Create an account to keep your purchases together.', icon: 'user', to: '/store/register' },
  { title: 'Sign In', text: 'Already have an account? Continue to your store and purchase history.', icon: 'login', to: '/store/login' },
  { title: 'Shop as Guest', text: 'Browse the catalogue freely without creating an account.', icon: 'cart', to: '/store?browse=guest' },
]
function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">
    {name === 'user' && <><circle cx="9" cy="7" r="3.5"/><path d="M2.5 20v-2a6.5 6.5 0 0 1 13 0v2M19 7v8m-4-4h8"/></>}
    {name === 'login' && <path d="M13 4h7v16h-7M3 12h13m-5-5 5 5-5 5"/>}
    {name === 'cart' && <><path d="M3 4h3l2 11h11l2-8H7"/><circle cx="10" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/></>}
  </svg>
}

function Vinyl() {
  return <div className="sw-art">
    <svg className="sw-disc" viewBox="0 0 380 340" role="img" aria-label="Decorative vinyl record and sound waveform">
      <defs>
        <radialGradient id="sw-vinyl" cx="40%" cy="35%"><stop offset="0" stopColor="#75415d"/><stop offset=".38" stopColor="#352036"/><stop offset=".78" stopColor="#1d1524"/><stop offset="1" stopColor="#110e17"/></radialGradient>
        <linearGradient id="sw-wave" x1="0" x2="1"><stop stopColor="#ad327d" stopOpacity=".1"/><stop offset=".5" stopColor="#ff86d1"/><stop offset="1" stopColor="#ff31ad" stopOpacity=".15"/></linearGradient>
      </defs>
      <circle cx="190" cy="165" r="146" fill="url(#sw-vinyl)" stroke="#a24a80" strokeWidth="1.5"/>
      <g fill="none" stroke="#b77b9e" strokeOpacity=".32" strokeWidth=".7">
        {Array.from({length:32},(_,i)=><circle key={i} cx="190" cy="165" r={46+i*3}/>)}
      </g>
      <path d="M190 20 A145 145 0 0 1 333 151" fill="none" stroke="#ff77c5" strokeWidth="2" opacity=".8"/>
      <circle cx="190" cy="165" r="40" fill="#4b203d" stroke="#ed70b5"/>
      <circle cx="190" cy="165" r="27" fill="none" stroke="#ed70b5" strokeOpacity=".55"/>
      <circle cx="190" cy="165" r="6" fill="#110e17" stroke="#f19bcb"/>
      <g stroke="url(#sw-wave)" strokeWidth="2.4" strokeLinecap="round">
        {Array.from({length:86},(_,i)=>{
          const x=10+i*4.25
          const h=4+Math.sin(Math.PI*i/85)*(11+27*Math.abs(Math.sin(i*1.73)*Math.cos(i*.39)))
          return <line key={i} x1={x} x2={x} y1={165-h} y2={165+h}/>
        })}
      </g>
    </svg>
    <span className="sw-art-label">SOUND ARCHIVE / 01</span>
  </div>
}


export default function StoreWelcome() {
  return <main className="store-welcome">
    <div className="sw-hero">
      <div className="sw-copy">
        <div className="sw-eyebrow">Yung Mora Digital Store</div>
        <h1>Find your <em>sound.</em></h1>
        <p>Explore instrumentals, sound kits and production packs. Choose how you want to enter the store.</p>
      </div>
      <Vinyl/>
    </div>
    <div className="sw-heading">
      <div><h2>Choose your entry</h2><p>Three ways to explore the collection.</p></div>
      <span>STORE / ACCESS</span>
    </div>
    <div className="sw-cards">
      {choices.map((c,i)=><article className="sw-card" key={c.to}>
        <div className="sw-card-top"><span className="sw-icon"><Icon name={c.icon}/></span><span className="sw-index">0{i+1}</span></div>
        <h3>{c.title}</h3><p>{c.text}</p>
        <Link className={'sw-action'+(i===0?' sw-primary':'')} to={c.to}>{c.title}<span aria-hidden="true">→</span></Link>
      </article>)}
    </div>
  </main>
}
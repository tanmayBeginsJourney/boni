// The stage build's shop list beside the phone: one card per shop and one for a new owner, the open one marked. Hidden where there is no frame.
import { SHOPS, seedShop } from '../../shared/seed.js';
import { NEW_SHOP, SHOP_NAMES, SWITCH_SHOP } from '../../shared/strings.js';
import { display } from './boni';
import { newShop, switchShop, useStore } from './store';

export function ShopRail() {
  const st = useStore();
  return <nav className="shop-rail" aria-label={SWITCH_SHOP[st.lang]}>
    {SHOPS.map(k => {
      const p = seedShop(k, st.today, st.lang).profile!;
      const on = !st.practice && st.account === k;
      return <button type="button" key={k} className={'shop-card' + (on ? ' is-on' : '')} aria-pressed={on} onClick={() => void switchShop(k)}>
        <span className="shop-card__mark" aria-hidden="true">{display(p.name, st.lang).slice(0, 1)}</span>
        <span className="shop-card__text">
          <b>{display(SHOP_NAMES[st.lang][k], st.lang)}</b>
          <span>{display([p.work, p.town].join(', '), st.lang)}</span>
        </span>
      </button>;
    })}
    <button type="button" className={'shop-card' + (!st.practice && !st.account ? ' is-on' : '')} aria-pressed={!st.practice && !st.account} onClick={() => void newShop()}>
      <span className="shop-card__mark" aria-hidden="true">+</span>
      <span className="shop-card__text"><b>{NEW_SHOP[st.lang].title}</b><span>{NEW_SHOP[st.lang].sub}</span></span>
    </button>
  </nav>;
}

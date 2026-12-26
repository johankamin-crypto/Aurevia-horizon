"use client";
import { useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import { marketCopy } from "@/lib/market/copy";

// Three fixed public market examples. Never insert an arbitrary symbol, URL or
// portfolio data into a third-party widget, and never scrape the iframe.
const SYMBOLS=[{symbol:"NASDAQ:AAPL",label:"Apple",region:"usa"},{symbol:"NASDAQ:MSFT",label:"Microsoft",region:"usa"},{symbol:"EURONEXT:MC",label:"LVMH",region:"france"}] as const;
type SymbolItem=(typeof SYMBOLS)[number];
function widgetDocument(item:SymbolItem,locale:Locale) {
  const options={autosize:true,symbol:item.symbol,interval:"D",timezone:"Etc/UTC",theme:"light",style:"1",locale,allow_symbol_change:false,hide_side_toolbar:true,withdateranges:true,calendar:false,support_host:"https://www.tradingview.com"};
  // Constant trusted options, sandboxed document (no same-origin permission).
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><style>html,body{height:100%;margin:0}.tradingview-widget-container{height:100%;width:100%}.tradingview-widget-container__widget{height:calc(100% - 32px);width:100%}.tradingview-widget-copyright{font:12px sans-serif;text-align:center;padding:5px}</style></head><body><div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div><div class="tradingview-widget-copyright"><a href="https://www.tradingview.com/symbols/${item.symbol.replace(":","-")}/" target="_blank" rel="noopener noreferrer">TradingView</a></div><script src="https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js" async>${JSON.stringify(options)}</script></div></body></html>`;
}
export function MarketChart({locale}:{locale:Locale}) {
  const t=marketCopy[locale]; const [selected,setSelected]=useState(0);const [visible,setVisible]=useState(false);
  const item=SYMBOLS[selected]??SYMBOLS[0];
  return <section className="card space-y-4">
    <h2 className="text-xl">{t.quotes}</h2>
    <p className="text-sm text-ink-soft">{t.example}</p>
    <div className="flex flex-wrap gap-2" role="group" aria-label={t.quotes}>
      {SYMBOLS.map((s,i)=><button key={s.symbol} type="button" className={selected===i?"btn":"btn-secondary"} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{s.label} · {t[s.region]}</button>)}
    </div>
    <p className="text-sm text-ink-soft">{t.quoteNotice}</p>
    <p className="text-xs text-ink-soft">{t.widgetPrivacy}</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn-secondary" aria-expanded={visible} onClick={()=>setVisible(v=>!v)}>{visible?t.disable:t.enable}</button>
      <a className="btn-secondary" href={`https://www.tradingview.com/symbols/${item.symbol.replace(":","-")}/`} target="_blank" rel="noopener noreferrer">{t.openProvider}</a>
    </div>
    {visible&&<iframe key={item.symbol} title={`${item.label} — TradingView`} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" srcDoc={widgetDocument(item,locale)} className="h-[420px] w-full rounded-md border border-line" />}
  </section>;
}
